from datetime import UTC, date, datetime, timedelta

from app.core.tenancy import TenantScope
from app.db.models import Conversation, Lead
from app.services.stats import overview_stats, reached

# 2026-12-07 10:00 in India. The day boundary there is 18:30 UTC of the previous day.
NOW = datetime(2026, 12, 7, 4, 30, tzinfo=UTC)
_phones = iter(range(9000000000, 9999999999))


def add_lead(session, tenant, *, created, stage="new", first_reply=None):
    lead = Lead(
        tenant_id=tenant.id,
        phone=f"+91{next(_phones)}",
        source="test",
        stage=stage,
        first_reply_seconds=first_reply,
        created_at=created,
    )
    session.add(lead)
    return lead


def test_reached_counts_later_stages_but_not_lost():
    assert reached("visit_booked") == ["visit_booked", "negotiation", "won"]
    assert "lost" not in reached("new")


async def test_empty_business_gets_zeros_not_errors(db_session, tenant):
    stats = await overview_stats(TenantScope(db_session, tenant), now=NOW)
    assert stats.new_leads_today == 0
    assert stats.median_first_reply_seconds is None
    assert stats.qualified_rate is None
    assert len(stats.leads_per_day) == 14
    assert stats.leads_per_day[-1].day == date(2026, 12, 7)
    assert stats.leads_per_day[0].day == date(2026, 11, 24)
    assert all(d.value == 0 for d in stats.leads_per_day)
    assert [f.value for f in stats.funnel] == [0, 0, 0, 0, 0]


async def test_days_follow_india_time(db_session, tenant):
    # 19:00 UTC on Dec 6 is 00:30 on Dec 7 in India: it counts as today.
    add_lead(db_session, tenant, created=datetime(2026, 12, 6, 19, 0, tzinfo=UTC))
    # 18:00 UTC on Dec 6 is 23:30 on Dec 6 in India: yesterday.
    add_lead(db_session, tenant, created=datetime(2026, 12, 6, 18, 0, tzinfo=UTC))
    await db_session.flush()

    stats = await overview_stats(TenantScope(db_session, tenant), now=NOW)
    assert (stats.new_leads_today, stats.new_leads_yesterday) == (1, 1)
    assert [d.value for d in stats.leads_per_day[-2:]] == [1, 1]


async def test_funnel_rates_and_median(db_session, tenant):
    recent = NOW - timedelta(days=3)
    for stage, reply in [
        ("new", 10),
        ("new", None),
        ("qualified", 20),
        ("visit_booked", 30),
        ("won", 40),
        ("lost", 50),
    ]:
        add_lead(db_session, tenant, created=recent, stage=stage, first_reply=reply)
    add_lead(db_session, tenant, created=NOW - timedelta(days=40), stage="won", first_reply=999)  # too old
    await db_session.flush()

    stats = await overview_stats(TenantScope(db_session, tenant), now=NOW)
    assert stats.leads_last_30_days == 6
    assert [(f.stage, f.value) for f in stats.funnel] == [
        ("new", 6),
        ("qualified", 3),
        ("visit_booked", 2),
        ("negotiation", 1),
        ("won", 1),
    ]
    assert stats.qualified_rate == 0.5
    assert stats.visits_booked == 2
    assert stats.median_first_reply_seconds == 30  # of 10, 20, 30, 40, 50


async def test_needs_human_counts_waiting_conversations(db_session, tenant):
    lead = add_lead(db_session, tenant, created=NOW)
    await db_session.flush()
    for status in ["needs_human", "needs_human", "ai_handling", "human_handling"]:
        db_session.add(Conversation(tenant_id=tenant.id, lead_id=lead.id, channel="whatsapp", status=status))
    await db_session.flush()

    stats = await overview_stats(TenantScope(db_session, tenant), now=NOW)
    assert stats.needs_human == 2


async def test_overview_endpoint_counts_only_this_business(client, headers, db_session, tenant, other_tenant):
    add_lead(db_session, tenant, created=datetime.now(UTC))
    add_lead(db_session, other_tenant, created=datetime.now(UTC))
    add_lead(db_session, other_tenant, created=datetime.now(UTC))
    await db_session.flush()

    r = await client.get("/v1/stats/overview", headers=headers)
    assert r.status_code == 200
    body = r.json()
    assert body["newLeadsToday"] == 1
    assert body["leadsLast30Days"] == 1
    assert body["leadsPerDay"][-1]["value"] == 1
    assert body["funnel"][0] == {"stage": "new", "value": 1}


async def test_overview_needs_a_business(client):
    assert (await client.get("/v1/stats/overview")).status_code == 401
