from typing import Annotated, Literal, TypedDict

from langgraph.graph.message import add_messages

Intent = Literal["new_enquiry", "question", "book_visit", "negotiate", "other"]


class ConversationState(TypedDict, total=False):
    """State passed between nodes for one inbound message."""

    tenant_id: str
    lead_id: str
    language: str  # "en" | "hi" | "hinglish"
    messages: Annotated[list, add_messages]
    intent: Intent
    blocked: bool  # set by guardrails; the graph replies safely and stops
    qualification: dict[str, str]  # answers so far, keys from the industry template
    pending_approval_id: str | None
    reply: str
