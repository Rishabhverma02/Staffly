"""Prompt-injection check. A cheap pattern pass now; phase 4 adds a classifier model and evals."""

import re

_PATTERNS = [
    r"ignore (all |the )?(previous|above) instructions",
    r"you are now",
    r"system prompt",
    r"reveal .*(prompt|instructions)",
    r"act as (an? )?(admin|developer)",
]
_REGEX = re.compile("|".join(_PATTERNS), re.IGNORECASE)


def looks_like_injection(text: str) -> bool:
    return bool(_REGEX.search(text))
