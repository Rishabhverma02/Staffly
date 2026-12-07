"""Guess a customer message's language: English, Hindi (Devanagari) or Hinglish (Hindi in Latin script).

A cheap heuristic that is right for the common cases; the LLM (CP5) replies in the language it sees anyway.
It decides the conversation's language label, which the dashboard shows and the agents' prompts use.
"""

import re

from app.schemas import Language

_DEVANAGARI = re.compile(r"[ऀ-ॿ]")
_WORD = re.compile(r"[a-z]+")
# Frequent Hindi words written in Latin script. Kept to words that are not also common English words.
_HINGLISH = frozenset(
    """
    hai hain ho hoon hu tha thi kya kab kaise kaisa kitna kitne kitni kahan kaha kyun kyu nahi nahin
    mujhe mera meri mere aap aapka aapki apna hum humko tum tumhara yeh ye woh wo kuch bahut bhi
    acha accha theek thik ji haan han bhai sahab dekh dekhna dekhte chahiye chahta chahte karna karein
    kar raha rahe rahi wala wale wali lena liye mein mai abhi kal aaj jaldi paisa lakh crore wale
    tak ka ki ke se ko aur sakte sakta sakti milega milegi hoga hogi dijiye batao bataiye chalega lekin
    sirf wahan yahan koi kaun kisi matlab samjha samjhi samjhe samajh
    """.split()
)


def detect_language(text: str) -> Language:
    if _DEVANAGARI.search(text):
        return "hi"
    words = _WORD.findall(text.lower())
    if not words:
        return "en"
    hinglish = sum(w in _HINGLISH for w in words)
    # Two Hindi words, or a quarter of a short message, is Hinglish: "price kya hai" has two.
    return "hinglish" if hinglish >= 2 or hinglish / len(words) >= 0.25 else "en"
