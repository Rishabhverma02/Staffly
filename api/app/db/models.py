"""Database tables.

Every business-owned table has a tenant_id column, and every query must filter on it
(see app/core/tenancy.py). Phase 3 adds Postgres row-level security as a second guard.

Schema changes go through Alembic migrations (api/migrations), never Base.metadata.create_all.
"""

from datetime import datetime
from uuid import UUID, uuid4

from pgvector.sqlalchemy import Vector
from sqlalchemy import (
    BigInteger,
    DateTime,
    Float,
    ForeignKey,
    Index,
    Integer,
    MetaData,
    String,
    Text,
    UniqueConstraint,
    false,
    func,
    true,
)
from sqlalchemy import text as sql
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column

# Numbers per embedding. Every embedding model is asked for this many (gemini-embedding-001 and OpenAI's
# text-embedding-3 models support it). Changing it needs a migration and re-uploading the documents.
EMBEDDING_DIM = 768

# Fixed constraint names, so migrations are stable and readable.
NAMING_CONVENTION = {
    "ix": "ix_%(column_0_label)s",
    "uq": "uq_%(table_name)s_%(column_0_N_name)s",
    "ck": "ck_%(table_name)s_%(constraint_name)s",
    "fk": "fk_%(table_name)s_%(column_0_name)s_%(referred_table_name)s",
    "pk": "pk_%(table_name)s",
}


class Base(DeclarativeBase):
    metadata = MetaData(naming_convention=NAMING_CONVENTION)


class TimestampMixin:
    # Always stored in UTC with the time zone; shown in IST by the frontend.
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )


class Tenant(TimestampMixin, Base):
    """A business using Staffly. Everything else belongs to exactly one tenant."""

    __tablename__ = "tenants"
    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    name: Mapped[str] = mapped_column(String(200))
    slug: Mapped[str] = mapped_column(String(80), unique=True)  # URL-friendly, e.g. "sharma-realty"
    template_id: Mapped[str] = mapped_column(String(50))  # industry template, e.g. "real-estate"
    whatsapp_phone_number_id: Mapped[str | None] = mapped_column(String(50), unique=True)
    monthly_ai_cap_inr: Mapped[int] = mapped_column(default=6000)
    is_active: Mapped[bool] = mapped_column(default=True)
    # How the AI assistant presents itself: name, gender, tone, emojis. Empty = defaults (schemas/tenant.py).
    persona: Mapped[dict] = mapped_column(JSONB, default=dict, server_default="{}")
    # When visits can be booked: days, hours, slot length. Empty = the industry template's defaults.
    visit_hours: Mapped[dict] = mapped_column(JSONB, default=dict, server_default="{}")


class User(TimestampMixin, Base):
    __tablename__ = "users"
    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    tenant_id: Mapped[UUID] = mapped_column(ForeignKey("tenants.id", ondelete="CASCADE"), index=True)
    email: Mapped[str] = mapped_column(String(255), unique=True)
    name: Mapped[str] = mapped_column(String(200))
    password_hash: Mapped[str | None] = mapped_column(String(255))  # set in Phase 3 (login)
    role: Mapped[str] = mapped_column(String(20), default="member")  # owner | member


class Lead(TimestampMixin, Base):
    __tablename__ = "leads"
    # One lead per phone number per business; NULL phones (email-only leads) are allowed to repeat.
    __table_args__ = (UniqueConstraint("tenant_id", "phone"),)

    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    tenant_id: Mapped[UUID] = mapped_column(ForeignKey("tenants.id", ondelete="CASCADE"), index=True)
    name: Mapped[str | None] = mapped_column(String(200))
    phone: Mapped[str | None] = mapped_column(String(30))
    email: Mapped[str | None] = mapped_column(String(255))
    source: Mapped[str] = mapped_column(String(50))
    stage: Mapped[str] = mapped_column(String(30), default="new")
    score: Mapped[str] = mapped_column(String(10), default="cold")
    qualification: Mapped[dict] = mapped_column(JSONB, default=dict)
    memory_summary: Mapped[str | None] = mapped_column(Text)  # long-term memory across conversations
    first_reply_seconds: Mapped[int | None]
    owner_user_id: Mapped[UUID | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"))
    # Created by the dashboard's test chat: kept out of the leads list, inbox and stats.
    is_test: Mapped[bool] = mapped_column(default=False, server_default=false())
    # The business's projects the customer showed interest in, e.g. ["Green Meadows 3 BHK"].
    interests: Mapped[list] = mapped_column(JSONB, default=list, server_default="[]")


class Conversation(TimestampMixin, Base):
    __tablename__ = "conversations"
    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    tenant_id: Mapped[UUID] = mapped_column(ForeignKey("tenants.id", ondelete="CASCADE"), index=True)
    lead_id: Mapped[UUID] = mapped_column(ForeignKey("leads.id", ondelete="CASCADE"), index=True)
    channel: Mapped[str] = mapped_column(String(20))  # whatsapp | email | web
    language: Mapped[str | None] = mapped_column(String(10))  # en | hi | hinglish
    status: Mapped[str] = mapped_column(String(20), default="ai_handling")


class Message(TimestampMixin, Base):
    __tablename__ = "messages"
    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    tenant_id: Mapped[UUID] = mapped_column(ForeignKey("tenants.id", ondelete="CASCADE"), index=True)
    conversation_id: Mapped[UUID] = mapped_column(
        ForeignKey("conversations.id", ondelete="CASCADE"), index=True
    )
    role: Mapped[str] = mapped_column(String(20))  # customer | agent | human | system
    agent: Mapped[str | None] = mapped_column(String(20))
    text: Mapped[str] = mapped_column(Text)
    external_id: Mapped[str | None] = mapped_column(String(100), unique=True)  # WhatsApp wamid, for dedupe
    citations: Mapped[list | None] = mapped_column(JSONB)
    trace_id: Mapped[str | None] = mapped_column(String(100))
    # Replies sent on WhatsApp: pending (in the outbox) | sent | delivered | read | failed. NULL: not sent
    # anywhere (the dashboard only, e.g. a test chat or before WhatsApp is connected).
    delivery_status: Mapped[str | None] = mapped_column(String(20))
    delivery_error: Mapped[str | None] = mapped_column(Text)  # why it wasn't delivered


class AgentRun(TimestampMixin, Base):
    """One run of the agent graph for one customer message: the trace shown on the Traces page."""

    __tablename__ = "agent_runs"
    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    tenant_id: Mapped[UUID] = mapped_column(ForeignKey("tenants.id", ondelete="CASCADE"), index=True)
    conversation_id: Mapped[UUID] = mapped_column(
        ForeignKey("conversations.id", ondelete="CASCADE"), index=True
    )
    inbound_message_id: Mapped[UUID | None] = mapped_column(ForeignKey("messages.id", ondelete="SET NULL"))
    reply_message_id: Mapped[UUID | None] = mapped_column(ForeignKey("messages.id", ondelete="SET NULL"))
    status: Mapped[str] = mapped_column(String(20))  # ok | blocked | skipped | error
    intent: Mapped[str | None] = mapped_column(String(30))
    agent: Mapped[str | None] = mapped_column(String(20))  # the agent that wrote the reply
    # [{"kind", "name", "detail", "durationMs", "status"}], in order. Text in here is PII-masked.
    steps: Mapped[list] = mapped_column(JSONB, default=list)
    total_ms: Mapped[int] = mapped_column(default=0)
    cost_inr: Mapped[float] = mapped_column(Float, default=0.0)  # LLM cost; 0 until real models (CP5)
    error: Mapped[str | None] = mapped_column(Text)


class Approval(TimestampMixin, Base):
    """A customer's question only the team can answer (a discount, a price, a promise, a complaint,
    something the documents don't say), and what the team did with it. The AI already told the customer
    the team will get back to them.

    The question and the team's answer are kept together: what the AI learns from later (CP11). Rows
    from the first version of CP8 were AI replies held before sending (decisions sent / edited / rewrite).
    """

    __tablename__ = "approvals"
    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    tenant_id: Mapped[UUID] = mapped_column(ForeignKey("tenants.id", ondelete="CASCADE"), index=True)
    lead_id: Mapped[UUID] = mapped_column(ForeignKey("leads.id", ondelete="CASCADE"))
    conversation_id: Mapped[UUID] = mapped_column(
        ForeignKey("conversations.id", ondelete="CASCADE"), index=True
    )
    run_id: Mapped[UUID | None] = mapped_column(ForeignKey("agent_runs.id", ondelete="SET NULL"))
    # What it's about: discount | payment | commitment | complaint | question
    kind: Mapped[str] = mapped_column(String(30))
    requested_by: Mapped[str] = mapped_column(String(20))  # the agent that replied
    summary: Mapped[str] = mapped_column(Text)  # one line for the queue, e.g. "Asked for a discount"
    reason: Mapped[str] = mapped_column(Text)
    question: Mapped[str | None] = mapped_column(Text)  # the customer's message
    draft: Mapped[str] = mapped_column(Text)  # what the AI replied (that the team will get back to them)
    proposed_action: Mapped[dict] = mapped_column(JSONB)  # unused now; held replies kept their visit here
    risk: Mapped[str] = mapped_column(String(10))  # low | medium | high
    status: Mapped[str] = mapped_column(
        String(20), default="pending"
    )  # pending | approved | rejected | superseded
    # What the team did: answered | taken_over | dismissed (earlier: sent | edited | rewrite | superseded)
    decision: Mapped[str | None] = mapped_column(String(20))
    final_text: Mapped[str | None] = mapped_column(Text)  # the team's answer, if any
    note: Mapped[str | None] = mapped_column(Text)  # earlier: the team's instruction for a rewrite
    sent_message_id: Mapped[UUID | None] = mapped_column(ForeignKey("messages.id", ondelete="SET NULL"))
    decided_by: Mapped[UUID | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"))
    decided_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class Project(TimestampMixin, Base):
    """Something the business sells (for real estate, a residential project), with what the AI needs to
    match it to a buyer: where it is, what it offers at which price, and why someone would buy it.

    Projects are found in uploaded documents by the AI (`needs_review` until the owner saves them) or
    added by hand. The AI only recommends active projects.
    """

    __tablename__ = "projects"
    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    tenant_id: Mapped[UUID] = mapped_column(ForeignKey("tenants.id", ondelete="CASCADE"), index=True)
    name: Mapped[str] = mapped_column(String(200))
    city: Mapped[str] = mapped_column(String(100))
    locality: Mapped[str | None] = mapped_column(String(200))  # area within the city, e.g. "Baner"
    status: Mapped[str] = mapped_column(String(30), default="under_construction")  # see schemas/projects.py
    possession: Mapped[str | None] = mapped_column(String(200))  # as the business says it, e.g. "Dec 2027"
    # [{"label": "3 BHK", "carpetSqft": 1100, "priceMinInr": 11800000, "priceMaxInr": 13000000}]
    configurations: Mapped[list] = mapped_column(JSONB, default=list, server_default="[]")
    # The cheapest and dearest configuration, kept in step with `configurations` (for sorting and filters).
    price_min_inr: Mapped[int | None] = mapped_column(BigInteger)
    price_max_inr: Mapped[int | None] = mapped_column(BigInteger)
    highlights: Mapped[list] = mapped_column(JSONB, default=list, server_default="[]")  # selling points
    investment_points: Mapped[list] = mapped_column(JSONB, default=list, server_default="[]")
    is_active: Mapped[bool] = mapped_column(default=True, server_default=true())  # e.g. off once sold out
    source: Mapped[str] = mapped_column(String(20), default="manual")  # manual | document
    needs_review: Mapped[bool] = mapped_column(default=False, server_default=false())
    source_document_id: Mapped[UUID | None] = mapped_column(ForeignKey("documents.id", ondelete="SET NULL"))


class Booking(TimestampMixin, Base):
    """A visit or appointment with a lead: booked by the AI in a chat, or by the team.

    Staffly's own calendar is the source of truth; a connected Google Calendar is kept in step through
    `external_event_id` (services/calendar_sync.py).
    """

    __tablename__ = "bookings"
    __table_args__ = (Index("ix_bookings_tenant_starts", "tenant_id", "starts_at"),)
    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    tenant_id: Mapped[UUID] = mapped_column(ForeignKey("tenants.id", ondelete="CASCADE"), index=True)
    lead_id: Mapped[UUID] = mapped_column(ForeignKey("leads.id", ondelete="CASCADE"), index=True)
    conversation_id: Mapped[UUID | None] = mapped_column(ForeignKey("conversations.id", ondelete="SET NULL"))
    project_id: Mapped[UUID | None] = mapped_column(ForeignKey("projects.id", ondelete="SET NULL"))
    starts_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    ends_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    status: Mapped[str] = mapped_column(
        String(20), default="confirmed"
    )  # confirmed | cancelled | done | no_show
    booked_by: Mapped[str] = mapped_column(String(10), default="ai")  # ai | team
    note: Mapped[str | None] = mapped_column(String(500))
    external_event_id: Mapped[str | None] = mapped_column(String(200))


class CalendarConnection(TimestampMixin, Base):
    """A business's connected Google Calendar: visits are copied to it, and its busy times block slots.

    Tokens are stored encrypted (core/secrets.py). One connection per business.
    """

    __tablename__ = "calendar_connections"
    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    tenant_id: Mapped[UUID] = mapped_column(ForeignKey("tenants.id", ondelete="CASCADE"), unique=True)
    provider: Mapped[str] = mapped_column(String(20), default="google")
    account_email: Mapped[str | None] = mapped_column(String(255))
    calendar_id: Mapped[str] = mapped_column(String(255), default="primary")
    refresh_token: Mapped[str] = mapped_column(Text)  # encrypted
    access_token: Mapped[str | None] = mapped_column(Text)  # encrypted
    token_expires_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    last_error: Mapped[str | None] = mapped_column(String(300))  # the latest sync problem, shown in Settings
    last_synced_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class Document(TimestampMixin, Base):
    """A file or pasted text in a business's knowledge base."""

    __tablename__ = "documents"
    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    tenant_id: Mapped[UUID] = mapped_column(ForeignKey("tenants.id", ondelete="CASCADE"), index=True)
    name: Mapped[str] = mapped_column(String(300))
    kind: Mapped[str] = mapped_column(String(20))  # pdf | docx | text
    status: Mapped[str] = mapped_column(String(20), default="processing")  # processing | indexed | failed
    size_bytes: Mapped[int] = mapped_column(Integer, default=0, server_default="0")
    chunk_count: Mapped[int] = mapped_column(Integer, default=0, server_default="0")
    error: Mapped[str | None] = mapped_column(String(500))  # why it failed, for the person who uploaded it
    # The model that embedded its passages; None = searchable by keywords only. Only passages embedded by
    # the current model are compared by meaning: vectors from different models don't compare.
    embedding_model: Mapped[str | None] = mapped_column(String(100))


class Chunk(Base):
    """One passage of a document: what the agents search, read and cite."""

    __tablename__ = "chunks"
    __table_args__ = (
        Index(
            "ix_chunks_embedding_hnsw",
            "embedding",
            postgresql_using="hnsw",
            postgresql_ops={"embedding": "vector_cosine_ops"},
        ),
        Index("ix_chunks_text_fts", sql("to_tsvector('simple', text)"), postgresql_using="gin"),
    )
    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    tenant_id: Mapped[UUID] = mapped_column(ForeignKey("tenants.id", ondelete="CASCADE"), index=True)
    document_id: Mapped[UUID] = mapped_column(ForeignKey("documents.id", ondelete="CASCADE"), index=True)
    position: Mapped[int] = mapped_column(Integer, default=0, server_default="0")  # order in the document
    text: Mapped[str] = mapped_column(Text)
    embedding: Mapped[list[float] | None] = mapped_column(Vector(EMBEDDING_DIM))
