"""Dashboard numbers, computed from leads and conversations of one business.

We store each lead's current stage, not its history, so "reached stage X" means "is at X or further
along the pipeline now". Lost leads count as new leads only: we don't know how far they got. A stage
history table can make this exact later without changing the API.
"""

from datetime import UTC, date, datetime, timedelta
from zoneinfo import ZoneInfo

from sqlalchemy import Date, cast, func

from app.core.tenancy import TenantScope
from app.db.models import Conversation, Lead
from app.schemas.stats import DailyCount, FunnelStep, OverviewStats

# All tenants are Indian businesses for now. Becomes a per-tenant setting when that changes.
BUSINESS_TZ = "Asia/Kolkata"

PIPELINE = ["new", "qualified", "visit_booked", "negotiation", "won"]  # "lost" is off the pipeline
CHART_DAYS = 14
PERIOD_DAYS = 30


def _local_day(column):
    return cast(func.timezone(BUSINESS_TZ, column), Date)


def reached(stage: str) -> list[str]:
    """Stages that count as having reached `stage`: it and every later pipeline stage."""
    return PIPELINE[PIPELINE.index(stage) :]


async def overview_stats(scope: TenantScope, now: datetime | None = None) -> OverviewStats:
    now = now or datetime.now(UTC)
    today: date = now.astimezone(ZoneInfo(BUSINESS_TZ)).date()
    chart_start = today - timedelta(days=CHART_DAYS - 1)
    period_start = today - timedelta(days=PERIOD_DAYS - 1)
    session = scope.session
    day = _local_day(Lead.created_at)
    real = Lead.is_test.is_(False)  # test-chat leads don't count

    per_day = dict(
        (
            await session.execute(
                scope.select(Lead, day, func.count(Lead.id))
                .where(real, day >= chart_start, day <= today)
                .group_by(day)
            )
        ).all()
    )

    in_period = (real, day >= period_start, day <= today)
    by_stage = dict(
        (
            await session.execute(
                scope.select(Lead, Lead.stage, func.count(Lead.id)).where(*in_period).group_by(Lead.stage)
            )
        ).all()
    )
    median = await session.scalar(
        scope.select(Lead, func.percentile_cont(0.5).within_group(Lead.first_reply_seconds)).where(
            *in_period, Lead.first_reply_seconds.is_not(None)
        )
    )
    needs_human = await session.scalar(
        scope.select(Conversation, func.count(Conversation.id)).where(
            Conversation.status == "needs_human",
            Conversation.lead_id.in_(scope.select(Lead, Lead.id).where(real)),
        )
    )

    total = sum(by_stage.values())
    # Everyone starts as new, including lost leads; later stages count leads at that stage or further.
    funnel = [FunnelStep(stage="new", value=total)] + [
        FunnelStep(stage=stage, value=sum(by_stage.get(s, 0) for s in reached(stage)))
        for stage in PIPELINE[1:]
    ]
    qualified = funnel[PIPELINE.index("qualified")].value
    return OverviewStats(
        new_leads_today=per_day.get(today, 0),
        new_leads_yesterday=per_day.get(today - timedelta(days=1), 0),
        leads_last_30_days=total,
        median_first_reply_seconds=None if median is None else round(median),
        qualified_rate=round(qualified / total, 4) if total else None,
        visits_booked=funnel[PIPELINE.index("visit_booked")].value,
        needs_human=needs_human or 0,
        leads_per_day=[
            DailyCount(day=d, value=per_day.get(d, 0))
            for d in (chart_start + timedelta(days=i) for i in range(CHART_DAYS))
        ],
        funnel=funnel,
    )
