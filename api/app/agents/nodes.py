"""Graph nodes. Each is a function of state (and the run's config), so it can be tested alone.

The router and the agents ask the configured LLM (app/agents/llm.py): two calls per message, the fast
model routes and the main model writes the reply.

Every message a customer receives is written by the LLM: nothing pre-written is ever sent. When no
reply can be written (no model set up, or an empty answer), the reply is left empty and the pipeline
hands the chat to a person instead.
"""

import logging
import re
from typing import Any

from langchain_core.runnables import RunnableConfig

from app.agents.llm import Models, Usage
from app.agents.prompts import (
    MAX_REPLY_CHARS,
    AgentReply,
    RouteDecision,
    agent_messages,
    router_messages,
    safe_reply_messages,
)
from app.agents.state import ConversationState
from app.core.templates import IndustryTemplate, get_template
from app.guardrails.injection import looks_like_injection
from app.knowledge.search import KnowledgeSearch, search_query
from app.schemas.tenant import Persona

log = logging.getLogger(__name__)

NO_MODEL = "No AI model is set up (LLM_PROVIDER, LLM_MODEL and LLM_API_KEY in api/.env)"
EMPTY_REPLY = "The AI wrote an empty reply"


def _models(config: RunnableConfig | None) -> Models | None:
    return ((config or {}).get("configurable") or {}).get("models")


def _knowledge_search(config: RunnableConfig | None) -> KnowledgeSearch | None:
    return ((config or {}).get("configurable") or {}).get("knowledge")


def _last_text(state: ConversationState) -> str:
    msgs = state.get("messages", [])
    return msgs[-1].content if msgs else ""


def _history(state: ConversationState) -> list[dict[str, str]]:
    """The conversation in the plain chat format every provider accepts."""
    return [
        {"role": "assistant" if m.type == "ai" else "user", "content": str(m.content)}
        for m in state.get("messages", [])
    ]


def _usage(usage: Usage) -> dict[str, Any]:
    return {
        "model": usage.model,
        "inputTokens": usage.input_tokens,
        "outputTokens": usage.output_tokens,
        "costInr": usage.cost_inr,
        "detail": usage.describe(),
    }


def guardrails(state: ConversationState) -> ConversationState:
    return {"blocked": looks_like_injection(_last_text(state))}


async def router(state: ConversationState, config: RunnableConfig) -> ConversationState:
    models = _models(config)
    if models is None:
        return {"intent": _rule_intent(_last_text(state)), "usage": None}
    template = get_template(state["template_id"])
    try:
        business = state.get("business_name", "the business")
        decision, usage = await models.fast.structured(
            RouteDecision, router_messages(business, template, _history(state))
        )
    except Exception as error:  # routing by keywords is good enough to keep the reply coming
        log.warning("Router LLM failed; using keyword rules", exc_info=True)
        return {
            "intent": _rule_intent(_last_text(state)),
            "usage": {"detail": f"LLM failed ({type(error).__name__}); used keyword rules", "costInr": 0.0},
        }
    return {"intent": decision.intent, "usage": _usage(usage)}


async def knowledge(state: ConversationState, config: RunnableConfig) -> ConversationState:
    """Find the passages of the business's documents that answer the customer's message."""
    search = _knowledge_search(config)
    if search is None:
        return {"knowledge": [], "knowledge_detail": "No knowledge base for this chat"}
    customer = [m["content"] for m in _history(state) if m["role"] == "user"]
    try:
        result = await search(search_query(customer))
    except Exception as error:  # the reply can still be written; it just won't state business facts
        log.warning("Knowledge search failed", exc_info=True)
        return {"knowledge": [], "knowledge_detail": f"Search failed ({type(error).__name__})"}
    passages = [
        {
            "n": n,
            "documentId": str(p.document_id),
            "documentName": p.document_name,
            "text": p.text,
        }
        for n, p in enumerate(result.passages, start=1)
    ]
    return {"knowledge": passages, "knowledge_detail": result.detail}


def _rule_intent(text: str) -> str:
    text = text.lower()
    if any(w in text for w in ("visit", "dekh", "slot", "book")):
        return "book_visit"
    if any(w in text for w in ("discount", "price kam", "best price", "negotiat")):
        return "negotiate"
    if "?" in text or any(w in text for w in ("price", "kya", "how", "what")):
        return "question"
    return "new_enquiry"


async def _agent(agent: str, state: ConversationState, config: RunnableConfig) -> ConversationState:
    models = _models(config)
    if models is None:
        return {"reply": "", "handoff_reason": NO_MODEL, "usage": None}

    template = get_template(state["template_id"])
    known = state.get("qualification") or {}
    answer, usage = await models.main.structured(
        AgentReply,
        agent_messages(
            agent,
            business=state.get("business_name", "the business"),
            template=template,
            language=state.get("language", "en"),
            qualification=known,
            history=_history(state),
            persona=Persona.model_validate(state.get("persona") or {}),
            customer_name=state.get("customer_name"),
            knowledge=state.get("knowledge") or [],
        ),
    )
    reply = strip_leaked_fields(answer.reply, template)[:MAX_REPLY_CHARS]
    handoff = (answer.handoff_reason or "").strip()[:200] or None
    if not reply:  # nothing to send: a person answers instead
        handoff = handoff or EMPTY_REPLY
    # Keep only new answers to this industry's questions that the customer actually gave.
    said = " ".join(m["content"] for m in _history(state) if m["role"] == "user").lower()
    answers = {
        a.key: a.value.strip()[:200]
        for a in answer.answers
        if a.key in template.field_keys
        and a.value.strip()
        and a.value.strip() != known.get(a.key)
        and grounded(a.value, said)
    }
    numbers = {p["n"] for p in state.get("knowledge") or []}
    sources = sorted({n for n in answer.sources if n in numbers}) if reply else []
    return {
        "reply": reply,
        "sources": sources,
        "answers": answers,
        "score": answer.score,
        "handoff_reason": handoff,
        "usage": _usage(usage),
    }


def strip_leaked_fields(reply: str, template: IndustryTemplate) -> str:
    """Remove a trailing "Location: cold" or "Score: warm" that a model sometimes adds to the reply.

    Small models occasionally copy their structured fields into the message. Only a "label: value" at the
    end, where the label is a qualification field or a scoring word, is removed; the rest is the model's.
    """
    labels = {f.key for f in template.qualification_fields} | {
        f.label.lower() for f in template.qualification_fields
    }
    labels |= {"score", "lead score", "handoff", "handoff reason", "handoff_reason", "answers", "intent"}
    names = "|".join(sorted((re.escape(x) for x in labels), key=len, reverse=True))
    leak = re.compile(rf"[\s,;|-]*\b(?:{names})\s*:\s*[^:.!?\n]*$", re.IGNORECASE)
    reply = reply.strip()
    while (cut := leak.sub("", reply).strip()) != reply:
        reply = cut
    return reply


_TOKEN = re.compile(r"[a-z0-9]+(?:\.[0-9]+)?")
_DEVANAGARI = re.compile(r"[\u0900-\u097f]")


def grounded(value: str, customer_text: str) -> bool:
    """Did the customer say this? Some word (3+ letters) or number of the answer must be in their messages.

    Models sometimes "learn" answers from their own questions or examples. When the customer writes in
    another script (Hindi in Devanagari), the answer can't be compared word for word, so it is trusted.
    """
    if _DEVANAGARI.search(customer_text):
        return True
    tokens = [t for t in _TOKEN.findall(value.lower()) if len(t) >= 3 or any(c.isdigit() for c in t)]
    return any(t in customer_text for t in tokens)


async def sales(state: ConversationState, config: RunnableConfig) -> ConversationState:
    return await _agent("sales", state, config)


async def support(state: ConversationState, config: RunnableConfig) -> ConversationState:
    return await _agent("support", state, config)


async def scheduler(state: ConversationState, config: RunnableConfig) -> ConversationState:
    return await _agent("scheduler", state, config)


async def safe_reply(state: ConversationState, config: RunnableConfig) -> ConversationState:
    """A blocked message still gets a polite, written-for-them reply, in the persona's voice.

    The model never sees the blocked message: it gets only the conversation before it, and is asked to
    say that a colleague will get back to them.
    """
    models = _models(config)
    if models is None:
        return {"reply": "", "usage": None}
    answer, usage = await models.main.structured(
        AgentReply,
        safe_reply_messages(
            business=state.get("business_name", "the business"),
            template=get_template(state["template_id"]),
            language=state.get("language", "en"),
            persona=Persona.model_validate(state.get("persona") or {}),
            history=_history(state)[:-1],  # everything except the blocked message
        ),
    )
    return {"reply": answer.reply.strip()[:MAX_REPLY_CHARS], "usage": _usage(usage)}
