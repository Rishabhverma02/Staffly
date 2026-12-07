"""Every request must name a real, active business, and no business can reach another's data."""

from uuid import uuid4

import pytest
from sqlalchemy import func

from app.core import tenancy
from app.core.config import Settings
from app.core.tenancy import TENANT_HEADER, TenantScope
from app.db.models import Lead

# ---- the current-business check (X-Tenant-ID until login exists) -------------------------------


async def test_missing_header_is_rejected(client):
    r = await client.get("/v1/tenant")
    assert r.status_code == 401
    assert TENANT_HEADER in r.json()["detail"]


async def test_malformed_tenant_id_is_rejected(client):
    r = await client.get("/v1/tenant", headers={TENANT_HEADER: "not-a-uuid"})
    assert r.status_code == 400


async def test_unknown_tenant_is_rejected(client):
    r = await client.get("/v1/tenant", headers={TENANT_HEADER: str(uuid4())})
    assert r.status_code == 401
    assert r.json()["detail"] == "Unknown business"


async def test_inactive_tenant_gets_the_same_answer_as_unknown(client, make_tenant):
    tenant = await make_tenant(is_active=False)
    r = await client.get("/v1/tenant", headers={TENANT_HEADER: str(tenant.id)})
    assert r.status_code == 401
    assert r.json()["detail"] == "Unknown business"


async def test_valid_tenant_returns_its_details_in_camel_case(client, make_tenant):
    tenant = await make_tenant(name="Sharma Realty")
    r = await client.get("/v1/tenant", headers={TENANT_HEADER: str(tenant.id)})
    assert r.status_code == 200
    body = r.json()
    assert body["id"] == str(tenant.id)
    assert body["name"] == "Sharma Realty"
    assert body["templateId"] == "real-estate"
    assert body["monthlyAiCapInr"] == 6000


async def test_header_is_refused_in_production(client, make_tenant, monkeypatch):
    tenant = await make_tenant()
    prod = Settings(
        _env_file=None,
        env="production",
        jwt_secret="x" * 32,
        whatsapp_verify_token="v",
        whatsapp_app_secret="s",
    )
    monkeypatch.setattr(tenancy, "get_settings", lambda: prod)
    r = await client.get("/v1/tenant", headers={TENANT_HEADER: str(tenant.id)})
    assert r.status_code == 401
    assert r.json()["detail"] == "Sign-in required"


# ---- TenantScope keeps every query inside one business -----------------------------------------


@pytest.fixture
async def two_businesses(db_session, make_tenant):
    a, b = await make_tenant(name="A"), await make_tenant(name="B")
    db_session.add_all(
        [
            Lead(tenant_id=a.id, name="A lead 1", phone="+911", source="test"),
            Lead(tenant_id=a.id, name="A lead 2", phone="+912", source="test"),
            Lead(tenant_id=b.id, name="B lead", phone="+913", source="test"),
        ]
    )
    await db_session.flush()
    return a, b


async def test_select_only_returns_own_rows(db_session, two_businesses):
    a, b = two_businesses
    names = (await db_session.scalars(TenantScope(db_session, a).select(Lead))).all()
    assert sorted(lead.name for lead in names) == ["A lead 1", "A lead 2"]

    count = await db_session.scalar(TenantScope(db_session, b).select(Lead, func.count(Lead.id)))
    assert count == 1


async def test_get_hides_another_business_row(db_session, two_businesses):
    a, b = two_businesses
    b_lead = await db_session.scalar(TenantScope(db_session, b).select(Lead))
    assert await TenantScope(db_session, b).get(Lead, b_lead.id) is b_lead
    assert await TenantScope(db_session, a).get(Lead, b_lead.id) is None


async def test_get_missing_row_returns_none(db_session, make_tenant):
    assert await TenantScope(db_session, await make_tenant()).get(Lead, uuid4()) is None


async def test_add_assigns_the_current_business(db_session, make_tenant):
    a = await make_tenant()
    lead = TenantScope(db_session, a).add(Lead(name="New", phone="+914", source="test"))
    await db_session.flush()
    assert lead.tenant_id == a.id


async def test_add_refuses_a_row_from_another_business(db_session, two_businesses):
    a, b = two_businesses
    with pytest.raises(ValueError, match="another business"):
        TenantScope(db_session, a).add(Lead(tenant_id=b.id, name="Sneaky", phone="+915", source="test"))
