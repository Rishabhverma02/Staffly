# Staffly architecture

Staffly is an AI employee for small businesses that live on new leads. It replies to every lead on
WhatsApp, email and web chat within seconds, in English, Hindi or Hinglish. It qualifies each lead,
answers questions from the business's own documents, books visits or calls, and updates the CRM.
Anything risky goes to a person for approval first.

## System overview

```
 WhatsApp Cloud API   Gmail   Web chat   Lead sources (Meta Lead Ads, portal emails, forms)
        │               │        │                 │
        └───────────────┴────────┴─────────────────┘
                              │  webhooks
                              ▼
                 ┌─────────────────────────┐        ┌──────────────────────┐
                 │  FastAPI  (api/)        │◀──────▶│  Next.js dashboard   │
                 │  • verify + store msg   │  REST  │  (web/)              │
                 │  • REST for dashboard   │  + SSE │  inbox, leads,       │
                 │  • auth (JWT), tenancy  │        │  approvals, traces…  │
                 └───────────┬─────────────┘        └──────────────────────┘
                             │ enqueue
                             ▼
                 ┌─────────────────────────┐
                 │  Redis  (queue + cache) │
                 └───────────┬─────────────┘
                             ▼
                 ┌──────────────────────────────────────────────────────────────────────────┐
                 │  Celery worker: LangGraph agent run                                      │
                 │                                                                          │
                 │  guardrails ─▶ router ─▶ knowledge ─▶ projects ─▶ visits ─┬─▶ sales      │
                 │   (injection,           (search the    (match      (free  ├─▶ support    │
                 │    PII mask)             documents)     buyer)     slots) └─▶ scheduler  │
                 │                                                                          │
                 │  tools: calendar · CRM · WhatsApp/Gmail send ·                           │
                 │         knowledge search · approvals.create                              │
                 └───────┬───────────────────────────┬──────────────────────────────────────┘
                         ▼                           ▼
        ┌──────────────────────────────┐   ┌──────────────────────┐
        │ PostgreSQL + pgvector        │   │ Langfuse             │
        │ tenants, leads, messages,    │   │ traces, cost,        │
        │ bookings, approvals,         │   │ latency, evals       │
        │ documents, chunks            │   └──────────────────────┘
        │ + LangGraph checkpoints      │
        └──────────────────────────────┘
```

## Repository layout

| Path | What it holds |
|---|---|
| `web/` | Next.js 16 app (App Router) with two root layouts: the public website at `/` in `src/app/(site)` and the dashboard at `/dashboard` in `src/app/(dashboard)/dashboard`. Both are styled with styled-components; the layout and naming rules are in [FRONTEND_STRUCTURE.md](FRONTEND_STRUCTURE.md). Server Components read the API; Server Actions write to it. |
| `web/src/types/` | Frontend domain types, one file per area. Kept in step with `api/app/schemas/`. |
| `web/src/lib/api.ts`, `apiClient.ts`, `actions.ts` | Server-only API client and the Server Actions the browser calls. The business ID never reaches the browser. |
| `web/src/lib/template.ts` | The active industry template on the frontend. |
| `api/app/api/routes/` | HTTP endpoints: webhooks, leads, approvals, health. |
| `api/app/agents/` | LangGraph state, nodes and graph wiring; prompts; the LLM provider layer (`llm.py`). |
| `api/app/catalog/` | The business's projects: matching them to a buyer's needs by fixed rules (`matching.py`) and reading them out of documents with the LLM (`extraction.py`). Storing them is `app/services/projects.py`. |
| `api/app/calendar/` | Visit slots by fixed rules (`slots.py`): the slots inside the visit hours, which are free, and how to describe them to the AI. Google Calendar over its REST API (`google.py`). Booking, moving and cancelling is `app/services/bookings.py`, keeping Google in step is `app/services/calendar_sync.py`, and the AI's message about a team change is `app/services/visit_notices.py`. |
| `api/app/knowledge/` | Knowledge base parts: reading files (`extract.py`), splitting into passages (`chunking.py`), the embedding provider (`embeddings.py`) and merging search rankings (`search.py`). Storing and searching is `app/services/knowledge.py`. |
| `api/app/guardrails/` | Prompt-injection check, PII masking, approval policy. |
| `api/app/templates/` | Industry templates (YAML): qualification fields, stages, scoring, approval policy, follow-ups. |
| `api/app/db/` | SQLAlchemy models and session. |
| `api/app/workers/` | Celery app and background tasks. |
| `docker-compose.yml` | Postgres (pgvector), Redis, API, worker. |

## How one message flows

1. **Receive.** Meta calls `POST /webhooks/whatsapp`. The API checks the `X-Hub-Signature-256`
   header, finds the business by the number the message was sent to (`tenants.whatsapp_phone_number_id`),
   the lead by the customer's number (a new lead the first time) and their open WhatsApp conversation,
   stores the message (deduplicated on the WhatsApp message id; a retried delivery that was never
   answered is queued again), queues a job and returns `200` at once. Meta retries slow webhooks, so no
   LLM work happens in the request. Delivery updates (sent, delivered, read, failed) arrive the same way.
2. **Load context.** The worker loads the tenant, its industry template, the lead's qualification
   answers and the lead's long-term memory summary.
3. **Guardrails.** Prompt-injection check, then PII masking before any text reaches an LLM.
4. **Route.** The router classifies intent with a structured output: new enquiry, question,
   booking or negotiation. It also notes what the buyer wants so far (city, areas, budget, configuration,
   living or investment, and whether they agreed to go above budget or look at another city).
5. **Search.** The knowledge base is searched for the customer's message (with the previous one when
   it's a short follow-up like "Uska price?"). The best passages go to whichever agent replies.
6. **Match projects.** Code, not the LLM, picks which of the business's active, reviewed projects suit the
   buyer (see *Consultative selling* below). Up to three go to the agent, each marked as fitting, a stretch,
   or in another city.
6b. **Load the calendar.** The free slots (visit hours minus booked visits) and the customer's own visit,
   if they have one.
7. **Act.** The chosen agent:
   - **Sales** understands what the buyer needs, recommends a matching project with reasons that fit
     them, scores the lead and notes which projects they're interested in.
   - **Support** answers questions from the knowledge base and cites the documents it used.
   - **Scheduler** offers free slots and books, moves or cancels the customer's visit. Code checks the
     visit before the reply is sent, and the pipeline books it before sending (see *Visits* below).
8. **Ask the team.** When only the team can answer (`ask_team`: discount, payment, commitment,
   complaint, or a question the documents don't answer; the router's *negotiate* intent counts as a
   discount until the team has written in the chat), the reply says the team will get back to them
   and is sent at once. The question becomes a row in `approvals` (one open per chat: asking again
   updates it). The team **answers** it (sent as a team message), **takes over**, or **dismisses** it;
   a team reply from the chat answers it too. Nothing pauses. The agents get the team's latest
   messages in the prompt as decided facts, so they build on an offer instead of asking again. Each
   question is kept with the team's answer: what CP11 learns from.
9. **Reply and record.** Every reply in a WhatsApp chat (the AI's, the team's, an answer from Approvals,
   a visit notice) is marked `pending` by `add_message` and goes through an **outbox**: after the database
   commit, a `send_whatsapp_message` task sends it with the Cloud API, so nothing is sent for a change
   that was rolled back. Outside the 24-hour window it isn't sent and the message says why. Then update
   the CRM and memory summary,
   and record the run's trace (each step with its time and cost) in the `agent_runs` table, shown on the
   dashboard's *Agent traces* page. Langfuse comes later for deeper LLM analysis.

Steps 2 to 9 are one function, `app/services/pipeline.py`, used by every channel. If the AI is paused on a
conversation (a person took over, or it's closed) the run is recorded as *skipped* and nothing is sent. If a
message is blocked or a run fails, the conversation goes to a person; the customer's message is never lost.

## Key design decisions

- **Industry-agnostic core, industry templates at the edge.** Everything that changes per
  industry is YAML in `api/app/templates/`: qualification fields, pipeline stages, lead scoring,
  approval limits and follow-up timing. Adding an industry means adding a template, not changing code.
  The launch industry is not final; real estate is the demo template.
- **Webhook in, worker out.** The API never runs agents in the request. This keeps webhooks
  fast and lets workers retry on LLM or tool failures. The one exception is the dashboard's test chat,
  which runs the same pipeline inside the request so the person testing sees the reply at once.
- **Test data stays out of real data.** Test chats belong to leads marked `is_test`, which the leads list,
  inbox and numbers leave out.
- **Multi-tenant from day one.** Every business-owned row has `tenant_id` and every query filters on it.
  Phase 3 adds Postgres row-level security as a second guard. Each tenant has its own AI spend cap.
- **Humans approve, agents propose.** Risky actions are stored as the exact tool call to run,
  so what a person approves is exactly what runs.
- **One database.** Postgres holds relational data, vectors (pgvector) and LangGraph checkpoints.
  A separate vector database isn't needed at this scale.
- **The LLM provider can be swapped.** `app/agents/llm.py` is the only code that knows the provider
  (Gemini, OpenAI or any OpenAI-compatible API, Claude), chosen with `LLM_PROVIDER`/`LLM_MODEL`. Agents
  ask for typed answers (Pydantic models via structured output), never free text to parse. A fast model
  routes (`LLM_FAST_MODEL`), the main one replies, and `LLM_FALLBACK_MODEL` answers when a model is busy.
  Development starts on the free Gemini tier; paid models are a settings change.
- **Two LLM calls per message.** Route, then reply. The reply call also returns what the customer told
  us (qualification answers), a lead score and whether a person should take over, so no extra calls
  are needed. Answers are kept only if the customer actually said them (models sometimes "learn" from
  their own questions), and only for the industry template's questions.
- **Human voice, honest identity.** Each business sets a persona (name, gender for Hindi grammar, tone,
  emojis; `tenants.persona`). The assistant writes like a member of the sales team and never volunteers
  that it's an AI, but if a customer sincerely asks, it says it's the business's assistant and offers a
  person. Deceiving customers would break trust and WhatsApp's business rules.
- **Every customer message is written by the LLM.** No pre-written replies, ever. When no reply can be
  written, nothing is sent and a person takes over with a note saying why. A blocked message gets a
  model-written "a colleague will message you" reply, generated without showing the model that message.
- **No invented facts.** Facts about the business (projects, prices, availability, dates) come only from
  the knowledge base passages the agent is given; anything else, the AI says the team will confirm, and
  it never concludes something doesn't exist because no document mentions it. The reply names the
  passages it used (`sources`), saved as the message's citations and shown under it. Discounts are
  never agreed: a discount request hands the chat to a person.
- **Hybrid search, no extra services.** Passages are found by meaning (pgvector, cosine, HNSW index) and
  by words (Postgres full-text, GIN index), merged by reciprocal rank fusion. Meaning matches Hinglish
  questions to English brochures; words catch exact names and numbers. With no embedding model, or when
  it fails, words alone still answer. Embeddings are a setting like the LLM (`EMBEDDING_MODEL`, default
  `gemini-embedding-001`, 768 numbers per passage). Each document records which model embedded it, and
  only passages from the current model are compared by meaning. Uploads are processed in the request:
  documents are small and the person uploading waits for the result. A reranking model can be added
  later if search quality needs it.
- **Consultative selling, with rules in code.** A good salesperson sells what fits, not everything. The
  LLM understands the buyer and writes the pitch, but which projects may be suggested is decided by
  `app/catalog/matching.py`, so the rules always hold:
  - Someone buying a home to live in only sees projects in their city. An investor may be shown other
    cities, but the agent asks first ("would you consider investing in Navi Mumbai?") and names the
    project only after a yes.
  - Configurations within the budget come first. Up to `budget_stretch_pct` above it (20% for real
    estate, set in the template) are offered only after asking whether they could stretch; once the buyer
    says no, those projects are dropped. Anything dearer is never suggested.
  - Until the buyer agrees, the prompt tells the agent not to name a stretch or other-city project, and the
    last check before replying repeats it: models follow the end of a prompt most closely.
  - If nothing fits, the agent says so honestly and never pushes. Once the buyer's city and budget are known, code hands the chat to a person with a summary of what they want, so "the team will reach out" is a real promise.
  The project list is authoritative: where it and a document disagree on a price, the list wins.
- **Projects from documents, checked by a person.** When a document is added, the LLM reads it for
  projects (name, place, status, configurations with prices, selling points) and saves new ones marked
  *needs review*. The AI only recommends a project once the business has checked it, because a price
  misread from a brochure would be quoted to buyers. Projects the business has edited are never changed
  by a later extraction. Owners can also add projects by hand; prices are typed in lakh and stored in rupees.
- **Visits: the AI confirms, the team can change.** Free slots come from the business's visit hours
  (`tenants.visit_hours`, defaults in the template) minus booked visits, computed in
  `app/calendar/slots.py` in the business's time zone. Only the scheduler books, and only a slot from
  its list: the reply's `visit` action is checked in code (free slot, the time came up in the chat, and
  a reply that says "booked", "moved" or "cancelled" must do that). A failed check gets one rewrite with
  the reason; after that nothing is sent and a person takes over, so the customer never gets a false
  confirmation. The pipeline books before the reply is sent; if the slot was taken meanwhile, the reply
  is dropped and a person takes over. Times outside the visit hours go to a person. The team moves or
  cancels visits on the Visits page, and the LLM writes the message to the customer. The calendar is
  built in and free.
- **Google Calendar: Staffly leads, Google follows.** A business can connect its Google Calendar (OAuth,
  `calendar.events` scope, refresh token encrypted with Fernet). Every visit change, by the AI or the
  team, is pushed as an event tagged with the booking's id; events in the calendar that aren't ours and
  aren't marked free block the visit slots they overlap (read at most once a minute per business). It's
  one-way for visits on purpose: two-way sync means conflict rules, and the team already changes visits
  in Staffly, where the AI can tell the customer. Google failing never blocks a booking: the error is
  saved on the connection and shown in Settings, and slots fall back to Staffly's own bookings. Plain
  REST with httpx, no Google SDK, so tests run against a fake Google.
- **Measured, not guessed.** Every prompt change runs a fixed eval set in CI. The dashboard tracks
  pass rate, cost per conversation and latency. Those numbers become the resume bullets.

## Deliberately left out at first

These are in the original plan but add little before there are real users. Each can be added later
without a rewrite: Kafka (Redis is enough), A2A between agents (they share one graph), n8n,
Prefect (Celery beat handles follow-ups), Ollama fallback, Razorpay billing (Phase 3).

## Build phases

| Phase | Scope |
|---|---|
| 0 (done) | Repo layout, dashboard UI on mock data, API skeleton, Docker Compose |
| 1 | WhatsApp webhook end to end, one agent with RAG, calendar booking, real LLM calls |
| 2 | Full multi-agent graph, lead memory, approvals with pause and resume, follow-ups |
| 3 | Auth, tenancy, billing, CI/CD, deployment |
| 4 | Evals in CI, Langfuse tracing, stronger guardrails, load test, pilot users |

## Open decisions

- Paid LLM models for production (development uses the free Gemini tier)
- Scanned PDFs (OCR), spreadsheets and website links in the knowledge base
- Hosting (AWS / GCP / a simpler PaaS for the first version)
- The launch industry (real estate is leading; coaching admissions is the alternative)
