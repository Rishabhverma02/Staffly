"""Run the agent graph for one customer message and record each step: the trace.

The graph is streamed node by node, so each step's time is measured as it happens and a crash
mid-run still leaves the steps that did run. Nothing here touches the database.
"""

import time
from collections.abc import Awaitable, Callable
from dataclasses import dataclass, field
from functools import lru_cache
from typing import Any

from app.agents.graph import build_graph
from app.agents.llm import Models, get_models
from app.agents.state import ConversationState
from app.catalog.matching import ProjectInfo
from app.knowledge.search import KnowledgeSearch

# What each node is, for the Traces page.
_NODE_KIND = {
    "guardrails": "guardrail",
    "router": "agent",
    "knowledge": "retrieval",
    "projects": "tool",
    "visits": "tool",
}
REPLY_NODES = {"sales", "support", "scheduler", "safe_reply"}


@lru_cache
def _graph():
    return build_graph()


@dataclass
class GraphRun:
    state: dict[str, Any] = field(default_factory=dict)
    steps: list[dict[str, Any]] = field(default_factory=list)
    total_ms: int = 0
    replied_by: str | None = None  # the node that wrote the reply
    cost_inr: float = 0.0  # all LLM calls in this run

    @property
    def reply(self) -> str | None:
        return self.state.get("reply")

    @property
    def blocked(self) -> bool:
        return bool(self.state.get("blocked"))


def describe(node: str, update: dict[str, Any]) -> tuple[str, str]:
    """A one-line description of what a node did, and its status."""
    if node == "guardrails":
        if update.get("blocked"):
            return "Looks like a prompt-injection attempt: blocked, handed to a person", "blocked"
        return "Input clean", "ok"
    if node == "knowledge":
        return update.get("knowledge_detail") or "Searched the knowledge base", "ok"
    if node == "projects":
        return update.get("catalog_detail") or "Matched projects", "ok"
    if node == "visits":
        return update.get("calendar_detail") or "Loaded the calendar", "ok"
    usage = update.get("usage") or {}
    via = f" · {usage['detail']}" if usage.get("detail") else ""
    if node == "router":
        return f"intent={update.get('intent', 'other')}{via}", "ok"
    reply = update.get("reply") or ""
    parts = [f"Reply drafted ({len(reply)} characters)" if reply else "No reply written"]
    if visit := update.get("visit"):
        parts.append(f"{_VISIT_DONE[visit['action']]} {visit.get('slot') or ''}".rstrip())
    if update.get("interests"):
        parts.append("interested in " + ", ".join(update["interests"]))
    if update.get("sources"):
        parts.append("cited " + ", ".join(f"[{n}]" for n in update["sources"]))
    if update.get("answers"):
        parts.append("learned " + ", ".join(sorted(update["answers"])))
    if update.get("handoff_reason"):
        parts.append(f"asked for a person: {update['handoff_reason']}")
    return "; ".join(parts) + via, "ok"


_VISIT_DONE = {"book": "booked a visit", "move": "moved the visit to", "cancel": "cancelled the visit"}


class GraphFailed(Exception):
    """The graph raised. Carries the steps that ran before the failure, for the trace."""

    def __init__(self, run: GraphRun, cause: BaseException):
        super().__init__(f"{type(cause).__name__}: {cause}")
        self.run = run


_DEFAULT = object()


async def run_graph(
    state: ConversationState,
    models: Models | None | object = _DEFAULT,
    knowledge: KnowledgeSearch | None = None,
    catalog: Callable[[], Awaitable[list[ProjectInfo]]] | None = None,
    calendar: Callable[[], Awaitable[dict[str, Any]]] | None = None,
) -> GraphRun:
    """Run the graph. `models` defaults to the configured LLM (None: no LLM, no reply).

    `knowledge` searches the business's documents; without it the agents have no business facts.
    `catalog` loads the business's projects for matching; without it no projects are recommended.
    `calendar` loads the free visit slots and the customer's visit; without it nothing can be booked.
    """
    if models is _DEFAULT:
        models = get_models()
    run = GraphRun(state=dict(state))
    started = last = time.perf_counter()
    config = {
        "configurable": {"models": models, "knowledge": knowledge, "catalog": catalog, "calendar": calendar}
    }
    try:
        async for chunk in _graph().astream(state, config, stream_mode="updates"):
            for node, update in chunk.items():
                now = time.perf_counter()
                update = update or {}
                detail, status = describe(node, update)
                usage = update.get("usage") or {}
                cost = float(usage.get("costInr") or 0.0)
                run.cost_inr += cost
                run.steps.append(
                    {
                        "kind": "llm" if usage.get("model") else _NODE_KIND.get(node, "agent"),
                        "name": node,
                        "detail": detail,
                        "durationMs": round((now - last) * 1000),
                        "status": status,
                        "costInr": round(cost, 4) if usage.get("model") else None,
                    }
                )
                run.state.update(update)
                if node in REPLY_NODES:
                    run.replied_by = node
                last = now
    except Exception as error:
        run.total_ms = round((time.perf_counter() - started) * 1000)
        raise GraphFailed(run, error) from error
    run.total_ms = round((time.perf_counter() - started) * 1000)
    return run
