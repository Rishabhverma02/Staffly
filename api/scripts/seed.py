"""Create the demo business, its owner and sample leads for local development. Safe to run more than once.

Run from api/ after migrations:  uv run python -m scripts.seed
Use the printed tenant ID as the X-Tenant-ID header (Swagger, the frontend's .env.local).
"""

import asyncio
from datetime import UTC, datetime, timedelta
from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.models import Conversation, Lead, Message, Tenant, User
from app.db.session import SessionLocal, engine
from scripts.demo_data import CONVERSATIONS, FEATURED_LEADS, background_leads

# Fixed ID so the frontend and docs can point at the demo business without looking it up.
DEMO_TENANT_ID = UUID("00000000-0000-4000-8000-000000000001")
DEMO_OWNER_EMAIL = "owner@sharmarealty.example"


async def seed_demo(session: AsyncSession, *, with_activity: bool = True) -> Tenant:
    tenant = await session.get(Tenant, DEMO_TENANT_ID)
    if tenant is None:
        tenant = Tenant(
            id=DEMO_TENANT_ID,
            name="Sharma Realty",
            slug="sharma-realty",
            template_id="real-estate",
        )
        session.add(tenant)
        await session.flush()

    owner = await session.scalar(select(User).where(User.email == DEMO_OWNER_EMAIL))
    if owner is None:
        session.add(User(tenant_id=tenant.id, email=DEMO_OWNER_EMAIL, name="Anil Sharma", role="owner"))

    if with_activity:
        await _seed_activity(session, tenant)
    await session.commit()
    return tenant


async def _seed_activity(session: AsyncSession, tenant: Tenant) -> None:
    """Sample leads and conversations, added only while the business has no leads at all.

    So it never mixes into real data, and running the seed again changes nothing.
    """
    if await session.scalar(select(func.count(Lead.id)).where(Lead.tenant_id == tenant.id)):
        return
    now = datetime.now(UTC)

    def ago(minutes: int) -> datetime:
        return now - timedelta(minutes=minutes)

    rows = [
        {
            "name": name,
            "phone": phone,
            "source": source,
            "stage": stage,
            "score": score,
            "first_reply_seconds": reply,
            "minutes_ago": minutes,
            "qualification": qualification,
        }
        for name, phone, source, stage, score, reply, minutes, qualification in FEATURED_LEADS
    ] + background_leads()

    for row in rows:
        minutes = row.pop("minutes_ago")
        conversation = CONVERSATIONS.get(row["phone"])
        # A lead is created when its first message arrives; others a little before their last activity.
        created = ago(conversation[3][0][0] if conversation else minutes + 30)
        lead = Lead(tenant_id=tenant.id, created_at=created, updated_at=ago(minutes), **row)
        session.add(lead)
        await session.flush()
        if conversation is None:
            continue
        channel, language, status, messages = conversation
        convo = Conversation(
            tenant_id=tenant.id,
            lead_id=lead.id,
            channel=channel,
            language=language,
            status=status,
            created_at=created,
            updated_at=ago(messages[-1][0]),
        )
        session.add(convo)
        await session.flush()
        for i, (minutes_ago, role, agent, text, citations) in enumerate(messages):
            session.add(
                Message(
                    tenant_id=tenant.id,
                    conversation_id=convo.id,
                    role=role,
                    agent=agent,
                    text=text,
                    citations=citations,
                    # Keep the written order even when two messages share a minute.
                    created_at=ago(minutes_ago) + timedelta(milliseconds=i),
                )
            )
    await session.flush()


async def main() -> None:
    async with SessionLocal() as session:
        tenant = await seed_demo(session)
    await engine.dispose()
    print(f"Demo business ready: {tenant.name}")
    print(f"X-Tenant-ID: {tenant.id}")


if __name__ == "__main__":
    asyncio.run(main())
