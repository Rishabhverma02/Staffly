"""The knowledge base's pure parts: reading files, splitting text into passages, ranking passages."""

import io
from uuid import uuid4

import pytest

from app.knowledge.chunking import MAX_CHARS, MAX_PASSAGES, split_passages
from app.knowledge.extract import MAX_FILE_BYTES, UnreadableDocument, document_kind, extract_text
from app.knowledge.search import Passage, fuse, keywords, search_query


def make_pdf(*pages: str) -> bytes:
    """A minimal PDF with one line of text per page."""
    objects = ["<< /Type /Catalog /Pages 2 0 R >>", ""]
    kids = []
    for text in pages:
        stream = f"BT /F1 12 Tf 72 720 Td ({text}) Tj ET".encode()
        page_no, content_no = len(objects) + 1, len(objects) + 2
        kids.append(f"{page_no} 0 R")
        objects.append(
            f"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents {content_no} 0 R "
            f"/Resources << /Font << /F1 {len(pages) * 2 + 3} 0 R >> >> >>"
        )
        objects.append(f"<< /Length {len(stream)} >>\nstream\n{stream.decode()}\nendstream")
    objects[1] = f"<< /Type /Pages /Kids [{' '.join(kids)}] /Count {len(kids)} >>"
    objects.append("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>")
    out = io.BytesIO()
    out.write(b"%PDF-1.4\n")
    offsets = []
    for n, body in enumerate(objects, start=1):
        offsets.append(out.tell())
        out.write(f"{n} 0 obj\n{body}\nendobj\n".encode())
    xref = out.tell()
    out.write(f"xref\n0 {len(objects) + 1}\n0000000000 65535 f \n".encode())
    for offset in offsets:
        out.write(f"{offset:010d} 00000 n \n".encode())
    out.write(f"trailer\n<< /Size {len(objects) + 1} /Root 1 0 R >>\nstartxref\n{xref}\n%%EOF\n".encode())
    return out.getvalue()


def make_docx() -> bytes:
    from docx import Document

    doc = Document()
    doc.add_heading("Green Meadows, Baner", level=1)
    doc.add_paragraph("Possession in December 2027. RERA registered.")
    table = doc.add_table(rows=2, cols=2)
    table.cell(0, 0).text, table.cell(0, 1).text = "2 BHK", "₹85 L"
    table.cell(1, 0).text, table.cell(1, 1).text = "3 BHK", "₹1.2 Cr"
    out = io.BytesIO()
    doc.save(out)
    return out.getvalue()


# ---- Reading files ------------------------------------------------------------------------------------


@pytest.mark.parametrize(
    ("name", "kind"),
    [
        ("Brochure.PDF", "pdf"),
        ("price list.docx", "docx"),
        ("faq.txt", "text"),
        ("a.md", "text"),
        ("b.csv", "text"),
    ],
)
def test_supported_files_have_a_kind(name, kind):
    assert document_kind(name) == kind


@pytest.mark.parametrize("name", ["sheet.xlsx", "old.doc", "photo.jpg", "noextension"])
def test_other_files_are_refused_with_a_reason(name):
    with pytest.raises(UnreadableDocument, match="isn't supported yet"):
        document_kind(name)


def test_text_is_read_from_a_pdf():
    text = extract_text("brochure.pdf", make_pdf("Possession December 2027", "Clubhouse and pool"))
    assert "Possession December 2027" in text and "Clubhouse and pool" in text


def test_word_files_keep_paragraphs_and_table_rows():
    text = extract_text("details.docx", make_docx())
    assert "Possession in December 2027" in text
    assert "2 BHK | ₹85 L" in text and "3 BHK | ₹1.2 Cr" in text


def test_plain_text_in_utf8_or_windows_encoding():
    assert extract_text("faq.txt", "Price ₹85 L".encode()) == "Price ₹85 L"
    assert extract_text("faq.txt", "Café nearby".encode("cp1252")) == "Café nearby"


@pytest.mark.parametrize(
    ("name", "data", "reason"),
    [
        ("empty.txt", b"   \n ", "No text was found"),
        ("scan.pdf", make_pdf(""), "scanned PDF"),
        ("broken.pdf", b"%PDF-1.4 this is not really a pdf", "couldn't be read"),
        ("broken.docx", b"not a zip", "couldn't be read"),
        ("huge.txt", b"a" * (MAX_FILE_BYTES + 1), "larger than 10 MB"),
    ],
)
def test_unusable_files_say_why(name, data, reason):
    with pytest.raises(UnreadableDocument, match=reason):
        extract_text(name, data)


# ---- Splitting into passages ----------------------------------------------------------------------------


def test_short_text_is_one_tidy_passage():
    assert split_passages("  Possession:\t Dec 2027 \r\n\r\n\r\nRERA   approved  ") == [
        "Possession: Dec 2027\n\nRERA approved"
    ]


def test_paragraphs_are_packed_into_passages_up_to_the_limit():
    paragraphs = [f"Paragraph {i}. " + "word " * 60 for i in range(20)]
    passages = split_passages("\n\n".join(paragraphs))
    assert len(passages) > 1
    assert all(len(p) <= MAX_CHARS for p in passages)
    assert "".join(passages).count("Paragraph") == 20  # nothing lost, nothing repeated


def test_a_heading_stays_with_the_text_after_it():
    body = "x " * 490  # ~980 characters: the heading fits after it, its text does not
    passages = split_passages(f"{body}\n\nAmenities\n\nClubhouse, pool and gym.")
    assert passages[-1].startswith("Amenities\n\nClubhouse")


def test_a_very_long_paragraph_is_split_at_sentences_then_words():
    sentence = "The project has many features. "
    passages = split_passages(sentence * 100 + "y" * 2500)
    assert all(len(p) <= MAX_CHARS for p in passages)
    assert passages[0].endswith("features.")


def test_a_document_has_at_most_so_many_passages():
    assert len(split_passages("\n\n".join("z" * 900 for _ in range(MAX_PASSAGES + 10)))) == MAX_PASSAGES


# ---- Ranking -------------------------------------------------------------------------------------------


def passage(text: str) -> Passage:
    return Passage(uuid4(), uuid4(), "doc", text)


def test_keywords_drop_filler_words_in_english_and_hinglish():
    assert keywords("What is the possession date of Tower B?") == ["possession", "date", "tower"]
    assert keywords("Baner mein 3 BHK ka price kya hai") == ["baner", "3", "bhk", "price"]


def test_fusion_ranks_passages_found_by_both_searches_first():
    a, b, c = passage("a"), passage("b"), passage("c")
    fused = fuse([a, b], [c, b], limit=3)
    assert fused[0] == Passage(b.chunk_id, b.document_id, "doc", "b", fused[0].score)
    assert {p.text for p in fused} == {"a", "b", "c"}
    assert len(fuse([a, b], [c], limit=2)) == 2


def test_a_short_follow_up_is_searched_with_the_message_before_it():
    assert search_query([]) == ""
    assert search_query(["Possession date of Green Meadows?"]) == "Possession date of Green Meadows?"
    assert search_query(["Green Meadows ke baare mein batao", "Price?"]) == (
        "Green Meadows ke baare mein batao\nPrice?"
    )
    long = "What amenities does the Baner project have for kids?"
    assert search_query(["Hi", long]) == long
