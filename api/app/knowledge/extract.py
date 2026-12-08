"""Get the text out of an uploaded file: PDF, Word (.docx) or plain text (.txt, .md, .csv)."""

import io
from pathlib import PurePath

MAX_FILE_BYTES = 10 * 1024 * 1024
TEXT_EXTENSIONS = {".txt", ".md", ".csv"}
EXTENSIONS = {".pdf", ".docx", *TEXT_EXTENSIONS}


class UnreadableDocument(ValueError):
    """The file can't be used; the message says why, for the person who uploaded it."""


def document_kind(filename: str) -> str:
    """The kind of document: pdf, docx or text. Raises UnreadableDocument for other files."""
    ext = PurePath(filename).suffix.lower()
    if ext not in EXTENSIONS:
        raise UnreadableDocument(
            f"{ext or 'This file type'} isn't supported yet. Upload a PDF, Word (.docx) or text file."
        )
    return "text" if ext in TEXT_EXTENSIONS else ext[1:]


def extract_text(filename: str, data: bytes) -> str:
    kind = document_kind(filename)
    if len(data) > MAX_FILE_BYTES:
        raise UnreadableDocument(f"The file is larger than {MAX_FILE_BYTES // (1024 * 1024)} MB.")
    try:
        text = {"pdf": _pdf, "docx": _docx, "text": _plain}[kind](data)
    except UnreadableDocument:
        raise
    except Exception as error:  # a damaged or password-protected file
        reason = type(error).__name__
        raise UnreadableDocument(f"The file couldn't be read ({reason}). Is it damaged?") from error
    if not text.strip():
        hint = " It may be a scanned PDF: only PDFs with selectable text work for now."
        raise UnreadableDocument("No text was found in the file." + (hint if kind == "pdf" else ""))
    return text


def _pdf(data: bytes) -> str:
    from pypdf import PdfReader

    reader = PdfReader(io.BytesIO(data))
    if reader.is_encrypted:
        raise UnreadableDocument("The PDF is password-protected. Upload a copy without a password.")
    return "\n\n".join((page.extract_text() or "").strip() for page in reader.pages)


def _docx(data: bytes) -> str:
    from docx import Document

    doc = Document(io.BytesIO(data))
    parts = [p.text for p in doc.paragraphs]
    for table in doc.tables:  # price lists are often tables: keep each row together on one line
        for row in table.rows:
            cells = [c.text.strip() for c in row.cells]
            parts.append(" | ".join(dict.fromkeys(c for c in cells if c)))  # merged cells repeat
        parts.append("")
    return "\n\n".join(parts)


def _plain(data: bytes) -> str:
    for encoding in ("utf-8-sig", "cp1252"):
        try:
            return data.decode(encoding)
        except UnicodeDecodeError:
            continue
    return data.decode("latin-1")
