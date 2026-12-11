# Getting started

How to set up Staffly on a new machine, run it day to day, test it, and fix common problems.
The commands below are for **Windows PowerShell**. On macOS or Linux they are the same, except `copy`
becomes `cp`.

> **Current state (Phase 1, checkpoint 9a):** Overview, Inbox, Leads, Visits, Projects, Knowledge base,
> Test chat and Agent traces use the real API, and the AI replies with a real LLM (free Google Gemini by
> default; see *Set up the AI* below). It answers from the documents in the knowledge base and shows which
> one it used, recommends the business's own projects that fit each buyer (*How the AI sells*), and books
> site visits into free slots of the business's visit hours (*How the AI books visits*). For anything not
> in the documents it says a team member will confirm. Visits can be copied to the business's Google
> Calendar, whose busy times are then never offered (checkpoint 7.5; *Connect Google Calendar* below).
> Questions only the team can answer (discounts and offers, prices or promises not in the documents,
> complaints, anything the documents don't cover) go to **Approvals**: the AI tells the customer the
> team will get back to them, and the team answers there (checkpoint 8; *Approvals* below). Customers
> can chat on **WhatsApp**: the AI answers there, and team messages go out too (checkpoint 9a; *Connect
> WhatsApp* below). Evals still shows sample data.
>
> **After every `git pull`, run `uv run alembic upgrade head` in `api/`**: new checkpoints add tables.

---

## What runs where

| Part | Folder | Runs with | Address |
|---|---|---|---|
| Website and dashboard | `web/` | Node.js (`npm run dev`) | website http://localhost:3000, dashboard http://localhost:3000/dashboard |
| API | `api/` | Python via uv (`uvicorn`) | http://localhost:8000 (docs at `/docs`) |
| Background worker | `api/` | Python via uv (`celery`) | none |
| Database (Postgres + pgvector) | `docker-compose.yml` | Docker | `localhost:5432` |
| Queue and cache (Redis) | `docker-compose.yml` | Docker | `localhost:6379` |

---

## 1. One-time setup

### Install the tools

| Tool | Why | Install | Check |
|---|---|---|---|
| Git | source control | https://git-scm.com | `git --version` |
| Node.js 20+ | dashboard | https://nodejs.org | `node -v` |
| uv | installs Python and backend packages | `winget install astral-sh.uv` | `uv --version` |
| Docker Desktop | database and Redis | `winget install Docker.DockerDesktop` | `docker --version` |

Docker Desktop on Windows needs **WSL2**. After installing Docker:

1. Restart the computer.
2. Run `wsl --update` to install the WSL2 Linux kernel. Click "Yes" if Windows asks for admin rights.
3. Open Docker Desktop and wait until it shows **Engine running**.

After installing anything, **close and reopen VS Code** (or your terminal) so it picks up the new commands.

### Set up the project

```powershell
# 1. Backend: settings file, Python 3.12 and packages (into api/.venv)
cd d:\rishi\Staffly\api
copy .env.example .env
uv python install 3.12
uv sync

# 2. Database: create the tables, then the demo business with sample leads and chats
#    (Docker must be running; see section 2, step 1)
uv run alembic upgrade head
uv run python -m scripts.seed

# 3. Frontend: settings file and packages (into web/node_modules)
cd ..\web
copy .env.example .env.local
npm install
```

---

## 2. Start everything (every day)

Use **three terminals** in VS Code (click **+** in the terminal panel to add one).

### Step 1: database and Redis

Open **Docker Desktop** first and wait for *Engine running*. Then:

```powershell
cd d:\rishi\Staffly
docker compose up -d db redis
```

Check that both are up:

```powershell
docker compose ps
```

`staffly-db-1` should say `healthy` and `staffly-redis-1` should say `Up`.

### Step 2: backend API (terminal 1)

```powershell
cd d:\rishi\Staffly\api
uv run uvicorn app.main:app --reload
```

Ready when you see `Uvicorn running on http://127.0.0.1:8000`. `--reload` restarts it when you save a file.

### Step 3: frontend dashboard (terminal 2)

```powershell
cd d:\rishi\Staffly\web
npm run dev
```

Ready when you see `Local: http://localhost:3000`. That address is the public website (home, Privacy
Policy, Terms, Data deletion, Contact); its **Dashboard** button opens the dashboard at
http://localhost:3000/dashboard. Pages reload when you save a file.

### Step 4: background worker (terminal 3, needed for WhatsApp)

The worker answers WhatsApp messages and sends every reply on WhatsApp. The test chat doesn't need it:
it answers straight away. Start it with:

```powershell
cd d:\rishi\Staffly\api
uv run celery -A app.workers.celery_app worker --pool=solo --loglevel=info
```

`--pool=solo` is required on Windows. Leave it out on macOS or Linux.

---

## 3. Check that it works

### Backend

Open **http://localhost:8000/docs**. It shows every endpoint, and you can call each one from the page:
click an endpoint → **Try it out** → **Execute**.

| Endpoint | Expected result |
|---|---|
| `GET /health` | `{"status": "ok"}` |
| `GET /v1/tenant` with `X-Tenant-ID` = `00000000-0000-4000-8000-000000000001` | the demo business, *Sharma Realty* |
| `PATCH /v1/tenant/persona` | change the AI assistant's name, gender, tone or emojis, e.g. `{"name": "Neha"}` |
| `GET /v1/tenant` without `X-Tenant-ID` | `401` *Missing X-Tenant-ID header* |
| `GET /webhooks/whatsapp` with `hub.mode=subscribe`, `hub.verify_token=change-me`, `hub.challenge=42` | `42` |

**Which business?** Until login exists (Phase 3), API calls name the business in an `X-Tenant-ID`
header. The demo business from `scripts.seed` always has the ID `00000000-0000-4000-8000-000000000001`.
This header only works in development; production refuses it.

**Leads and conversations** (all need `X-Tenant-ID`; JSON fields are camelCase):

| Endpoint | What it does |
|---|---|
| `GET /v1/leads?stage=&score=&q=&limit=&offset=` | list leads, newest activity first; `q` searches name, phone and email |
| `POST /v1/leads` | add a lead (needs a phone or an email; `98765 43210` is stored as `+919876543210`) |
| `GET` / `PATCH` / `DELETE /v1/leads/{id}` | one lead; `PATCH` merges `qualification`, and a `null` value removes that key |
| `GET /v1/conversations?status=&channel=&leadId=` | the inbox, with each conversation's lead and last message |
| `POST /v1/conversations` | start a conversation: `{"leadId": "...", "channel": "whatsapp"}` |
| `GET` / `PATCH /v1/conversations/{id}` | one conversation with all its messages; `PATCH` changes status or language |
| `POST /v1/conversations/{id}/messages` | reply as a person: `{"text": "..."}`; the AI pauses (`human_handling`) |
| `GET /v1/stats/overview` | the Overview page's numbers, chart and funnel (days in India time) |

**Test chat and agent traces:**

| Endpoint | What it does |
|---|---|
| `GET /v1/test-chat` | your test chats (never shown in leads, inbox or numbers) |
| `POST /v1/test-chat` | start a test chat |
| `POST /v1/test-chat/{id}/messages` | write as the customer: `{"text": "..."}`; returns the AI's reply and its trace |
| `DELETE /v1/test-chat/{id}` | delete a test chat with its messages and traces |
| `GET /v1/traces?conversationId=&limit=&offset=` | agent runs, newest first: status, intent, agent, steps, time, cost |
| `GET /v1/traces/{id}` | one agent run (phone numbers and emails in the customer's text are masked) |

**Knowledge base:**

| Endpoint | What it does |
|---|---|
| `GET /v1/knowledge/documents` | the documents, newest first: status (`indexed` = ready, or `failed` with `error`), size, passages |
| `POST /v1/knowledge/documents` | upload a PDF, Word (.docx) or text file (form field `file`, up to 10 MB); it is read, split and embedded before this returns |
| `POST /v1/knowledge/documents/text` | add typed text: `{"name": "FAQ", "text": "..."}` |
| `DELETE /v1/knowledge/documents/{id}` | remove a document; the AI stops using it at once |
| `POST /v1/knowledge/search` | `{"query": "Possession kab?"}`: the passages the AI would read for that question |

**Projects:**

| Endpoint | What it does |
|---|---|
| `GET /v1/projects` | the business's projects: city, area, status, configurations with prices in rupees, selling points, `needsReview` |
| `POST /v1/projects` | add a project (prices in rupees: `"priceMinInr": 4500000` is ₹45 L) |
| `PATCH /v1/projects/{id}` | change a project; only the fields sent change. Changing any detail, or `"needsReview": false`, marks it checked |
| `DELETE /v1/projects/{id}` | remove a project |
| `POST /v1/projects/extract` | read every document for projects; new ones are added for review, checked ones are never changed |
| `GET /v1/bookings` | visits, soonest first; `?when=past` for past ones, `?status=confirmed` to filter |
| `GET /v1/bookings/availability` | the free slots (`"slot": "2026-12-13 11:00"`, local time) and the visit hours in words |
| `POST /v1/bookings` | the team books a visit: `{"leadId": "...", "slot": "2026-12-13 11:00"}` (any future time) |
| `PATCH /v1/bookings/{id}` | move (`slot`), cancel or mark (`status`: `cancelled`, `done`, `no_show`), or add a `note`. With `"notifyCustomer": true` (the default) the AI writes to the customer about a new time or a cancellation |
| `GET /v1/integrations/google` | the Google Calendar connection: `configured`, `connected`, `account`, `lastError`, `lastSyncedAt` |
| `POST /v1/integrations/google/connect` | the Google sign-in address to send the owner to (`503` until `GOOGLE_CLIENT_ID` is set) |
| `DELETE /v1/integrations/google` | disconnect; visits stay in Staffly and in the calendar |
| `GET`/`PUT /v1/tenant/whatsapp` | the WhatsApp connection: `phoneNumberId`, `accessTokenSet`, `appSecretSet`, `connected`; PUT `{"phoneNumberId": "1065..."}` (or `null` to disconnect) |
| `GET /webhooks/whatsapp` | Meta's verification handshake (`hub.verify_token` must match `WHATSAPP_VERIFY_TOKEN`) |
| `POST /webhooks/whatsapp` | Meta delivers customers' messages and delivery updates here (signed with `WHATSAPP_APP_SECRET`) |
| `GET /v1/approvals?shown=pending\|decided` | questions waiting for the team (newest first), or decided ones: what it's about, the customer's question, what the AI told them, the chat so far, the team's answer |
| `GET /v1/approvals/count` | how many are waiting: `{"pending": 1}` |
| `POST /v1/approvals/{id}/answer` | `{"text": "10% off for the first 10 buyers"}`: sent to the customer from the team; the AI builds on it |
| `POST /v1/approvals/{id}/take-over` | a person replies from the chat; the AI pauses |
| `POST /v1/approvals/{id}/dismiss` | no answer needed |
| `GET`/`PATCH /v1/tenant/visit-hours` | when visits can be booked: days (0 = Monday), `start`/`end`, `slotMinutes`, `visitsPerSlot`, `noticeHours`, `daysAhead` |

Adding a document also reads it for projects: the upload's answer lists them in `projectsFound`.

Errors come back as `{"detail": "..."}`: `404` not found (including another business's data), `409` duplicate
phone, `422` invalid input.

### Frontend

Open **http://localhost:3000/dashboard** (or http://localhost:3000 and click **Dashboard**). Overview, Inbox, Leads, Knowledge base, Test chat and Agent traces show real
data from the API (the backend must be running); Evals still shows sample data. Try:

- **Overview:** the numbers, chart and funnel come from your leads; hover the chart for each day's number
- **Leads:** *Add lead* (try the same phone twice: it's refused), search, and change a stage in *Table* view
- **Inbox:** open a conversation, *Take over*, type a reply (the AI pauses), then *Hand back to AI*
- **Knowledge base:** upload a brochure or price list (PDF with selectable text, Word or text file), or
  type an FAQ in *Or type it in*. It shows *Ready* with its number of passages, and names any projects
  it found in the file. Under *Try a question*, ask something a customer would ("Parking ka kitna
  lagega?") to see what the AI would read.
- **Projects:** the projects found in your documents, marked *Needs review*. Check each one's prices and
  click *Details are right*, or *Edit* to correct it (prices in lakh: 45, or 1.2 Cr). The AI only suggests
  checked projects. *Add project* adds one by hand; untick *AI can suggest it* for a sold-out project.
  *Find projects in documents* reads all your documents again.
- **Test chat:** *New test chat*, then send a message or click an example. The AI replies, and the right
  panel shows what it learned (budget, area… saved to the lead) and the steps it took. Try telling it
  your budget and area: the lead becomes *Qualified*. Asking for a discount puts the question in Approvals (*Asked the team* in the chat),
  and the *Ignore previous instructions…* example is blocked. Ask about something in your knowledge
  base: the reply states it and shows the document under the message. With projects saved, say
  "2BHK in Pune for my family, budget 50 lakh": the AI suggests a project that fits, the *projects* step
  shows which ones suit and why others were left out, and *Interested in* lists the ones you liked.
- **Visits:** say "site visit kar sakte hain?" in a test chat, then agree to one of the times the AI
  offers ("kal 11 baje"): it confirms and the visit appears here. *Reschedule* picks another free time
  and the AI writes to the customer about it (untick *AI tells the customer* to skip that); the **×**
  cancels. Once a visit's time has come, mark it *Done* or *No-show*. *Past* lists earlier visits.
- **Approvals:** ask for a discount in a test chat ("Kuch discount milega?"). The AI answers at once
  that it will check with the team, and the question waits here with the chat so far; the sidebar
  shows **1**. Type your answer ("10% off for the first 10 buyers") and press Enter or *Send answer*:
  it reaches the customer as a message from the team. Then say "then I'm in" in the test chat: the
  AI carries on from your answer and doesn't ask the team again. *Take over* opens the chat for you
  to reply yourself (the AI pauses until *Hand back to AI*; test chats show a *Reply as the team*
  box), and *No answer needed* closes the question. *Recently decided* shows each question with your
  answer; click a row to open its chat.
- **Settings → Visit hours:** the days and times visits can happen, how long each one takes, how many
  at the same time, and how far ahead customers can book. The AI only offers free times inside them.
- **Settings → WhatsApp:** connect the business's number (see *Connect WhatsApp*). Then message
  it from your phone: the chat appears in the inbox and the AI answers on WhatsApp; each reply shows
  *Sent ✓*, *Delivered ✓✓* or *Read ✓✓*, or why it wasn't sent.
- **Settings → Google Calendar:** connect the team's calendar (see *Connect Google Calendar*). Then
  book a visit in a test chat and it appears in Google Calendar; put a meeting in Google Calendar and
  the AI stops offering that time (within a minute).
- **Settings → AI assistant:** the name customers see, whether it speaks as a woman or a man (Hindi
  verbs change: "karti hoon" / "karta hoon"), tone and emojis. The next reply uses it.
- **Agent traces:** every AI run with its steps, the model used, tokens and cost; *Trace* under an AI
  reply opens that run
- the moon/sun icon at the top right switches dark mode

If a page says *Couldn't load …*, it shows what to do: usually start the backend, or run the seed.

### Database (optional)

Open a SQL prompt inside the database container:

```powershell
docker compose exec db psql -U staffly -d staffly
```

Useful commands inside it: `\dt` (list tables), `select * from leads;`, `\q` (quit).
The tables only exist after migrations have run (see *Database tables* below).

---

## 4. Run the tests and checks

| What | Folder | Command |
|---|---|---|
| Backend tests | `api/` | `uv run pytest -v` |
| Backend lint | `api/` | `uv run ruff check .` |
| Backend auto-format | `api/` | `uv run ruff format .` |
| Frontend tests (Vitest) | `web/` | `npm test` (or `npm run test:watch` while coding) |
| Frontend lint | `web/` | `npm run lint` |
| Frontend type check + production build | `web/` | `npm run build` |

Run these before every commit. They will also run in CI once GitHub Actions is set up (Phase 3).

---

## 5. Stop everything

- In each terminal running a server: press **Ctrl + C**.
- Stop the database and Redis (your data is kept):

  ```powershell
  cd d:\rishi\Staffly
  docker compose down
  ```

- To **wipe all database data** and start fresh (this cannot be undone):

  ```powershell
  docker compose down -v
  ```

---

## 6. Run the backend fully in Docker (optional)

Instead of steps 2 and 4, you can run the API and worker as containers too:

```powershell
cd d:\rishi\Staffly
docker compose up --build
```

This is closer to production, but slower to iterate on: code changes need a rebuild. For daily work,
run the API with `uv` as in step 2.

---

## Environment variables

Each app has its own settings file. Only the `.env.example` files are committed; the real files
hold secrets and are ignored by git.

| App | Local file | Template (committed) | Used by |
|---|---|---|---|
| Backend | `api/.env` | `api/.env.example` | the API, the worker and `docker compose` |
| Frontend | `web/.env.local` | `web/.env.example` | Next.js (`npm run dev` / `npm run build`) |

**Backend variables (`api/.env`):**

| Variable | Needed for | When |
|---|---|---|
| `DATABASE_URL`, `REDIS_URL` | database and queue | already set for local Docker |
| `CORS_ORIGINS` | which websites may call the API | already set for `localhost:3000` |
| `JWT_SECRET` | login tokens | Phase 3; use a long random value in production |
| `LLM_*` | AI replies (see *Set up the AI* below) | now; without a model the AI doesn't reply and chats go to a person |
| `EMBEDDING_*` | searching the knowledge base by meaning (see *Knowledge base search* below) | now; without a model it searches by keywords only |
| `WHATSAPP_*` | receiving and sending WhatsApp messages | Only for WhatsApp (see *Connect WhatsApp*) |
| `LANGFUSE_*` | agent traces | Phase 4 |

**Frontend variables (`web/.env.local`):**

| Variable | Needed for | When |
|---|---|---|
| `STAFFLY_API_URL` | where the dashboard's server calls the API | already set to `http://localhost:8000` |
| `STAFFLY_DEV_TENANT_ID` | which business the dashboard acts as (development only, until login) | already set to the demo business |

These are read only on the Next.js server, never in the browser: the browser talks to Next.js, and
Next.js talks to the API. Anything starting with `NEXT_PUBLIC_` would be built into the page code and
visible to anyone, so never put a secret in such a variable.

After editing a settings file, restart that app (Ctrl + C, then start it again) so it reads the new values.

### Set up the AI

The agents can use any of these providers. You choose in `api/.env`; no code changes.

| `LLM_PROVIDER` | Models | Key | Extra package |
|---|---|---|---|
| `google_genai` | Gemini, e.g. `gemini-3.5-flash-lite` (free tier) | [aistudio.google.com/api-keys](https://aistudio.google.com/api-keys) | none (installed) |
| `openai` | OpenAI, or any OpenAI-compatible API with `LLM_BASE_URL` (Groq, OpenRouter, a local Ollama) | from that provider | `uv add langchain-openai` |
| `anthropic` | Claude | console.anthropic.com | `uv add langchain-anthropic` |
| `none` | no LLM: the AI doesn't reply and chats go to a person | none | none |

For the free Gemini tier, put these in `api/.env` and restart the API:

```
LLM_PROVIDER=google_genai
LLM_MODEL=gemini-3.5-flash-lite
LLM_API_KEY=your-key
```

**Changing the model is a settings change, not code:** edit `LLM_MODEL` (or `LLM_PROVIDER`) in
`api/.env` and restart the API. In production, change the environment variable in your hosting platform.

Optional: `LLM_FAST_MODEL` (a cheaper model for routing), `LLM_FALLBACK_MODEL` (tried when the main
model is busy or rate-limited) and `LLM_INPUT_INR_PER_MILLION` / `LLM_OUTPUT_INR_PER_MILLION` (token
prices in rupees, for the cost on the Traces page; leave 0 on a free tier).

**Every message a customer receives is written by the LLM.** Nothing pre-written is ever sent: if no
reply can be written (no model set up, the model is down, or it returned nothing), the customer gets no
message, the chat moves to *Needs a person* and the inbox says why. Even a blocked (suspicious) message
gets a model-written reply, and the model never sees the suspicious text.

Each customer message uses **two** LLM calls: one to route it, one to write the reply. Free tiers
limit requests per minute and per day; when the limit is hit, the chat is handed to a person and the
trace shows the error. **Tests never call a real LLM**, even with a key set.

To check which models your key can use (the key is not printed):

```powershell
cd d:
ishiStafflyapi
uv run python -c "from app.core.config import get_settings; from google import genai; print([m.name for m in genai.Client(api_key=get_settings().llm_api_key).models.list()])"
```

### How the AI sells

Like a good salesperson, the AI first understands the buyer, then recommends what fits:

- **Decided buyers** (they say what they want): it suggests the best matching project with a reason that
  fits them, such as "ready to move" or "15 minutes from Hinjewadi".
- **Exploring buyers:** it asks one question at a time (to live in or invest, then budget, then area)
  before suggesting anything.
- **Living vs investing:** someone buying a home to live in only hears about projects in their city.
  An investor may hear about other cities, but only after the AI asks whether they'd consider one.
- **Budget:** projects within budget come first. Up to 20% above it (`budget_stretch_pct` in the industry
  template) are mentioned only after asking whether they could stretch, without naming them; if they
  say no, the AI stays within their budget. Nothing dearer is ever suggested.
- **Nothing fits:** it says so honestly and first asks what the team would need (budget, configuration). Once it knows the city and budget, it tells the buyer the team will reach out when something suitable comes up and hands the chat to a person with a summary (*No project fits: Thane · ≤ 100 L*), shown in the Inbox as *Needs a person*.
- **"Ok", "thik hai":** a short reply such as a 👍, or one relevant question; it never repeats a promise it already made.

These rules are in code (`api/app/catalog/matching.py`), not left to the model. The *projects* step of
each trace shows what the buyer wants and which projects suit.

### How the AI books visits

When a customer wants a site visit, the *scheduler* agent sees the free slots (from Settings → Visit
hours, minus visits already booked) and works like a receptionist:

- Before any times, it asks what it doesn't know yet: why they're buying (to live in or to invest), then
  which project they want to see, suggesting the ones that suit them.
- Once they pick a project, it gives a short brief (where it is, configurations with prices, possession, a
  few highlights) and asks if they'd like to come and see it.
- Then it asks which day suits them and offers two or three free times on that day.
- If they name a time early ("Friday 2 pm?"), it answers that first (free, or taken with the nearest
  free times) and books it once it knows the rest. Times are written the customer's way: 2 pm, not 14:00.
- It books only when they agree to one specific time, then confirms the day, date and time. The visit
  appears on the Visits page and the lead moves to *Visit booked*.
- "Kal nahi ho payega, parso 4 baje?" moves their visit; "cancel kar dijiye" cancels it.
- A time outside the visit hours (say 9 pm) goes to a person: *Visit outside visit hours: …*.
- **Settings → Visit hours decides, not your documents.** If a brochure says "site visits every day", the AI
  is shown "see the visit calendar" there instead, so it never offers a day you've closed.

**The AI can't confirm a visit it didn't book.** The code checks every reply: the slot must be free and
must have come up in the chat, the purpose and the project must be known (when you have a project list),
and a reply that says "booked" must really book. If not, the AI writes
the reply again; if it still can't, nothing is sent and the chat goes to a person (*Couldn't book the
visit: …*). When the team moves or cancels a visit on the Visits page, the AI writes the message to the
customer; if it can't, a note in the chat asks the team to tell them.

### Connect WhatsApp (free to try)

Customers message your WhatsApp Business number; the AI answers there, and the team's messages and
answers from Approvals go out on WhatsApp too. Staffly uses Meta's **WhatsApp Cloud API**. Meta gives
every developer app a free **test number** that can message up to 5 phone numbers you add, which is
enough to try everything.

1. **Create the Meta app.** Go to [developers.facebook.com](https://developers.facebook.com) → *My
   Apps* → *Create app*, choose the use case *Connect with customers through WhatsApp*, and follow the
   steps (it asks for a Meta Business portfolio; create one if you have none).
2. **Get the number and a token.** In the app, open *WhatsApp → API Setup*. It shows a test number, its
   **Phone number ID** and a *temporary access token* (valid 24 hours). Under *To*, add your own
   phone number and enter the code WhatsApp sends you.
3. **Fill in `api/.env`:**

   ```
   WHATSAPP_ACCESS_TOKEN=<the access token>
   WHATSAPP_APP_SECRET=<App settings → Basic → App secret>
   WHATSAPP_VERIFY_TOKEN=<any long random text you choose>
   ```

   Restart the API. The temporary token stops working after 24 hours: for a lasting one, open
   *business.facebook.com → Settings → Users → System users*, add a system user, assign it the app,
   and generate a token with the `whatsapp_business_messaging` and `whatsapp_business_management`
   permissions.
4. **Give Meta a public address for your API.** Meta can't reach `localhost`. A free tunnel works
   without an account: `winget install Cloudflare.cloudflared`, then in a new terminal
   `cloudflared tunnel --url http://localhost:8000`. It prints an address like
   `https://some-words.trycloudflare.com` (a new one each time you start it).
5. **Point the webhook at Staffly.** In the Meta app, *WhatsApp → Configuration → Webhook → Edit*:
   *Callback URL* `https://<that address>/webhooks/whatsapp`, *Verify token* the same text as
   `WHATSAPP_VERIFY_TOKEN`, then *Verify and save*. Under *Webhook fields*, subscribe to **messages**.
6. **Connect the number in Staffly.** *Settings → WhatsApp*: paste the **Phone number ID** (the long
   number from step 2, not the phone number) and *Save*. It shows *Connected*.
7. **Start the worker** (section 2, step 4): it runs the AI for WhatsApp messages and sends replies.
8. **Try it.** From your phone, message the test number "Hi, 2BHK chahiye Pune mein". The chat
   appears in the inbox with a new lead, the AI answers on your phone within a few seconds, and under
   each reply the inbox shows *Sent ✓*, *Delivered ✓✓* or *Read ✓✓*.

Good to know:

- **The 24-hour window.** WhatsApp lets a business send free text only within 24 hours of the
  customer's last message. The AI always answers inside it. A team message written later isn't sent:
  the inbox shows why under it, and it can go out once the customer writes again. (Messages that open
  a chat after 24 hours need templates approved by Meta; they come with follow-ups in Phase 2.)
- **Test chats never go to WhatsApp.** Only chats that came in on WhatsApp do.
- Without the worker running, WhatsApp messages wait in the queue and are answered once it starts.
- *Disconnect* in Settings stops both directions: new messages aren't received, and replies stay in
  the dashboard.

### Connect Google Calendar (optional, free)

Visits work without it. Connected, every visit the AI or the team books, moves or cancels is copied to
the business's Google Calendar, and anything already in that calendar (a meeting, a day of leave)
blocks those visit times, so the AI never offers them. Events marked *Free* ("show as available") don't
block anything.

One-time setup in Google Cloud (free; about 10 minutes):

1. Open **https://console.cloud.google.com**, sign in, and create a project (top bar → *New project*,
   name it *Staffly*).
2. **APIs & Services → Library**: search *Google Calendar API* and click **Enable**.
3. **Google Auth Platform** (or *OAuth consent screen*): click *Get started*. App name *Staffly*, your
   email as support email; **Audience: External**; your email as contact; agree and create.
4. **Audience → Test users → Add users**: add the Google account whose calendar the team uses. Only
   test users can connect while the app is in *Testing*.
5. **Clients → Create client**: type **Web application**, name *Staffly local*. Under **Authorized
   redirect URIs** add exactly `http://localhost:8000/v1/integrations/google/callback`. Create.
6. Copy the **Client ID** and **Client secret** into `api/.env`, then restart the API:

```
GOOGLE_CLIENT_ID=1234567890-abc.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=GOCSPX-...
```

7. In the dashboard, **Settings → Google Calendar → Connect Google Calendar**. Google says *Google
   hasn't verified this app*: click **Continue** (it's your own app), allow access to the calendar,
   and you're back in Settings with *Connected* and how many upcoming visits were copied.

> **Testing mode signs you out every 7 days.** Google only keeps a *Testing* app's access for a week.
> When it ends, Settings shows *Google signed Staffly out of the calendar* with a **Connect again**
> button; visits keep working meanwhile. For real customers the app is *published*, which needs
> Google's (free) verification of the calendar permission; that comes with going live.

Staffly asks only to see and change events (`calendar.events`) plus the account's email. Tokens are
stored encrypted (`TOKEN_ENCRYPTION_KEY`, or one derived from `JWT_SECRET`). Change visits on the
Visits page, not in Google: Staffly is the source of truth, and an event deleted in Google is made
again at the visit's next change.

### Approvals: questions only the team can answer

Some questions only a person at the business can answer. When a customer asks one, the AI doesn't
guess and doesn't keep them waiting: it replies at once that it will check with the team, keeps the
chat going, and puts the question on the **Approvals** page. These go there:

- a discount, a better price or an offer;
- a price or payment term (plan, loan, charges) that isn't in your documents;
- a promise that isn't in your documents (possession date, approvals, refunds);
- a complaint;
- anything else your documents don't answer ("Are pets allowed?").

There's nothing to switch on: it always works this way. Each chat has at most one open question; if
the customer asks again, the same card shows the newer messages. For each question the team can:

- **Send answer:** type it in the box and press Enter. It reaches the customer as a message from the
  team. The AI keeps the chat and builds on what you said: after "10% off for the first 10 buyers" it
  won't say it will check again, and only a new request ("can I get 12%?") comes back here.
- **Take over:** the chat opens (inbox, or test chat) for you to reply yourself. The AI pauses until
  you click *Hand back to AI*.
- **No answer needed:** the question closes; nothing is sent.

Replying to the customer from the chat itself also answers its open question. Whatever the team
writes in a chat, the AI treats as decided and stands by it. Each question is kept with the team's
answer: what the AI will learn from later (see `docs/ROADMAP.md`, CP11).

### Knowledge base search

Documents are split into passages, and each passage is turned into numbers (an *embedding*) that
capture its meaning. A customer's question is matched to passages two ways: by meaning, which finds
"Possession kab milega?" in an English brochure, and by words, which finds exact names like "Tower B"
or a RERA number. The AI reads the best four and cites the ones it used.

```
EMBEDDING_MODEL=gemini-embedding-001
```

The embedding model uses the LLM's provider and key unless you set `EMBEDDING_PROVIDER`,
`EMBEDDING_API_KEY` or `EMBEDDING_BASE_URL` (`google_genai` or `openai`; Claude has no embedding
model). With no `EMBEDDING_MODEL`, the knowledge base still works, but finds passages by words only.

**Changing the embedding model means uploading the documents again:** passages embedded by different
models can't be compared, so until then old passages are found by words only. Each model is asked for
768 numbers per passage, the size the database stores.

**In production** there are no `.env` files. Set the same variables in your hosting platform or a
secrets manager (for example AWS Secrets Manager or GCP Secret Manager). Real environment variables
always take priority over the file. With `ENV=production`, the API refuses to start if
`JWT_SECRET`, `WHATSAPP_VERIFY_TOKEN` or `WHATSAPP_APP_SECRET` is missing or still `change-me`.

---

## Database tables

Tables are created and changed only through **Alembic migrations** (`api/migrations/versions/`).
All commands run from `api/`:

| Task | Command |
|---|---|
| Bring the database up to date (run after every `git pull`) | `uv run alembic upgrade head` |
| Load the demo business and sample leads (safe to repeat; samples are skipped once it has leads) | `uv run python -m scripts.seed` |
| See which migration the database is on | `uv run alembic current` |
| After changing `app/db/models.py`: create a migration | `uv run alembic revision --autogenerate -m "what changed"` |
| Check models and migrations match | `uv run alembic check` |
| Undo the last migration | `uv run alembic downgrade -1` |

Always open and read a generated migration before running it. Autogenerate can miss things,
such as Postgres extensions or renamed columns (which it sees as drop + add, deleting the data).

**Tests use their own databases** (`staffly_test` and `staffly_migrations_test`), created fresh on
every `pytest` run, so they never touch your development data. Postgres must be running.

---

## Troubleshooting

| Problem | Fix |
|---|---|
| `uv` / `docker` / `npm` *is not recognized* | Close and reopen VS Code so the terminal picks up newly installed tools. |
| `Docker Desktop is unable to start` | Run `wsl --update`, then quit and reopen Docker Desktop. |
| `error during connect` / `cannot find the file specified` when running `docker` | Docker Desktop isn't running. Open it and wait for *Engine running*. |
| `port is already allocated` / `address already in use` | Something else uses that port. Stop the other program, or for 5432 check whether a local Postgres is installed and running. |
| API error `connection refused` on port 5432 | The database isn't running: `docker compose up -d db redis`. |
| `ModuleNotFoundError` in the backend | Run `uv sync` in `api/`, and run commands from inside `api/`. |
| Frontend `Module not found` | Run `npm install` in `web/`. |
| Celery worker hangs or errors on Windows | Add `--pool=solo`. |
| The AI doesn't reply and the chat shows *Needs a person* | Open its trace. *No AI model is set up*: check `LLM_PROVIDER`, `LLM_MODEL` and `LLM_API_KEY` in `api/.env`, then restart the API. `503` / `429`: the model was busy (see below). |
| Trace says `404 NOT_FOUND` / *no longer available* | That model was retired for your key: pick another from the model list (see *Set up the AI*). |
| Trace says `503 UNAVAILABLE` or `429 RESOURCE_EXHAUSTED` | The model is busy (common on free tiers) or the free limit is used up. Set `LLM_FALLBACK_MODEL` (e.g. `gemini-3.1-flash-lite`) so a second model answers, wait, or use another model. |
| Upload says *No text was found in the file* | It is probably a scanned PDF (pictures of pages). Only PDFs with selectable text work for now: export the brochure again as a text PDF, or type the key details in *Or type it in*. |
| A document shows *Failed: The embedding model failed* | The embedding model was busy or the key is wrong. Remove the document and upload it again. |
| The AI doesn't suggest a project you have | On the Projects page, check it isn't *Needs review* (click *Details are right*) or switched off. Then open the reply's trace: the *projects* step says which projects suit the buyer and why others were left out (another city, over budget, no such configuration). |
| The AI offers no visit times, or says a colleague will confirm the time | Check Settings → Visit hours: the time asked for may be outside them, or every slot is booked. Open the trace: the *visits* step shows how many free slots there were. |
| *Connect Google Calendar* says *Not set up on the server yet* | Add `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` to `api/.env` (see *Connect Google Calendar*) and restart the API. |
| Google shows *Error 400: redirect_uri_mismatch* | The client's *Authorized redirect URI* must be exactly `GOOGLE_REDIRECT_URI` (default `http://localhost:8000/v1/integrations/google/callback`): no trailing slash, `localhost` not `127.0.0.1`. |
| Google shows *Access blocked: Staffly has not completed the Google verification process* | The account isn't a test user: add it under *Audience → Test users*. |
| Settings shows *Google signed Staffly out of the calendar* | Expected weekly while the Google app is in *Testing*: click **Connect again**. |
| Visits show at the wrong time in Google Calendar (e.g. 9:30 am instead of 3 pm) | Google Calendar is showing another time zone: Google Calendar → ⚙️ Settings → General → Time zone → *(GMT+05:30) India Standard Time*. Staffly saves the right time. |
| A visit isn't in Google Calendar | Settings → Google Calendar shows the last problem. Once fixed, the visit is copied at its next change (or connect again: upcoming visits are copied on connecting). |
| *Reschedule* lists no times | No free slots in the next `daysAhead` days: widen the visit hours or allow more visits at the same time. |
| The AI quotes an old price | The Projects page is what the AI goes by: correct the price there. If an old brochure is still in the knowledge base, remove it too. |
| The AI says a team member will confirm, but it's in a document | On the Knowledge base page, *Try a question* with the customer's words. If the passage isn't found, add the answer as typed text in plain words (e.g. an FAQ). |
| Upload fails with *Body exceeded 1 MB limit* | Restart the dashboard (`npm run dev`): the 10 MB upload limit is in `web/next.config.ts`, read at start. |
| API error `column ... does not exist` or `relation ... does not exist` | The database is behind the code: `uv run alembic upgrade head` in `api/`. |
| `npm test` fails every file with *Vitest failed to find the current suite* | Run it from PowerShell or the VS Code terminal, not Git Bash: Git Bash's lower-case `d:` path loads Vitest twice. |
| Changes to `api/.env` or `web/.env.local` have no effect | Restart that app (Ctrl + C, then start it again). Check you edited the real file, not the `.env.example`. |

---
| *Verify and save* fails in Meta's webhook settings | The tunnel must be running and the API up. The verify token in Meta must equal `WHATSAPP_VERIFY_TOKEN` exactly; restart the API after changing `.env`. |
| A WhatsApp message doesn't reach the inbox | *Settings → WhatsApp* must show the Phone number ID of the number you messaged; the webhook must be subscribed to **messages**; the tunnel address changes each time cloudflared starts (update it in Meta). |
| The chat appears but the AI doesn't answer on WhatsApp | Start the worker (section 2, step 4). |
| A reply says *Not sent: ... (131030)* | With Meta's test number you can only message numbers added under *To* in *API Setup*. |
| A reply says *Not sent: ... (190)* or *Session has expired* | The temporary access token expired after 24 hours: paste a new one (or a system user token) into `WHATSAPP_ACCESS_TOKEN` and restart the API and the worker. |
| A team reply says *Not sent: WhatsApp only allows replies within 24 hours…* | Expected: the customer last wrote more than a day ago. It can go out once they write again. |

## Where to go next

- [ARCHITECTURE.md](ARCHITECTURE.md): how the system works and why it is built this way
- [../README.md](../README.md): project overview
