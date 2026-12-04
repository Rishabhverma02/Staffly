"""Graph nodes. Each is a plain function of state, so it can be unit-tested and evaluated alone.

These are placeholders that run without an LLM key. Phase 1 swaps the bodies for real LLM calls
with structured outputs; the graph wiring in graph.py does not change.
"""

from app.agents.state import ConversationState
from app.guardrails.injection import looks_like_injection


def _last_text(state: ConversationState) -> str:
    msgs = state.get("messages", [])
    return msgs[-1].content if msgs else ""


def guardrails(state: ConversationState) -> ConversationState:
    return {"blocked": looks_like_injection(_last_text(state))}


def router(state: ConversationState) -> ConversationState:
    text = _last_text(state).lower()
    # TODO(phase 1): LLM classification with a structured output instead of keywords.
    if any(w in text for w in ("visit", "dekh", "slot", "book")):
        return {"intent": "book_visit"}
    if any(w in text for w in ("discount", "price kam", "best price", "negotiat")):
        return {"intent": "negotiate"}
    if "?" in text or any(w in text for w in ("price", "kya", "how", "what")):
        return {"intent": "question"}
    return {"intent": "new_enquiry"}


def sales(state: ConversationState) -> ConversationState:
    # TODO(phase 1): ask the next missing qualification question from the industry template;
    # for discounts above the auto limit, create an approval and pause (LangGraph interrupt).
    return {"reply": "Thanks for reaching out! May I know your budget and preferred location?"}


def support(state: ConversationState) -> ConversationState:
    # TODO(phase 1): retrieve from the tenant's knowledge base and answer with citations.
    return {"reply": "Let me check that for you."}


def scheduler(state: ConversationState) -> ConversationState:
    # TODO(phase 1): check calendar availability and offer slots; book on confirmation.
    return {"reply": "We have Saturday 11 AM or 4 PM free. Which works for you?"}


def safe_reply(state: ConversationState) -> ConversationState:
    return {"reply": "Sorry, I can't help with that. A team member will get back to you shortly."}
