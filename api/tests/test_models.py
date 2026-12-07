"""Database rules that protect data, checked against the real migrated schema."""

import pytest
from sqlalchemy.exc import IntegrityError

from app.db.models import Conversation, Lead, Message


async def test_same_phone_twice_in_one_business_is_rejected(db_session, make_tenant):
    tenant = await make_tenant()
    db_session.add(Lead(tenant_id=tenant.id, phone="+919800000001", source="test"))
    await db_session.flush()
    db_session.add(Lead(tenant_id=tenant.id, phone="+919800000001", source="test"))
    with pytest.raises(IntegrityError):
        await db_session.flush()


async def test_same_phone_in_two_businesses_is_allowed(db_session, make_tenant):
    a, b = await make_tenant(), await make_tenant()
    db_session.add_all(
        [
            Lead(tenant_id=a.id, phone="+919800000002", source="test"),
            Lead(tenant_id=b.id, phone="+919800000002", source="test"),
        ]
    )
    await db_session.flush()  # no error


async def test_leads_without_phone_can_repeat(db_session, make_tenant):
    tenant = await make_tenant()
    db_session.add_all([Lead(tenant_id=tenant.id, email=f"{i}@x.example", source="test") for i in range(2)])
    await db_session.flush()  # NULL phones don't clash


async def test_duplicate_whatsapp_message_id_is_rejected(db_session, make_tenant):
    tenant = await make_tenant()
    lead = Lead(tenant_id=tenant.id, phone="+919800000003", source="test")
    db_session.add(lead)
    await db_session.flush()
    convo = Conversation(tenant_id=tenant.id, lead_id=lead.id, channel="whatsapp")
    db_session.add(convo)
    await db_session.flush()

    for _ in range(2):
        db_session.add(
            Message(
                tenant_id=tenant.id,
                conversation_id=convo.id,
                role="customer",
                text="hi",
                external_id="wamid.1",
            )
        )
    with pytest.raises(IntegrityError):
        await db_session.flush()


async def test_new_lead_defaults(db_session, make_tenant):
    tenant = await make_tenant()
    lead = Lead(tenant_id=tenant.id, phone="+919800000004", source="test")
    db_session.add(lead)
    await db_session.flush()
    await db_session.refresh(lead)
    assert (lead.stage, lead.score, lead.qualification) == ("new", "cold", {})
    assert lead.created_at.tzinfo is not None  # stored with time zone


async def test_deleting_a_business_deletes_its_data(db_session, make_tenant):
    tenant = await make_tenant()
    lead = Lead(tenant_id=tenant.id, phone="+919800000005", source="test")
    db_session.add(lead)
    await db_session.flush()
    lead_id = lead.id

    await db_session.delete(tenant)
    await db_session.flush()
    db_session.expunge_all()
    assert await db_session.get(Lead, lead_id) is None
