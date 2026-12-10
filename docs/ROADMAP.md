# Staffly roadmap

What's built, what's next, and why. Phase 1 is built in small checkpoints (CP), each with tests.

## Phase 1: the AI sales employee

| Checkpoint | What | Status |
|---|---|---|
| CP0–CP4 | Setup, tenancy, leads and conversations, dashboard, message pipeline with traces | Done |
| CP5 | LLM agents with a per-business persona | Done |
| CP6 | Knowledge base: documents, hybrid search, cited answers | Done |
| CP6.5 | Project catalog and consultative selling | Done |
| CP7 | Site-visit booking with a built-in calendar | Done |
| CP7.5 | Google Calendar sync | Done |
| CP8 | **Approvals**, and saving the team's corrections | Done |
| CP9 | **WhatsApp** (Cloud API), plus a running summary for long chats and returning customers | 9a done, 9b next |
| CP10 | **Evals**: replay test conversations before any change goes live | |
| CP11 | **Learning** from conversations, approved by the team | |

### CP8 Approvals

- Questions only the team can answer (discounts and offers, prices or promises not in the documents,
  complaints, anything the documents don't cover): the AI tells the customer the team will get back to
  them, and the question waits in Approvals. The team answers it, takes over, or dismisses it; the AI
  treats whatever the team wrote as decided and builds on it. Always on, no setting.
- **Every question is saved with the team's answer.** These are the best signal for CP11 (they show
  what the documents are missing), so they are collected from day one.

### CP9 WhatsApp

- **9a (done):** direct integration with the WhatsApp Cloud API: webhook in (new leads and chats from
  the first message), every reply out through an outbox, delivery ticks, the 24-hour window, and
  *Settings → WhatsApp*. Templates (for messages after 24 hours) come with follow-ups in Phase 2.
- **9b:** the running summary below.
- **Memory for long chats:** the agents see the last 20 messages plus the facts saved on the lead
  (qualification, interests, visits). CP9b adds a short running summary of older messages, so long chats
  and customers who come back later keep the full picture.

### CP10 Evals

- A test set of conversations per industry (and later per business) with expected outcomes: books only
  free slots with a purpose and project, honest about what it doesn't know, right language, no
  pre-written replies.
- Runs on every prompt or model change, and before any CP11 lesson goes live.

### CP11 Learning (agents get better from their own conversations)

The model isn't retrained. What worked is fed back into the prompts, per business, with the team in
control and evals as the safety net.

1. **Team corrections** (collected since CP8) are shown to the agent as examples in similar situations.
2. **What worked:** conversations that ended in a booked visit or a won deal become examples; a new chat
   that looks similar is shown one or two good past replies (the same search as the knowledge base).
3. **Lessons page:** every week an LLM reviews conversations and suggests lessons ("customers often ask
   about parking at Sunrise Residency; the documents don't say"). The owner approves or rejects each;
   approved ones go into that business's prompt and can be switched off any time.
4. **Knowledge gaps:** questions the AI couldn't answer become a list of things to add to the documents.
5. **Guarded by CP10:** a lesson goes live only if the evals still pass.

Not planned: fine-tuning a model on chats. It needs thousands of examples per business, is costly and
hard to undo, and risks mixing businesses' data. Revisit only if prompts plus examples stop being enough.

## Integrations

Core connections are **direct integrations** (our code calls the provider's API), like Google Calendar:
WhatsApp (CP9), then email and a voice agent/number. Every action that affects the real world goes
through our code's checks, never straight from the LLM.

MCP may come later for:
- **Staffly as an MCP server**, so an owner can ask Claude or ChatGPT about their leads and visits.
- **Long-tail tools** a business already uses (its own CRM, Sheets), read-only or behind approvals.

## Later

- Email and voice channels.
- Going live: hosting, production secrets (`TOKEN_ENCRYPTION_KEY` required), Google app verification.
- More industry templates beyond real estate.
