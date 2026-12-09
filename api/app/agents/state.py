from typing import Annotated, Any, Literal, TypedDict

from langgraph.graph.message import add_messages

Intent = Literal["new_enquiry", "question", "book_visit", "negotiate", "other"]


class ConversationState(TypedDict, total=False):
    """State passed between nodes for one inbound message."""

    tenant_id: str
    lead_id: str
    business_name: str
    persona: dict[str, Any]  # how the assistant presents itself (schemas/tenant.py Persona)
    customer_name: str | None  # the lead's name, if known
    template_id: str  # the business's industry template, e.g. "real-estate"
    language: str  # "en" | "hi" | "hinglish"
    messages: Annotated[list, add_messages]
    intent: Intent
    needs: dict[str, Any]  # what the buyer wants (catalog/matching.py BuyerNeeds), from the router
    # The business's projects matched to the buyer: {projects, names, matches, leftOut}; None = no catalog.
    catalog: dict[str, Any] | None
    catalog_detail: str
    # The visit calendar: {now, timezone, hours, slotMinutes, slots, slotKeys, upcoming}; None = no calendar.
    calendar: dict[str, Any] | None
    calendar_detail: str
    # A visit the scheduler booked, moved or cancelled: {action, slot, project}. The pipeline carries it out.
    visit: dict[str, Any] | None
    blocked: bool  # set by guardrails; the graph replies safely and stops
    qualification: dict[str, str]  # answers so far, keys from the industry template
    # Passages from the business's documents for this message: [{n, documentId, documentName, text}].
    knowledge: list[dict[str, Any]]
    knowledge_detail: str  # how the search went, for the trace
    reply: str
    sources: list[int]  # the knowledge passages (their n) the reply used: its citations
    # What the replying agent learned. The pipeline saves these to the lead.
    answers: dict[str, str]
    score: str | None
    interests: list[str]  # project names the customer showed interest in, saved to the lead
    known_interests: list[str]  # project names saved on the lead from earlier messages
    handoff_reason: str | None  # the AI wants a person to take over
    review: (
        str | None
    )  # why the team should check the reply first: discount | payment | commitment | complaint
    # The team's note when they asked for a rewrite of `previous_draft` (Approvals, CP8).
    team_note: str | None
    previous_draft: str | None
    usage: dict[str, Any] | None  # the node's LLM call: model, tokens, cost (for the trace)
