"""Create the pgvector extension and all tables. Safe to run more than once.

Temporary until Alembic migrations are added in Phase 1.
Run from api/:  uv run python -m scripts.init_db
"""

import asyncio

from sqlalchemy import text

from app.db.models import Base
from app.db.session import engine


async def main() -> None:
    async with engine.begin() as conn:
        await conn.execute(text("CREATE EXTENSION IF NOT EXISTS vector"))
        await conn.run_sync(Base.metadata.create_all)
    await engine.dispose()
    print("Database ready: tables:", ", ".join(sorted(Base.metadata.tables)))


if __name__ == "__main__":
    asyncio.run(main())
