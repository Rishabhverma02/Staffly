"""Create the demo business and its owner for local development. Safe to run more than once.

Run from api/ after migrations:  uv run python -m scripts.seed
Use the printed tenant ID as the X-Tenant-ID header (Swagger, the frontend's .env.local).
"""

import asyncio
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.models import Tenant, User
from app.db.session import SessionLocal, engine

# Fixed ID so the frontend and docs can point at the demo business without looking it up.
DEMO_TENANT_ID = UUID("00000000-0000-4000-8000-000000000001")
DEMO_OWNER_EMAIL = "owner@sharmarealty.example"


async def seed_demo(session: AsyncSession) -> Tenant:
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

    await session.commit()
    return tenant


async def main() -> None:
    async with SessionLocal() as session:
        tenant = await seed_demo(session)
    await engine.dispose()
    print(f"Demo business ready: {tenant.name}")
    print(f"X-Tenant-ID: {tenant.id}")


if __name__ == "__main__":
    asyncio.run(main())
