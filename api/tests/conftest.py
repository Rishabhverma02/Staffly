"""Shared test setup.

Database tests use a separate database (staffly_test by default, or TEST_DATABASE_URL), built once per
test run with the real Alembic migrations. Each test runs inside a transaction that is rolled back,
so tests never see each other's data and never touch the development database.
"""

import os
from collections.abc import AsyncIterator
from uuid import uuid4

# Tests never call a real LLM, even when api/.env has a key: environment variables beat the file.
# Tests that need a model pass a fake one (tests/fakes.py).
os.environ["LLM_PROVIDER"] = "none"
os.environ["EMBEDDING_PROVIDER"] = "none"
# Tests never use the real WhatsApp keys from api/.env (tests that need one set it themselves)
os.environ["WHATSAPP_APP_SECRET"] = ""
os.environ["WHATSAPP_ACCESS_TOKEN"] = ""

import pytest
from alembic import command
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine
from sqlalchemy.pool import NullPool

from app.core.tenancy import TENANT_HEADER
from app.db.models import Tenant
from app.db.session import get_session
from app.main import app
from tests.db_utils import alembic_config, database_url, recreate_database

TEST_DATABASE_URL = os.environ.get("TEST_DATABASE_URL") or database_url("staffly_test")


@pytest.fixture(autouse=True)
def stand_in_llm(monkeypatch):
    """Agents need a model to reply. Tests get a keyword-routing fake unless they bring their own."""
    from app.agents import runner
    from tests.fakes import rules_models

    monkeypatch.setattr(runner, "get_models", rules_models)


@pytest.fixture(autouse=True)
def no_embedder(monkeypatch):
    """The knowledge base searches by keywords unless a test brings an embedder (tests/fakes.py)."""
    from app.services import knowledge

    monkeypatch.setattr(knowledge, "get_embedder", lambda: None)


@pytest.fixture(autouse=True)
def queued(monkeypatch) -> dict[str, list[str]]:
    """Nothing reaches Celery in tests: WhatsApp sends and agent runs that would be queued land here."""
    from app.api.routes import webhooks
    from app.channels import outbox

    jobs: dict[str, list[str]] = {"send": [], "agents": []}
    monkeypatch.setattr(outbox, "enqueue", lambda _tenant, message: jobs["send"].append(message))
    monkeypatch.setattr(webhooks, "queue_for_agents", lambda _tenant, message: jobs["agents"].append(message))
    return jobs


@pytest.fixture(scope="session")
def migrated_database() -> str:
    """A fresh test database at the latest migration. Built once per test run."""
    recreate_database(TEST_DATABASE_URL)
    command.upgrade(alembic_config(TEST_DATABASE_URL), "head")
    return TEST_DATABASE_URL


@pytest.fixture
async def db_session(migrated_database: str) -> AsyncIterator[AsyncSession]:
    """A session whose changes are all rolled back after the test, even ones the code commits."""
    engine = create_async_engine(migrated_database, poolclass=NullPool)
    conn = await engine.connect()
    outer = await conn.begin()
    session = AsyncSession(bind=conn, join_transaction_mode="create_savepoint", expire_on_commit=False)
    try:
        yield session
    finally:
        await session.close()
        await outer.rollback()
        await conn.close()
        await engine.dispose()


@pytest.fixture
async def client(db_session: AsyncSession) -> AsyncIterator[AsyncClient]:
    """HTTP client for the API, using the test session."""

    async def _session() -> AsyncIterator[AsyncSession]:
        yield db_session

    app.dependency_overrides[get_session] = _session
    try:
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as c:
            yield c
    finally:
        app.dependency_overrides.pop(get_session, None)


@pytest.fixture
async def tenant(make_tenant) -> Tenant:
    """The business the test acts as."""
    return await make_tenant(name="Home Business")


@pytest.fixture
def headers(tenant: Tenant) -> dict[str, str]:
    """Request headers that act as `tenant`."""
    return {TENANT_HEADER: str(tenant.id)}


@pytest.fixture
async def other_tenant(make_tenant) -> Tenant:
    """A second business whose data must stay invisible to `tenant`."""
    return await make_tenant(name="Other Business")


@pytest.fixture
def make_tenant(db_session: AsyncSession):
    """Create a business: `tenant = await make_tenant(name="Acme")`."""

    async def _make(**overrides) -> Tenant:
        suffix = uuid4().hex[:8]
        values = {"name": f"Test Business {suffix}", "slug": f"test-{suffix}", "template_id": "real-estate"}
        tenant = Tenant(**(values | overrides))
        db_session.add(tenant)
        await db_session.flush()
        return tenant

    return _make
