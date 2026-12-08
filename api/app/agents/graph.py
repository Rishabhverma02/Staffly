"""The multi-agent workflow.

inbound message
     │
guardrails ──blocked──▶ safe_reply ──▶ END
     │
   router ──▶ knowledge ──▶ projects ──▶ visits ──┬─ new_enquiry / negotiate ──▶ sales ─────▶ END
   (intent,   (search the   (match the    (free      ├─ question ─────────────────▶ support ───▶ END
    needs)     documents)    catalog)      slots)    └─ book_visit ───────────────▶ scheduler ─▶ END
"""

from langgraph.graph import END, START, StateGraph

from app.agents import nodes
from app.agents.state import ConversationState

_ROUTES = {
    "new_enquiry": "sales",
    "negotiate": "sales",
    "other": "sales",
    "question": "support",
    "book_visit": "scheduler",
}


def build_graph():
    g = StateGraph(ConversationState)
    g.add_node("guardrails", nodes.guardrails)
    g.add_node("safe_reply", nodes.safe_reply)
    g.add_node("router", nodes.router)
    g.add_node("knowledge", nodes.knowledge)
    g.add_node("projects", nodes.projects)
    g.add_node("visits", nodes.visits)
    g.add_node("sales", nodes.sales)
    g.add_node("support", nodes.support)
    g.add_node("scheduler", nodes.scheduler)

    g.add_edge(START, "guardrails")
    g.add_conditional_edges("guardrails", lambda s: "safe_reply" if s.get("blocked") else "router")
    g.add_edge("router", "knowledge")
    g.add_edge("knowledge", "projects")
    g.add_edge("projects", "visits")
    g.add_conditional_edges("visits", lambda s: _ROUTES[s.get("intent", "other")])
    for leaf in ("safe_reply", "sales", "support", "scheduler"):
        g.add_edge(leaf, END)

    # TODO(phase 2): compile with a Postgres checkpointer so approvals can pause and resume a run.
    return g.compile()
