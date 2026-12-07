from datetime import date

from app.schemas.base import APIModel
from app.schemas.leads import LeadStage


class DailyCount(APIModel):
    day: date
    value: int


class FunnelStep(APIModel):
    stage: LeadStage
    value: int


class OverviewStats(APIModel):
    """Numbers for the dashboard's overview page. Days are calendar days in the business's time zone."""

    new_leads_today: int
    new_leads_yesterday: int
    # Over leads created in the last 30 days.
    leads_last_30_days: int
    median_first_reply_seconds: int | None
    qualified_rate: float | None  # 0..1, share of those leads that reached "qualified" or further
    visits_booked: int  # leads that reached a visit (or the template's booking) or further
    needs_human: int  # conversations waiting for a person right now
    leads_per_day: list[DailyCount]  # last 14 days, oldest first, days without leads included as 0
    funnel: list[FunnelStep]  # last 30 days: leads at each stage or further along
