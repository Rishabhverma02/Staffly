"""Migrations must build the schema from nothing, roll back cleanly, and match the models exactly."""

import asyncio

import pytest
from alembic import command
from alembic.autogenerate import compare_metadata
from alembic.runtime.migration import MigrationContext
from sqlalchemy import inspect, text
from sqlalchemy.ext.asyncio import create_async_engine
from sqlalchemy.pool import NullPool

from app.db.models import Base
from tests.db_utils import alembic_config, database_url, recreate_database

# A separate database, so rolling migrations back and forth never disturbs the other tests.
MIGRATIONS_DB_URL = database_url("staffly_migrations_test")

EXPECTED_TABLES = {
    "tenants", "users", "leads", "conversations", "messages", "agent_runs",
    "approvals", "documents", "chunks", "projects", "bookings",
    "calendar_connections",
}  # fmt: skip


async def _inspect(url: str) -> dict:
    engine = create_async_engine(url, poolclass=NullPool)
    async with engine.connect() as conn:

        def _read(sync_conn):
            return {
                "tables": set(inspect(sync_conn).get_table_names()) - {"alembic_version"},
                "vector": sync_conn.execute(
                    text("select count(*) from pg_extension where extname = 'vector'")
                ).scalar_one(),
                "diff": compare_metadata(
                    MigrationContext.configure(sync_conn, opts={"compare_type": True}), Base.metadata
                ),
            }

        result = await conn.run_sync(_read)
    await engine.dispose()
    return result


@pytest.fixture(scope="module")
def migrations_db() -> str:
    recreate_database(MIGRATIONS_DB_URL)
    return MIGRATIONS_DB_URL


def test_upgrade_creates_every_table(migrations_db):
    command.upgrade(alembic_config(migrations_db), "head")
    state = asyncio.run(_inspect(migrations_db))
    assert state["tables"] == EXPECTED_TABLES
    assert state["vector"] == 1


def test_migrations_match_models(migrations_db):
    """Fails if a model changed without a migration: run `uv run alembic revision --autogenerate`."""
    command.upgrade(alembic_config(migrations_db), "head")
    assert asyncio.run(_inspect(migrations_db))["diff"] == []


def test_downgrade_removes_everything_then_upgrade_again(migrations_db):
    cfg = alembic_config(migrations_db)
    command.upgrade(cfg, "head")
    command.downgrade(cfg, "base")
    state = asyncio.run(_inspect(migrations_db))
    assert state["tables"] == set()
    assert state["vector"] == 0

    command.upgrade(cfg, "head")
    assert asyncio.run(_inspect(migrations_db))["tables"] == EXPECTED_TABLES
