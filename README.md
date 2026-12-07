# Staffly

An AI employee for small businesses that live on new leads. Staffly replies to every lead on
WhatsApp, email and web chat in seconds, in English, Hindi or Hinglish. It qualifies leads, answers
from the business's own documents and books visits. Risky actions go to a person for approval first.

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for how it works.

## Project layout

```
web/      Next.js dashboard (overview, inbox, leads, test chat and agent traces on the real API; other pages on sample data)
api/      FastAPI + LangGraph backend (leads, conversations and stats live; agents still placeholders)
docs/     Architecture
docker-compose.yml   Postgres (pgvector), Redis, API, worker
```

## Run the dashboard

Requires Node.js 20+.

```bash
cd web
cp .env.example .env.local
npm install
npm run dev        # http://localhost:3000
```

## Run the backend

Requires Python 3.12 via [uv](https://docs.astral.sh/uv/), and Docker for Postgres and Redis.

```bash
docker compose up -d db redis
cd api
cp .env.example .env
uv sync
uv run uvicorn app.main:app --reload   # http://localhost:8000/docs
uv run pytest

# background worker (on Windows add --pool=solo)
uv run celery -A app.workers.celery_app worker --loglevel=info
```

## Stack

Next.js · Tailwind · FastAPI · LangGraph · PostgreSQL + pgvector · Redis + Celery · Langfuse · Docker

## Roadmap

- Voice agents for phone calls
- Marketplace of industry templates
- Agents that negotiate with other agents (A2A)
- Fine-tuned small models for Hinglish to cut cost
- Prompts that improve from eval feedback
