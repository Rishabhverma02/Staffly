"""Which business (tenant) a request belongs to, and keeping every query inside it.

Until login exists (Phase 3), local development names the business with the X-Tenant-ID header.
That header is refused in production. Phase 3 replaces get_current_tenant with one that reads the
business from the signed-in user's token; routes using CurrentTenant / TenantScopeDep don't change.
"""

from typing import Annotated, Any, TypeVar
from uuid import UUID

from fastapi import Depends, Header, HTTPException, status
from sqlalchemy import Select, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.db.models import Tenant
from app.db.session import SessionDep

TENANT_HEADER = "X-Tenant-ID"

M = TypeVar("M")


def _unauthorized(detail: str) -> HTTPException:
    return HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail=detail)


async def get_current_tenant(
    session: SessionDep,
    x_tenant_id: Annotated[
        str | None,
        Header(alias=TENANT_HEADER, description="Development only: the business to act as."),
    ] = None,
) -> Tenant:
    if get_settings().is_production:
        raise _unauthorized("Sign-in required")
    if not x_tenant_id:
        raise _unauthorized(f"Missing {TENANT_HEADER} header")
    try:
        tenant_id = UUID(x_tenant_id)
    except ValueError:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, f"{TENANT_HEADER} must be a UUID") from None

    tenant = await session.get(Tenant, tenant_id)
    if tenant is None or not tenant.is_active:
        # Same answer for "doesn't exist" and "disabled", so callers can't probe for business IDs.
        raise _unauthorized("Unknown business")
    return tenant


CurrentTenant = Annotated[Tenant, Depends(get_current_tenant)]


class TenantScope:
    """Database access limited to one business. Use this in routes instead of the raw session.

    Every model passed here must have a tenant_id column.
    """

    def __init__(self, session: AsyncSession, tenant: Tenant):
        self.session = session
        self.tenant = tenant

    @property
    def tenant_id(self) -> UUID:
        return self.tenant.id

    def select(self, model: type[M], *columns: Any) -> Select:
        """SELECT on `model`, already filtered to this business."""
        stmt = select(*columns) if columns else select(model)
        return stmt.where(model.tenant_id == self.tenant_id)  # type: ignore[attr-defined]

    async def get(self, model: type[M], id: UUID) -> M | None:
        """Fetch one row by id; returns None if it belongs to another business."""
        obj = await self.session.get(model, id)
        if obj is None or obj.tenant_id != self.tenant_id:  # type: ignore[attr-defined]
            return None
        return obj

    def add(self, obj: Any) -> Any:
        """Add a new row to this business. Refuses a row already assigned to another business."""
        if obj.tenant_id is None:
            obj.tenant_id = self.tenant_id
        elif obj.tenant_id != self.tenant_id:
            raise ValueError("Cannot add a row that belongs to another business")
        self.session.add(obj)
        return obj


async def get_tenant_scope(session: SessionDep, tenant: CurrentTenant) -> TenantScope:
    return TenantScope(session, tenant)


TenantScopeDep = Annotated[TenantScope, Depends(get_tenant_scope)]
