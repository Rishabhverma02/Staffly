"""When visits can happen. Pure functions: no database, no LLM, so the rules are easy to test.

A business sets its visit hours (days, opening and closing time, slot length, visits per slot). Free
slots are the slots in the next few days that are far enough ahead and not full. The AI is shown these
and may only book one of them; code checks that again before anything is saved.

Slots are named by their local start time, "2026-12-13 11:00": easy for a model to copy exactly.
"""

from collections import Counter
from collections.abc import Sequence
from dataclasses import dataclass
from datetime import date, datetime, time, timedelta
from zoneinfo import ZoneInfo

SLOT_FORMAT = "%Y-%m-%d %H:%M"
MAX_DAYS_SHOWN = 7  # the AI sees a week ahead at most: enough to choose from, short enough to read
DAY_NAMES = ("Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun")


@dataclass(frozen=True)
class VisitHours:
    days: tuple[int, ...] = (0, 1, 2, 3, 4, 5, 6)  # 0 = Monday
    start: time = time(10, 0)  # first slot starts
    end: time = time(19, 0)  # last slot ends by
    slot_minutes: int = 60
    per_slot: int = 1  # visits that can happen at the same time (one per sales person)
    notice_minutes: int = 120  # the earliest bookable slot is this far from now
    days_ahead: int = 14
    timezone: str = "Asia/Kolkata"

    @property
    def tz(self) -> ZoneInfo:
        return ZoneInfo(self.timezone)


def slot_starts(hours: VisitHours, day: date) -> list[datetime]:
    """Every slot on a day, booked or not; none on a closed day."""
    if day.weekday() not in hours.days:
        return []
    step = timedelta(minutes=hours.slot_minutes)
    current = datetime.combine(day, hours.start, tzinfo=hours.tz)
    closing = datetime.combine(day, hours.end, tzinfo=hours.tz)
    starts = []
    while current + step <= closing:
        starts.append(current)
        current += step
    return starts


def is_valid_slot(hours: VisitHours, when: datetime) -> bool:
    """Whether a time is the start of one of the business's slots (open day, within hours)."""
    local = when.astimezone(hours.tz)
    return local in slot_starts(hours, local.date())


def free_slots(
    hours: VisitHours,
    booked: list[datetime],
    now: datetime,
    busy: Sequence[tuple[datetime, datetime]] = (),
) -> list[datetime]:
    """Slots from `notice_minutes` after now until `days_ahead` days ahead that aren't full.

    `booked` holds the start of every confirmed visit; a slot is full once it has `per_slot` of them.
    `busy` holds busy times from the business's own calendar (a meeting, leave): a slot that overlaps
    one isn't free at all, however many visits it could take.
    """
    taken = Counter(b.astimezone(hours.tz) for b in booked)
    earliest = now + timedelta(minutes=hours.notice_minutes)
    today = now.astimezone(hours.tz).date()
    length = timedelta(minutes=hours.slot_minutes)

    def blocked(start: datetime) -> bool:
        return any(b_start < start + length and start < b_end for b_start, b_end in busy)

    return [
        start
        for offset in range(hours.days_ahead + 1)
        for start in slot_starts(hours, today + timedelta(days=offset))
        if start >= earliest and taken[start] < hours.per_slot and not blocked(start)
    ]


def slot_key(when: datetime, hours: VisitHours) -> str:
    return when.astimezone(hours.tz).strftime(SLOT_FORMAT)


def parse_slot_key(text: str | None, hours: VisitHours) -> datetime | None:
    """ "2026-12-13 11:00" (as the AI or the dashboard writes it) → that time in the business's zone."""
    if not text:
        return None
    try:
        return datetime.strptime(text.strip(), SLOT_FORMAT).replace(tzinfo=hours.tz)
    except ValueError:
        return None


def clock(t: time | datetime) -> str:
    """12-hour time, the way customers say it: "2 pm", "11:30 am", "12 pm"."""
    h = t.hour % 12 or 12
    return f"{h}{f':{t.minute:02d}' if t.minute else ''} {'am' if t.hour < 12 else 'pm'}"


def day_label(day: date, today: date) -> str:
    """ "Sat 13 Dec", with "today" or "tomorrow" added when it is."""
    label = f"{DAY_NAMES[day.weekday()]} {day.day} {day.strftime('%b')}"
    if day == today:
        return f"{label} (today)"
    if day == today + timedelta(days=1):
        return f"{label} (tomorrow)"
    return label


def when_label(when: datetime, hours: VisitHours, now: datetime) -> str:
    """ "Sat 13 Dec, 11:00 am": how a visit time is shown to the AI and the team."""
    local = when.astimezone(hours.tz)
    clock = local.strftime("%I:%M %p").lstrip("0").lower()
    return f"{day_label(local.date(), now.astimezone(hours.tz).date())}, {clock}"


def describe_free_slots(slots: list[datetime], hours: VisitHours, now: datetime) -> str:
    """One line per day for the AI: "- Sat 13 Dec (2026-12-13): 10 am, 11 am, 3 pm (taken: 12 pm, 1 pm)"."""
    today = now.astimezone(hours.tz).date()
    by_day: dict[date, list[str]] = {}
    for start in slots:
        local = start.astimezone(hours.tz)
        if (local.date() - today).days >= MAX_DAYS_SHOWN:
            break
        by_day.setdefault(local.date(), []).append(clock(local))
    free = set(slots)
    earliest = now + timedelta(minutes=hours.notice_minutes)

    def line(day: date, times: list[str]) -> str:
        # Taken times are named: seen live, "2 pm works" when 2 pm was simply missing from the list.
        taken = [clock(t) for t in slot_starts(hours, day) if t >= earliest and t not in free]
        return f"- {day_label(day, today)} ({day.isoformat()}): {', '.join(times)}" + (
            f" (taken: {', '.join(taken)})" if taken else ""
        )

    return "\n".join(line(day, times) for day, times in by_day.items())


def describe_hours(hours: VisitHours) -> str:
    """ "every day, 10 am–7 pm" / "Mon–Sat, 10 am–6 pm" / "Mon, Wed, Fri, 11 am–5 pm"."""
    days = sorted(set(hours.days))
    if days == list(range(7)):
        which = "every day"
    elif days == list(range(days[0], days[-1] + 1)) and len(days) > 2:
        which = f"{DAY_NAMES[days[0]]}–{DAY_NAMES[days[-1]]}"
    else:
        which = ", ".join(DAY_NAMES[d] for d in days)
    return f"{which}, {clock(hours.start)}–{clock(hours.end)}"
