from sqlalchemy import func, select

from app.db.models import Conversation, Lead, Message, Tenant, User
from scripts.demo_data import CONVERSATIONS, FEATURED_LEADS, background_leads
from scripts.seed import DEMO_OWNER_EMAIL, DEMO_TENANT_ID, seed_demo


async def count(session, model):
    return await session.scalar(select(func.count()).select_from(model))


async def test_seed_creates_the_demo_business_and_owner(db_session):
    tenant = await seed_demo(db_session)
    assert tenant.id == DEMO_TENANT_ID
    assert tenant.slug == "sharma-realty"
    owner = await db_session.scalar(select(User).where(User.email == DEMO_OWNER_EMAIL))
    assert owner.role == "owner"
    assert owner.tenant_id == DEMO_TENANT_ID


async def test_seed_twice_does_not_duplicate(db_session):
    await seed_demo(db_session)
    await seed_demo(db_session)
    assert await db_session.scalar(select(func.count()).select_from(Tenant)) == 1
    assert await db_session.scalar(select(func.count()).select_from(User)) == 1


async def test_seeded_business_works_with_the_api(client, db_session):
    await seed_demo(db_session)
    r = await client.get("/v1/tenant", headers={"X-Tenant-ID": str(DEMO_TENANT_ID)})
    assert r.status_code == 200
    assert r.json()["name"] == "Sharma Realty"


async def test_seed_adds_sample_leads_and_conversations(db_session):
    await seed_demo(db_session)
    assert await count(db_session, Lead) == len(FEATURED_LEADS) + len(background_leads())
    assert await count(db_session, Conversation) == len(CONVERSATIONS)
    assert await count(db_session, Message) == sum(len(c[3]) for c in CONVERSATIONS.values())


async def test_seed_twice_does_not_duplicate_sample_data(db_session):
    await seed_demo(db_session)
    leads, messages = await count(db_session, Lead), await count(db_session, Message)
    await seed_demo(db_session)
    assert (await count(db_session, Lead), await count(db_session, Message)) == (leads, messages)


async def test_sample_data_is_skipped_when_the_business_has_real_leads(db_session):
    await seed_demo(db_session, with_activity=False)
    db_session.add(Lead(tenant_id=DEMO_TENANT_ID, phone="+919800000000", source="real"))
    await db_session.flush()
    await seed_demo(db_session)
    assert await count(db_session, Lead) == 1


def test_background_leads_are_deterministic_and_unique():
    first, again = background_leads(), background_leads()
    assert first == again
    phones = [lead["phone"] for lead in first] + [lead[1] for lead in FEATURED_LEADS]
    assert len(phones) == len(set(phones))


async def test_seeded_inbox_and_overview_have_data(client, db_session):
    await seed_demo(db_session)
    headers = {"X-Tenant-ID": str(DEMO_TENANT_ID)}

    inbox = (await client.get("/v1/conversations", headers=headers)).json()
    assert inbox["items"][0]["lead"]["name"] == "Rohan Mehta"  # most recent activity first
    priya = next(c for c in inbox["items"] if c["lead"]["name"] == "Priya Nair")
    assert priya["status"] == "needs_human"
    detail = (await client.get(f"/v1/conversations/{priya['id']}", headers=headers)).json()
    assert [m["role"] for m in detail["messages"]] == ["customer", "agent", "customer", "system"]

    stats = (await client.get("/v1/stats/overview", headers=headers)).json()
    assert stats["needsHuman"] == 1
    assert stats["leadsLast30Days"] > 50
    assert stats["medianFirstReplySeconds"] is not None
