from uuid import uuid4

import pytest

from app.db.models import Lead, User


@pytest.fixture
def new_lead():
    return {"name": "Rohan Mehta", "phone": "98765 43210", "source": "Meta Lead Ad"}


async def create(client, headers, **body):
    r = await client.post("/v1/leads", json=body, headers=headers)
    assert r.status_code == 201, r.text
    return r.json()


# ---- create ---------------------------------------------------------------------------------------


async def test_create_lead_returns_it_normalized_in_camel_case(client, headers, new_lead):
    body = await create(client, headers, **new_lead, qualification={"budget": "₹85L"})
    assert body["phone"] == "+919876543210"
    assert (body["stage"], body["score"]) == ("new", "cold")
    assert body["qualification"] == {"budget": "₹85L"}
    assert body["firstReplySeconds"] is None
    assert "createdAt" in body and "id" in body


async def test_create_lead_validation_errors_are_422(client, headers):
    r = await client.post("/v1/leads", json={"source": "x", "phone": "123"}, headers=headers)
    assert r.status_code == 422
    r = await client.post("/v1/leads", json={"source": "x"}, headers=headers)
    assert r.status_code == 422


async def test_duplicate_phone_is_409_even_if_written_differently(client, headers, new_lead):
    await create(client, headers, **new_lead)
    r = await client.post("/v1/leads", json=new_lead | {"phone": "+91 98765-43210"}, headers=headers)
    assert r.status_code == 409
    assert r.json()["detail"] == "A lead with this phone number already exists"


async def test_owner_must_belong_to_the_same_business(
    client, headers, db_session, tenant, other_tenant, new_lead
):
    mine = User(tenant_id=tenant.id, email="me@x.example", name="Me")
    theirs = User(tenant_id=other_tenant.id, email="them@x.example", name="Them")
    db_session.add_all([mine, theirs])
    await db_session.flush()

    r = await client.post("/v1/leads", json=new_lead | {"ownerUserId": str(theirs.id)}, headers=headers)
    assert r.status_code == 422
    body = await create(client, headers, **new_lead, ownerUserId=str(mine.id))
    assert body["ownerUserId"] == str(mine.id)


# ---- read & list -----------------------------------------------------------------------------------


async def test_get_lead(client, headers, new_lead):
    created = await create(client, headers, **new_lead)
    r = await client.get(f"/v1/leads/{created['id']}", headers=headers)
    assert r.status_code == 200
    assert r.json()["name"] == "Rohan Mehta"


async def test_get_missing_lead_is_404(client, headers):
    r = await client.get(f"/v1/leads/{uuid4()}", headers=headers)
    assert r.status_code == 404
    assert r.json()["detail"] == "Lead not found"


async def test_list_filters_search_and_paginates(client, headers):
    await create(client, headers, name="Priya Nair", phone="9000000001", source="s", stage="qualified")
    await create(client, headers, name="Imran Shaikh", phone="9000000002", source="s", score="hot")
    await create(client, headers, name="Sneha Kulkarni", email="sneha@x.example", source="s")

    r = await client.get("/v1/leads", headers=headers)
    assert r.json()["total"] == 3

    r = await client.get("/v1/leads", params={"stage": "qualified"}, headers=headers)
    assert [lead["name"] for lead in r.json()["items"]] == ["Priya Nair"]

    r = await client.get("/v1/leads", params={"score": "hot"}, headers=headers)
    assert [lead["name"] for lead in r.json()["items"]] == ["Imran Shaikh"]

    r = await client.get("/v1/leads", params={"q": "sneha@"}, headers=headers)
    assert [lead["name"] for lead in r.json()["items"]] == ["Sneha Kulkarni"]

    r = await client.get("/v1/leads", params={"q": "9000000002"}, headers=headers)
    assert [lead["name"] for lead in r.json()["items"]] == ["Imran Shaikh"]

    page = (await client.get("/v1/leads", params={"limit": 2, "offset": 2}, headers=headers)).json()
    assert (len(page["items"]), page["total"], page["limit"], page["offset"]) == (1, 3, 2, 2)


async def test_search_treats_percent_as_text(client, headers):
    await create(client, headers, name="Rohan", phone="9000000003", source="s")
    r = await client.get("/v1/leads", params={"q": "%"}, headers=headers)
    assert r.json()["total"] == 0


async def test_list_rejects_bad_paging_and_filters(client, headers):
    assert (await client.get("/v1/leads", params={"limit": 0}, headers=headers)).status_code == 422
    assert (await client.get("/v1/leads", params={"limit": 101}, headers=headers)).status_code == 422
    assert (await client.get("/v1/leads", params={"stage": "maybe"}, headers=headers)).status_code == 422


# ---- update ----------------------------------------------------------------------------------------


async def test_update_changes_only_sent_fields(client, headers, new_lead):
    lead = await create(client, headers, **new_lead, email="r@x.example")
    r = await client.patch(f"/v1/leads/{lead['id']}", json={"stage": "visit_booked"}, headers=headers)
    assert r.status_code == 200
    body = r.json()
    assert body["stage"] == "visit_booked"
    assert (body["name"], body["email"], body["phone"]) == ("Rohan Mehta", "r@x.example", "+919876543210")


async def test_update_merges_qualification_and_null_removes_a_key(client, headers, new_lead):
    lead = await create(client, headers, **new_lead, qualification={"budget": "₹85L", "location": "Baner"})
    r = await client.patch(
        f"/v1/leads/{lead['id']}",
        json={"qualification": {"config": "3 BHK", "location": None}},
        headers=headers,
    )
    assert r.json()["qualification"] == {"budget": "₹85L", "config": "3 BHK"}


async def test_update_to_a_taken_phone_is_409(client, headers):
    await create(client, headers, phone="9000000010", source="s")
    other = await create(client, headers, phone="9000000011", source="s")
    r = await client.patch(f"/v1/leads/{other['id']}", json={"phone": "9000000010"}, headers=headers)
    assert r.status_code == 409


async def test_update_keeping_own_phone_is_fine(client, headers, new_lead):
    lead = await create(client, headers, **new_lead)
    r = await client.patch(f"/v1/leads/{lead['id']}", json={"phone": "9876543210"}, headers=headers)
    assert r.status_code == 200


async def test_update_cannot_remove_both_phone_and_email(client, headers, new_lead):
    lead = await create(client, headers, **new_lead)
    r = await client.patch(f"/v1/leads/{lead['id']}", json={"phone": None}, headers=headers)
    assert r.status_code == 422


async def test_update_rejects_null_stage(client, headers, new_lead):
    lead = await create(client, headers, **new_lead)
    r = await client.patch(f"/v1/leads/{lead['id']}", json={"stage": None}, headers=headers)
    assert r.status_code == 422


# ---- delete ----------------------------------------------------------------------------------------


async def test_delete_lead(client, headers, new_lead):
    lead = await create(client, headers, **new_lead)
    assert (await client.delete(f"/v1/leads/{lead['id']}", headers=headers)).status_code == 204
    assert (await client.get(f"/v1/leads/{lead['id']}", headers=headers)).status_code == 404


# ---- isolation: another business's lead is invisible everywhere ----------------------------------


async def test_another_business_lead_is_invisible(client, headers, db_session, other_tenant):
    theirs = Lead(tenant_id=other_tenant.id, name="Their lead", phone="+919111111111", source="s")
    db_session.add(theirs)
    await db_session.flush()
    url = f"/v1/leads/{theirs.id}"

    assert (await client.get("/v1/leads", headers=headers)).json()["total"] == 0
    assert (await client.get(url, headers=headers)).status_code == 404
    assert (await client.patch(url, json={"stage": "won"}, headers=headers)).status_code == 404
    assert (await client.delete(url, headers=headers)).status_code == 404
    await db_session.refresh(theirs)
    assert theirs.stage == "new"  # untouched


async def test_same_phone_as_another_business_is_allowed(client, headers, db_session, other_tenant, new_lead):
    db_session.add(Lead(tenant_id=other_tenant.id, phone="+919876543210", source="s"))
    await db_session.flush()
    await create(client, headers, **new_lead)


@pytest.mark.parametrize(
    ("method", "path"),
    [("get", "/v1/leads"), ("post", "/v1/leads"), ("get", f"/v1/leads/{uuid4()}")],
)
async def test_lead_endpoints_need_a_business(client, method, path):
    r = await client.request(method, path, json={"source": "s", "phone": "9876543210"})
    assert r.status_code == 401
