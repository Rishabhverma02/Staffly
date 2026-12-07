"""Helpers for creating throwaway test databases and running migrations against them."""

import asyncio
from pathlib import Path

import asyncpg
import pytest
from alembic.config import Config
from sqlalchemy.engine import make_url

from app.core.config import get_settings

API_DIR = Path(__file__).resolve().parents[1]


def database_url(name: str) -> str:
    """The dev DATABASE_URL pointed at another database on the same server."""
    return make_url(get_settings().database_url).set(database=name).render_as_string(hide_password=False)


async def _recreate_database(url: str) -> None:
    target = make_url(url)
    conn = await asyncpg.connect(
        host=target.host,
        port=target.port or 5432,
        user=target.username,
        password=target.password,
        database="postgres",
    )
    try:
        await conn.execute(f'DROP DATABASE IF EXISTS "{target.database}" WITH (FORCE)')
        await conn.execute(f'CREATE DATABASE "{target.database}"')
    finally:
        await conn.close()


def recreate_database(url: str) -> None:
    """Drop and create an empty database. Stops the test run with a clear message if Postgres is down."""
    try:
        asyncio.run(_recreate_database(url))
    except (OSError, asyncpg.PostgresError) as exc:
        pytest.exit(
            f"Can't reach Postgres for the test database ({exc}). "
            "Start it with: docker compose up -d db redis",
            returncode=1,
        )


def alembic_config(url: str) -> Config:
    cfg = Config(str(API_DIR / "alembic.ini"))
    cfg.set_main_option("sqlalchemy.url", url)
    cfg.attributes["configure_logger"] = False
    return cfg
