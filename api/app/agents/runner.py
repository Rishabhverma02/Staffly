"""Run the agent graph for one customer message and record each step: the trace.

The graph is streamed node by node, so each step's time is measured as it happens and a crash
mid-run still leaves the steps that did run. Nothing here touches the database.
"""

import time
from dataclasses import dataclass, field
from functools import lru_cache
from typing import Any

from app.agents.graph import build_graph
from app.agents.state import ConversationState

# What each node is, for the Traces page.
_NODE_KIND = {"guardrails": "guardrail", "router": "agent"}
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
    if node == "router":
        return f"intent={update.get('intent', 'other')}", "ok"
    reply = update.get("reply") or ""
    return f"Reply drafted ({len(reply)} characters)", "ok"


class GraphFailed(Exception):
    """The graph raised. Carries the steps that ran before the failure, for the trace."""

    def __init__(self, run: GraphRun, cause: BaseException):
        super().__init__(f"{type(cause).__name__}: {cause}")
        self.run = run


async def run_graph(state: ConversationState) -> GraphRun:
    run = GraphRun(state=dict(state))
    started = last = time.perf_counter()
    try:
        async for chunk in _graph().astream(state, stream_mode="updates"):
            for node, update in chunk.items():
                now = time.perf_counter()
                update = update or {}
                detail, status = describe(node, update)
                run.steps.append(
                    {
                        "kind": _NODE_KIND.get(node, "agent"),
                        "name": node,
                        "detail": detail,
                        "durationMs": round((now - last) * 1000),
                        "status": status,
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
