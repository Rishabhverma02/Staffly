"""Split a document's text into passages: small enough to search precisely, big enough to make sense alone.

Paragraphs are kept whole where possible and packed together up to MAX_CHARS. A paragraph that is too long
is split at sentences, and a sentence that is still too long at words. A short line such as a heading is
never left at the end of a passage: it moves to the next one, with the text it introduces.
"""

import re

MAX_CHARS = 1000
SHORT_CHARS = 80  # a line this short at the end of a passage is probably a heading
MAX_PASSAGES = 500  # per document

_PARAGRAPHS = re.compile(r"\n\s*\n")
_SENTENCES = re.compile(r"(?<=[.!?।])\s+")
_SPACES = re.compile(r"[ \t\f\v ]+")


def split_passages(text: str) -> list[str]:
    units = [u for p in _paragraphs(text) for u in _fit(p)]
    passages: list[list[str]] = []
    current: list[str] = []
    size = 0
    for unit in units:
        if current and size + len(unit) + 2 > MAX_CHARS:
            carry = []
            while len(current) > 1 and len(current[-1]) <= SHORT_CHARS:  # keep headings with their text
                carry.insert(0, current.pop())
            passages.append(current)
            current, size = carry, sum(len(u) + 2 for u in carry)
        current.append(unit)
        size += len(unit) + 2
    if current:
        passages.append(current)
    return ["\n\n".join(p) for p in passages][:MAX_PASSAGES]


def _paragraphs(text: str) -> list[str]:
    text = text.replace("\r\n", "\n").replace("\r", "\n")
    cleaned = []
    for paragraph in _PARAGRAPHS.split(text):
        lines = [_SPACES.sub(" ", line).strip() for line in paragraph.split("\n")]
        if joined := "\n".join(line for line in lines if line):
            cleaned.append(joined)
    return cleaned


def _fit(paragraph: str) -> list[str]:
    """The paragraph as pieces of at most MAX_CHARS."""
    if len(paragraph) <= MAX_CHARS:
        return [paragraph]
    pieces: list[str] = []
    for sentence in _SENTENCES.split(paragraph):
        while len(sentence) > MAX_CHARS:
            cut = sentence.rfind(" ", 0, MAX_CHARS)
            cut = cut if cut > MAX_CHARS // 2 else MAX_CHARS
            pieces.append(sentence[:cut].strip())
            sentence = sentence[cut:].strip()
        if pieces and len(pieces[-1]) + len(sentence) + 1 <= MAX_CHARS:
            pieces[-1] += " " + sentence
        elif sentence:
            pieces.append(sentence)
    return pieces
