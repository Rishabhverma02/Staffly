"""Mask phone numbers and emails before text is sent to an LLM or written to traces."""

import re

_PHONE = re.compile(r"(?:\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}")
_EMAIL = re.compile(r"[\w.+-]+@[\w-]+\.[\w.-]+")


def mask_pii(text: str) -> str:
    return _EMAIL.sub("[email]", _PHONE.sub("[phone]", text))
