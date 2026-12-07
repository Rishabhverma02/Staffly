"""Lead operations. Every function works inside one business through a TenantScope."""

from uuid import UUID

from sqlalchemy import func, or_
from sqlalchemy.exc import IntegrityError

from app.core.tenancy import TenantScope
from app.db.models import Lead, User
from app.schemas import LeadCreate, LeadScore, LeadStage, LeadUpdate
from app.services.errors import Conflict, Invalid, NotFound

DUPLICATE_PHONE = "A lead with this phone number already exists"


async def get_lead(scope: TenantScope, lead_id: UUID) -> Lead:
    lead = await scope.get(Lead, lead_id)
    if lead is None:
        raise NotFound("Lead not found")
    return lead


async def list_leads(
    scope: TenantScope,
    *,
    stage: LeadStage | None = None,
    score: LeadScore | None = None,
    q: str | None = None,
    limit: int = 50,
    offset: int = 0,
) -> tuple[list[Lead], int]:
    filters = [Lead.is_test.is_(False)]  # test-chat leads aren't real leads
    if stage:
        filters.append(Lead.stage == stage)
    if score:
        filters.append(Lead.score == score)
    if q:
        like = f"%{q.replace('%', r'\%').replace('_', r'\_')}%"
        filters.append(or_(Lead.name.ilike(like), Lead.phone.ilike(like), Lead.email.ilike(like)))

    total = await scope.session.scalar(scope.select(Lead, func.count(Lead.id)).where(*filters))
    rows = await scope.session.scalars(
        scope.select(Lead)
        .where(*filters)
        .order_by(Lead.updated_at.desc(), Lead.id)
        .limit(limit)
        .offset(offset)
    )
    return list(rows), total or 0


async def _check_owner(scope: TenantScope, owner_user_id: UUID | None) -> None:
    if owner_user_id is not None and await scope.get(User, owner_user_id) is None:
        raise Invalid("Owner must be a team member of this business")


async def _check_phone_free(scope: TenantScope, phone: str | None, *, except_id: UUID | None = None) -> None:
    if phone is None:
        return
    stmt = scope.select(Lead, Lead.id).where(Lead.phone == phone)
    if except_id is not None:
        stmt = stmt.where(Lead.id != except_id)
    if await scope.session.scalar(stmt) is not None:
        raise Conflict(DUPLICATE_PHONE)


async def _flush_or_conflict(scope: TenantScope) -> None:
    """Flush inside a savepoint, so a race on the unique phone becomes a 409, not a broken session."""
    try:
        async with scope.session.begin_nested():
            await scope.session.flush()
    except IntegrityError as exc:
        raise Conflict(DUPLICATE_PHONE) from exc


async def create_lead(scope: TenantScope, data: LeadCreate) -> Lead:
    await _check_owner(scope, data.owner_user_id)
    await _check_phone_free(scope, data.phone)
    lead = scope.add(Lead(**data.model_dump(by_alias=False)))
    await _flush_or_conflict(scope)
    return lead


async def update_lead(scope: TenantScope, lead_id: UUID, data: LeadUpdate) -> Lead:
    lead = await get_lead(scope, lead_id)
    changes = data.model_dump(by_alias=False, exclude_unset=True)

    if "owner_user_id" in changes:
        await _check_owner(scope, changes["owner_user_id"])
    if "phone" in changes:
        await _check_phone_free(scope, changes["phone"], except_id=lead.id)

    qualification = changes.pop("qualification", None)
    if qualification is not None:
        merged = {**lead.qualification, **qualification}
        lead.qualification = {k: v for k, v in merged.items() if v is not None}

    for field, value in changes.items():
        setattr(lead, field, value)

    if lead.phone is None and lead.email is None:
        raise Invalid("A lead needs a phone number or an email")

    await _flush_or_conflict(scope)
    await scope.session.refresh(lead)
    return lead


async def delete_lead(scope: TenantScope, lead_id: UUID) -> None:
    lead = await get_lead(scope, lead_id)
    await scope.session.delete(lead)
    await scope.session.flush()
