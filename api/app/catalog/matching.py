"""Which of the business's projects suit a buyer. Rules, not the LLM, decide this, so they always hold:

- Purpose and place. Someone buying a home to live in wants it in their city: projects elsewhere are
  never suggested to them. An investor may consider another city, so those projects are offered as
  "other city" options (the agent asks before pitching them), unless they said no to other cities.
- Budget. Configurations within the budget fit. Up to `stretch_pct` above it are "stretch" options,
  offered only after asking; once the buyer says they can't stretch, they are dropped. Anything dearer
  is never suggested.
- Configuration. If the buyer wants a 3 BHK, only 3 BHK configurations count.

The LLM's part is understanding the buyer (BuyerNeeds, filled by the router) and the pitch.
"""

import re
from dataclasses import dataclass, field
from typing import Literal

from pydantic import BaseModel, Field

LAKH = 100_000
MAX_MATCHES = 3  # projects the agent is told about: enough to choose from, few enough to pitch well

Fit = Literal["fits", "stretch", "other_city"]


class BuyerNeeds(BaseModel):
    """What the buyer has told us so far, from the whole conversation. Unknown stays empty."""

    city: str | None = Field(
        default=None,
        description="The city they want to buy in. Infer it from a well-known area (Baner → Pune, "
        "Whitefield → Bengaluru). Not where they live now, unless they want to buy there.",
    )
    areas: list[str] = Field(default_factory=list, description="Areas or localities they prefer")
    budget_max_lakh: float | None = Field(
        default=None, description="Their top budget in lakh rupees (1 Cr = 100 lakh); for a range, the top"
    )
    configuration: str | None = Field(
        default=None, description='What they want, e.g. "2 BHK", "3 BHK", "Villa"'
    )
    purpose: Literal["living", "investment"] | None = Field(
        default=None, description="living: a home for themselves or family; investment: rent or resale"
    )
    open_to_stretch: bool | None = Field(
        default=None,
        description="true if they agreed to look a little above their budget; false if they said they "
        "can't or won't; empty if not discussed",
    )
    open_to_other_cities: bool | None = Field(
        default=None, description="false if they said no to other cities; true if they agreed; else empty"
    )

    @property
    def known(self) -> bool:
        return any([self.city, self.areas, self.budget_max_lakh, self.configuration, self.purpose])


@dataclass(frozen=True)
class Configuration:
    label: str  # "3 BHK"
    carpet_sqft: int | None = None
    price_min_inr: int | None = None
    price_max_inr: int | None = None


@dataclass(frozen=True)
class ProjectInfo:
    id: str
    name: str
    city: str
    locality: str | None = None
    status: str = "under_construction"
    possession: str | None = None
    configurations: tuple[Configuration, ...] = ()
    highlights: tuple[str, ...] = ()
    investment_points: tuple[str, ...] = ()


@dataclass(frozen=True)
class Match:
    project: ProjectInfo
    fit: Fit
    configurations: tuple[Configuration, ...]  # the ones that suit the buyer
    extra_lakh: float | None = None  # for "stretch": how far the cheapest suitable one is above budget
    preferred_area: bool = False  # in an area the buyer named


@dataclass
class MatchResult:
    matches: list[Match] = field(default_factory=list)
    projects: int = 0  # active projects considered
    left_out: dict[str, list[str]] = field(default_factory=dict)  # reason → project names


def _norm(text: str | None) -> str:
    return re.sub(r"[^a-z0-9]", "", (text or "").casefold())


def same_configuration(wanted: str, label: str) -> bool:
    """ "3BHK" matches "3 BHK"; "3 bhk flat" matches "3 BHK"; "2" alone doesn't match "2.5 BHK"."""
    want, have = _norm(wanted), _norm(label)
    if not want or not have:
        return False
    number = re.match(r"\d+(?:\.\d+)?", wanted.strip())
    if number:
        found = re.match(r"\d+(?:\.\d+)?", label.strip())
        return bool(found) and float(found.group()) == float(number.group())
    return want in have or have in want


def match_projects(
    needs: BuyerNeeds, projects: list[ProjectInfo], *, stretch_pct: int = 0, limit: int = MAX_MATCHES
) -> MatchResult:
    result = MatchResult(projects=len(projects))
    budget = needs.budget_max_lakh * LAKH if needs.budget_max_lakh else None
    ceiling = budget * (1 + stretch_pct / 100) if budget and needs.open_to_stretch is not False else budget
    areas = {_norm(a) for a in needs.areas if _norm(a)}
    found: list[Match] = []

    def leave_out(reason: str, project: ProjectInfo) -> None:
        result.left_out.setdefault(reason, []).append(project.name)

    for project in projects:
        other_city = bool(needs.city) and _norm(project.city) != _norm(needs.city)
        if other_city and (needs.purpose != "investment" or needs.open_to_other_cities is False):
            leave_out(f"not in {needs.city}", project)
            continue

        configs = project.configurations
        if needs.configuration:
            configs = tuple(c for c in configs if same_configuration(needs.configuration, c.label))
            if not configs:
                leave_out(f"no {needs.configuration}", project)
                continue

        if not configs:  # nothing listed yet: the price is unknown, so the budget can't rule it out
            found.append(Match(project, "other_city" if other_city else "fits", ()))
            continue
        within = [
            c for c in configs if budget is None or c.price_min_inr is None or c.price_min_inr <= budget
        ]
        stretch = [
            c
            for c in configs
            if budget and ceiling and c.price_min_inr is not None and budget < c.price_min_inr <= ceiling
        ]
        if not within and not stretch:
            leave_out("over budget", project)
            continue

        preferred = bool(areas) and _norm(project.locality) in areas
        if other_city:
            found.append(Match(project, "other_city", tuple(within or stretch), preferred_area=False))
        elif within:
            found.append(Match(project, "fits", tuple(within), preferred_area=preferred))
        else:
            cheapest = min(c.price_min_inr for c in stretch if c.price_min_inr is not None)
            extra = round((cheapest - budget) / LAKH, 1) if budget else None
            found.append(
                Match(project, "stretch", tuple(stretch), extra_lakh=extra, preferred_area=preferred)
            )

    order = {"fits": 0, "stretch": 1, "other_city": 2}
    found.sort(key=lambda m: (order[m.fit], not m.preferred_area, _cheapest(m)))
    result.matches = found[:limit]
    return result


def _cheapest(match: Match) -> int:
    prices = [c.price_min_inr for c in match.configurations if c.price_min_inr is not None]
    return min(prices) if prices else 0


def format_inr(amount: int | None) -> str:
    """85_00_000 → "₹85 L", 1_18_00_000 → "₹1.18 Cr"."""
    if amount is None:
        return "price on request"
    if amount >= 100 * LAKH:
        return f"₹{amount / (100 * LAKH):.2f}".rstrip("0").rstrip(".") + " Cr"
    return f"₹{amount / LAKH:.1f}".rstrip("0").rstrip(".") + " L"


def price_range(config: Configuration) -> str:
    low, high = config.price_min_inr, config.price_max_inr
    if low is None and high is None:
        return "price on request"
    if low is None or high is None or low == high:
        return format_inr(low if low is not None else high)
    return f"{format_inr(low)} – {format_inr(high)}"


_LAKH_WORDS = re.compile(
    r"(\d+(?:\.\d+)?)\s*(cr|crore|crores|c|l|lac|lacs|lakh|lakhs|k|thousand)?\b", re.IGNORECASE
)


def parse_budget_lakh(text: str | None) -> float | None:
    """A budget as written by a customer, in lakh: "40L" → 40, "1.2 Cr" → 120, "50 se 80 lakh" → 80.

    For a range the top is taken. Bare numbers: up to 20 are crores ("1.5"), larger are lakh ("85").
    """
    if not text:
        return None
    cleaned = text.replace(",", "").replace("₹", " ").replace("Rs", " ").replace("rs.", " ")
    values = []
    pending: list[float] = []  # "50-80 lakh": 50 takes the unit written after 80
    for number, unit in _LAKH_WORDS.findall(cleaned):
        value = float(number)
        if not unit:
            if value >= 100_000:  # a full amount, e.g. 8500000
                values.append(value / LAKH)
            else:
                pending.append(value)
            continue
        unit = unit.lower()
        factor = 100 if unit in ("cr", "crore", "crores", "c") else 0.01 if unit in ("k", "thousand") else 1
        values.extend([p * factor for p in pending] + [value * factor])
        pending = []
    for value in pending:  # numbers with no unit at all
        values.append(value * 100 if value <= 20 else value)
    return max(values) if values else None


def needs_from_answers(answers: dict[str, str]) -> BuyerNeeds:
    """Buyer needs from saved qualification answers: the fallback when the router's LLM isn't available."""
    purpose_text = (answers.get("purpose") or "").casefold()
    purpose = (
        "investment"
        if any(w in purpose_text for w in ("invest", "rent", "resale"))
        else "living"
        if purpose_text
        else None
    )
    location = answers.get("location")
    return BuyerNeeds(
        areas=[location] if location else [],
        budget_max_lakh=parse_budget_lakh(answers.get("budget")),
        configuration=answers.get("config"),
        purpose=purpose,
    )
