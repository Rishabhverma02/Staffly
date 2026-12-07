from uuid import UUID

from app.schemas.base import APIModel


class TenantOut(APIModel):
    id: UUID
    name: str
    slug: str
    template_id: str
    monthly_ai_cap_inr: int
