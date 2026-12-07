FROM python:3.12-slim

COPY --from=ghcr.io/astral-sh/uv:latest /uv /usr/local/bin/uv
WORKDIR /app

# Install exactly the versions in uv.lock; fail if the lock is out of date.
COPY pyproject.toml uv.lock ./
RUN uv sync --frozen --no-dev --no-install-project

COPY app ./app
# Migrations and scripts, so a deployment can run: alembic upgrade head
COPY alembic.ini ./
COPY migrations ./migrations
COPY scripts ./scripts
ENV PATH="/app/.venv/bin:$PATH"

# Don't run as root.
RUN useradd --create-home staffly && chown -R staffly /app
USER staffly

EXPOSE 8000
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
