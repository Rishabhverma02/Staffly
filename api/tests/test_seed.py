from sqlalchemy import func, select

from app.db.models import Tenant, User
from scripts.seed import DEMO_OWNER_EMAIL, DEMO_TENANT_ID, seed_demo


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
