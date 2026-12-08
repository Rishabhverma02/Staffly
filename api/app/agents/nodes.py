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
    VisitAction,
    agent_messages,
    router_messages,
    safe_reply_messages,
)
from app.agents.state import ConversationState
from app.catalog.extraction import name_key
from app.catalog.matching import (
    BuyerNeeds,
    Match,
    ProjectInfo,
    match_projects,
    needs_from_answers,
    price_range,
)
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


def _catalog_loader(config: RunnableConfig | None):
    return ((config or {}).get("configurable") or {}).get("catalog")


def _calendar_loader(config: RunnableConfig | None):
    return ((config or {}).get("configurable") or {}).get("calendar")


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
    known = state.get("qualification") or {}
    fallback_needs = needs_from_answers(known).model_dump()  # what the saved answers say
    if models is None:
        return {"intent": _rule_intent(_last_text(state)), "needs": fallback_needs, "usage": None}
    template = get_template(state["template_id"])
    try:
        business = state.get("business_name", "the business")
        decision, usage = await models.fast.structured(
            RouteDecision, router_messages(business, template, _history(state), known)
        )
    except Exception as error:  # routing by keywords is good enough to keep the reply coming
        log.warning("Router LLM failed; using keyword rules", exc_info=True)
        return {
            "intent": _rule_intent(_last_text(state)),
            "needs": fallback_needs,
            "usage": {"detail": f"LLM failed ({type(error).__name__}); used keyword rules", "costInr": 0.0},
        }
    return {"intent": decision.intent, "needs": decision.needs.model_dump(), "usage": _usage(usage)}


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


async def visits(state: ConversationState, config: RunnableConfig) -> ConversationState:
    """The visit calendar for the agents: free slots and the customer's own visit, if any."""
    load = _calendar_loader(config)
    if load is None:
        return {"calendar": None, "calendar_detail": "No calendar for this chat"}
    try:
        calendar = await load()
    except Exception as error:
        log.warning("Loading the calendar failed", exc_info=True)
        return {"calendar": None, "calendar_detail": f"Couldn't load the calendar ({type(error).__name__})"}
    free = len(calendar.get("slotKeys") or [])
    detail = f"{free} free slots" if free else "No free slots"
    if upcoming := calendar.get("upcoming"):
        detail += f"; their visit: {upcoming['label']}"
    return {"calendar": calendar, "calendar_detail": detail}


_DONE = {"book": "booked", "move": "moved", "cancel": "cancelled"}


def _visit_problem(answer: AgentReply, calendar: dict | None, *, can_book: bool, talk: str) -> str | None:
    """What's wrong with the reply's visit, or None. The visit it asks for must be possible and talked
    about, and the reply may only say a visit was booked, moved or cancelled when `visit` really does that.
    `talk` is the recent chat, without this draft."""
    visit = answer.visit if can_book else None
    if visit is not None and (problem := _action_problem(visit, calendar)):
        return problem
    if visit is not None and visit.action != "cancel" and not _time_mentioned(visit.slot or "", talk):
        return f"nobody mentioned {visit.slot[11:]}: book only a time they asked for or agreed to"
    said = answer.reply_says_visit
    if said and said != _DONE.get(visit.action if visit else ""):
        return f"the reply says their visit was {said}, but `visit` doesn't do that"
    return None


def _action_problem(visit: VisitAction, calendar: dict | None) -> str | None:
    """Why the visit the model asked for can't be done; None if it can."""
    if calendar is None:
        return "there is no calendar to book in"
    if visit.action == "cancel":
        return None if calendar.get("upcoming") else "they have no visit to cancel"
    if visit.action == "move" and not calendar.get("upcoming"):
        return "they have no visit to move"
    if visit.slot not in (calendar.get("slotKeys") or []):
        return f"{visit.slot or 'no slot'} is not one of the free slots"
    return None


def _time_mentioned(slot: str, talk: str) -> bool:
    """Whether the slot's time came up in the chat: asked for by the customer or offered by the AI.

    Seen live: the AI offered 11 and 3, the customer said "the first one", and it booked 10:00. A slot
    nobody mentioned is a guess. Loose on purpose ("10" in "10 December" counts): it catches guesses,
    it doesn't judge wording."""
    hour = int(slot[11:13])
    hours = {str(hour), f"{hour:02d}", str(hour % 12 or 12)}
    numbers = set(re.findall(r"(?<![\d:])(\d{1,2})(?!\d)", talk))
    noon = hour == 12 and re.search(r"\b(noon|dopahar|dopehar)\b", talk, re.IGNORECASE)
    return bool(numbers & hours or noon)


def _add_usage(first: dict[str, Any], second: dict[str, Any]) -> dict[str, Any]:
    """Two LLM calls for one reply (a redo): add their tokens and cost; the detail is the second's."""
    return {
        **second,
        "inputTokens": first["inputTokens"] + second["inputTokens"],
        "outputTokens": first["outputTokens"] + second["outputTokens"],
        "costInr": first["costInr"] + second["costInr"],
    }


async def projects(state: ConversationState, config: RunnableConfig) -> ConversationState:
    """Match the business's projects to what the buyer wants, by rules in code (catalog/matching.py)."""
    load = _catalog_loader(config)
    if load is None:
        return {"catalog": None, "catalog_detail": "No project list for this chat"}
    try:
        catalog: list[ProjectInfo] = await load()
    except Exception as error:
        log.warning("Loading projects failed", exc_info=True)
        return {"catalog": None, "catalog_detail": f"Couldn't load projects ({type(error).__name__})"}
    if not catalog:
        return {"catalog": {"projects": 0}, "catalog_detail": "No projects in the catalog yet"}

    needs = BuyerNeeds.model_validate(state.get("needs") or {})
    template = get_template(state["template_id"])
    result = match_projects(needs, catalog, stretch_pct=template.budget_stretch_pct)
    return {
        "catalog": {
            "projects": result.projects,
            "names": [p.name for p in catalog],
            "matches": [_match_for_prompt(m) for m in result.matches],
            "leftOut": result.left_out,
            # Whether the customer agreed to look above their budget or in another city (None: not asked)
            "stretchAgreed": needs.open_to_stretch,
            "otherCityAgreed": needs.open_to_other_cities,
            "city": needs.city,
            # Nothing suits, and we know where and for how much: the team takes it from here.
            "noMatch": _buyer_summary(needs)
            if not result.matches and needs.city and needs.budget_max_lakh
            else None,
        },
        "catalog_detail": _describe_matching(needs, result.matches, result.projects, result.left_out),
    }


def _match_for_prompt(match: Match) -> dict[str, Any]:
    p = match.project
    return {
        "name": p.name,
        "city": p.city,
        "locality": p.locality,
        "status": p.status.replace("_", " "),
        "possession": p.possession,
        "fit": match.fit,
        "extraLakh": match.extra_lakh,
        "configurations": [
            {"label": c.label, "carpetSqft": c.carpet_sqft, "price": price_range(c)}
            for c in match.configurations
        ],
        "highlights": list(p.highlights),
        "investmentPoints": list(p.investment_points),
    }


def _buyer_summary(needs: BuyerNeeds) -> str:
    """ "Navi Mumbai · ≤ 100 L · 2 BHK · living": what the buyer wants, for the trace and the team."""
    wanted = [
        needs.city,
        ", ".join(needs.areas) if needs.areas else None,
        f"≤ {needs.budget_max_lakh:g} L" if needs.budget_max_lakh else None,
        needs.configuration,
        needs.purpose,
        "no stretch" if needs.open_to_stretch is False else None,
    ]
    return " · ".join(w for w in wanted if w) or "nothing yet"


def _describe_matching(needs: BuyerNeeds, matches: list[Match], total: int, left_out: dict) -> str:
    """For the trace: what we know about the buyer and which projects suit."""
    known = _buyer_summary(needs)
    labels = {"fits": "fits", "stretch": "stretch", "other_city": "other city"}
    found = ", ".join(
        f"{m.project.name} ({labels[m.fit]}{f' +{m.extra_lakh:g} L' if m.extra_lakh else ''})"
        for m in matches
    )
    summary = f"{len(matches)} of {total} suit: {found}" if matches else f"none of {total} suit"
    out = "; ".join(f"{', '.join(names)} ({reason})" for reason, names in left_out.items())
    return f"Buyer: {known}. {summary}" + (f"; left out {out}" if out else "")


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
    calendar = state.get("calendar")
    messages = agent_messages(
        agent,
        business=state.get("business_name", "the business"),
        template=template,
        language=state.get("language", "en"),
        qualification=known,
        history=_history(state),
        persona=Persona.model_validate(state.get("persona") or {}),
        customer_name=state.get("customer_name"),
        knowledge=state.get("knowledge") or [],
        catalog=state.get("catalog"),
        calendar=calendar,
    )
    answer, usage = await models.main.structured(AgentReply, messages)
    used = _usage(usage)
    can_book = agent == "scheduler"
    talk = " ".join(m["content"] for m in _history(state)[-6:])
    if problem := _visit_problem(answer, calendar, can_book=can_book, talk=talk):
        # The reply may say it's booked when it isn't: have it written again, knowing why.
        redo = [
            {**messages[0], "content": messages[0]["content"] + _REDO.format(problem=problem)},
            *messages[1:],
        ]
        answer, again = await models.main.structured(AgentReply, redo)
        used = _add_usage(used, _usage(again))
    visit_problem = _visit_problem(answer, calendar, can_book=can_book, talk=talk) if problem else None
    visit = None
    if can_book and answer.visit is not None and visit_problem is None:
        visit = answer.visit.model_dump()
    reply = strip_leaked_fields(answer.reply, template)[:MAX_REPLY_CHARS]
    handoff = (answer.handoff_reason or "").strip()[:200] or None
    if visit_problem:  # still asking for an impossible visit: its reply can't be trusted
        reply, handoff = "", f"Couldn't book the visit: {visit_problem}"
    if not reply:  # nothing to send: a person answers instead
        handoff = handoff or EMPTY_REPLY
    elif no_match := (state.get("catalog") or {}).get("noMatch"):
        # The reply told them the team will reach out: make that true, whatever the model decided.
        handoff = handoff or f"No project fits: {no_match}"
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
    # Only real project names: the catalog's spelling, never one the model made up.
    names = {name_key(n): n for n in (state.get("catalog") or {}).get("names") or []}
    chosen = [names[k] for n in answer.interested_in if (k := name_key(n)) in names]
    # A customer who names a project is interested in it, whether or not the model noted it.
    latest = next((m["content"] for m in reversed(_history(state)) if m["role"] == "user"), "")
    named = [name for key, name in names.items() if len(key) >= 4 and key in name_key(latest)]
    interests = list(dict.fromkeys([*chosen, *named]))
    return {
        "reply": reply,
        "sources": sources,
        "interests": interests,
        "answers": answers,
        "score": answer.score,
        "handoff_reason": handoff,
        "visit": visit,
        "usage": used,
    }


_REDO = """

Your previous draft had a problem with the visit: {problem}. Write the reply again. Say a visit is \
booked, moved or cancelled only when `visit` does exactly that in this reply, and only what the visit \
calendar allows; if their time isn't free or it's unclear which slot they mean, offer free slots or ask \
instead."""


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
