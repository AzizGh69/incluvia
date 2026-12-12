import json
from datetime import UTC, datetime

import pytest
from sqlalchemy import select

from app.audits.models import Audit, Evidence, Score
from app.database import SessionLocal
from app.establishments.models import Establishment
from app.requests.models import Request
from tests.helpers import OPENING, sign_up


def open_request(client, headers, name="Café Test"):
    body = json.loads(json.dumps(OPENING))
    body["establishment"]["name"] = name
    answer = client.post("/api/business/opening-requests", json=body, headers=headers)
    assert answer.status_code == 201, answer.text
    return answer.json()


def plan_visit(client, admin, request_id):
    return client.post(
        f"/api/admin/requests/{request_id}/status",
        json={"status": "visit_planned", "planned_for": "2026-12-20T10:00:00Z"},
        headers=admin,
    )


def set_status(request_id, status):
    """The audit routes are not built, so tests move the request along directly."""
    with SessionLocal() as session:
        session.get(Request, request_id).status = status
        session.commit()


def publish(request_id, admin_id, scores=(7, 8, 6.5, 5, 7.5), criteria=(("wheelchair_ramps", "met"),)):
    """Inserts a confirmed audit with its scores, as the confirmation route will."""
    with SessionLocal() as session:
        request = session.get(Request, request_id)
        audit = session.scalar(select(Audit).where(Audit.request_id == request.id))
        if audit is None:
            audit = Audit(request_id=request.id, auditor_id=admin_id)
            session.add(audit)
        audit.status = "confirmed"
        audit.confirmed_at = datetime.now(UTC)
        session.flush()
        for need, value in zip((None, "mobility", "sensory", "vision", "hearing"), scores, strict=True):
            session.add(Score(audit_id=audit.id, need_code=need, suggested_value=value, confirmed_value=value))
        for criterion, result in criteria:
            session.add(Evidence(audit_id=audit.id, criterion_code=criterion, result_code=result))
        request.status = "published"
        request.published_at = datetime.now(UTC)
        session.get(Establishment, request.establishment_id).visible_on_map = True
        session.commit()


def test_opening_request_creates_a_hidden_establishment(client, people):
    sent = open_request(client, people["business"][0])
    assert sent["status"] == "pending" and sent["type"] == "opening"
    places = client.get("/api/business/establishments", headers=people["business"][0]).json()
    assert [p["id"] for p in places] == [sent["establishment"]["id"]]
    assert places[0]["visible_on_map"] is False and places[0]["scores"] is None
    assert client.get("/api/establishments").json() == []


def test_one_account_can_have_several_establishments(client, people):
    headers = people["business"][0]
    open_request(client, headers, "Un")
    open_request(client, headers, "Deux")
    assert len(client.get("/api/business/establishments", headers=headers).json()) == 2


def test_a_business_cannot_see_or_change_another_business(client, people):
    sent = open_request(client, people["business"][0])
    other = people["other"][0]
    place_id = sent["establishment"]["id"]
    missing = "00000000-0000-4000-8000-000000000000"
    assert client.get("/api/business/requests", headers=other).json() == {"items": [], "total": 0}
    assert client.get("/api/business/establishments", headers=other).json() == []
    # Another business's item answers exactly like an item that does not exist.
    pairs = [
        (f"/api/business/requests/{sent['id']}", f"/api/business/requests/{missing}"),
        (f"/api/business/establishments/{place_id}", f"/api/business/establishments/{missing}"),
    ]
    for theirs, nothing in pairs:
        a, b = client.get(theirs, headers=other), client.get(nothing, headers=other)
        assert a.status_code == b.status_code == 404 and a.json() == b.json()
    a = client.post(f"/api/business/establishments/{place_id}/update-requests", json={"services_added": "x"}, headers=other)
    b = client.post(f"/api/business/establishments/{missing}/update-requests", json={"services_added": "x"}, headers=other)
    assert a.status_code == b.status_code == 404 and a.json() == b.json()


def test_update_request_rules(client, people):
    business, admin = people["business"][0], people["admin"][0]
    sent = open_request(client, business)
    place_id = sent["establishment"]["id"]
    update = lambda: client.post(  # noqa: E731
        f"/api/business/establishments/{place_id}/update-requests", json={"services_added": "Rampe"}, headers=business
    )
    assert update().status_code == 409  # still pending
    publish(sent["id"], people["admin"][1]["id"])
    created = update()
    assert created.status_code == 201 and created.json()["type"] == "update"
    assert update().status_code == 409
    # The last confirmed scores stay on the map during the update request.
    assert client.get("/api/establishments").json()[0]["scores"]["overall"] == 7
    assert plan_visit(client, admin, created.json()["id"]).status_code == 200


def test_update_request_after_a_rejection_only_is_refused(client, people):
    business, admin = people["business"][0], people["admin"][0]
    sent = open_request(client, business)
    client.post(f"/api/admin/requests/{sent['id']}/status", json={"status": "rejected", "rejection_reason": "Adresse fausse"}, headers=admin)
    answer = client.post(
        f"/api/business/establishments/{sent['establishment']['id']}/update-requests",
        json={"services_added": "x"},
        headers=business,
    )
    assert answer.status_code == 409
    seen = client.get(f"/api/business/requests/{sent['id']}", headers=business).json()
    assert seen["status"] == "rejected" and seen["rejection_reason"] == "Adresse fausse"


def test_admin_lists_filters_and_details(client, people):
    admin = people["admin"][0]
    first = open_request(client, people["business"][0], "A")
    second = open_request(client, people["other"][0], "B")
    plan_visit(client, admin, second["id"])
    everything = client.get("/api/admin/requests", headers=admin).json()
    assert everything["total"] == 2 and everything["items"][0]["id"] == second["id"]
    planned = client.get("/api/admin/requests?status=visit_planned", headers=admin).json()
    assert [r["id"] for r in planned["items"]] == [second["id"]]
    assert client.get("/api/admin/requests?type=update", headers=admin).json()["total"] == 0
    details = client.get(f"/api/admin/requests/{second['id']}", headers=admin).json()
    assert details["audit"]["status"] == "planned" and details["business"]["email"].startswith("business-")
    assert client.get(f"/api/admin/requests/{first['id']}", headers=admin).json()["audit"] is None
    accounts = client.get("/api/admin/accounts?role=business&has_pending_request=true", headers=admin).json()
    assert accounts["total"] == 2 and accounts["items"][0]["pending_request_count"] == 1
    account = client.get(f"/api/admin/accounts/{people['other'][1]['id']}", headers=admin).json()
    assert account["establishments"][0]["latest_request_status"] == "visit_planned"


def test_only_valid_status_changes(client, people):
    admin = people["admin"][0]
    sent = open_request(client, people["business"][0])
    url = f"/api/admin/requests/{sent['id']}/status"
    assert plan_visit(client, admin, sent["id"]).status_code == 200
    assert plan_visit(client, admin, sent["id"]).status_code == 409  # already planned
    set_status(sent["id"], "visited")
    assert plan_visit(client, admin, sent["id"]).status_code == 409
    assert client.post(url, json={"status": "rejected", "rejection_reason": "Non"}, headers=admin).status_code == 200
    assert client.post(url, json={"status": "rejected", "rejection_reason": "Non"}, headers=admin).status_code == 409
    assert plan_visit(client, admin, sent["id"]).status_code == 409
    missing = "00000000-0000-4000-8000-000000000000"
    assert client.post(f"/api/admin/requests/{missing}/status", json={"status": "rejected", "rejection_reason": "x"}, headers=admin).status_code == 404
    fresh = open_request(client, people["business"][0], "Autre")
    bad = client.post(
        f"/api/admin/requests/{fresh['id']}/status",
        json={"status": "visit_planned", "auditor_id": people["business"][1]["id"]},
        headers=admin,
    )
    assert bad.status_code == 422


# D-30: a business gets no sign of a visit, through the real routes.


def business_view(client, headers, place_id):
    """Everything a business can read, as raw answers."""
    paths = [
        "/api/auth/me",
        "/api/business/requests",
        "/api/business/establishments",
        f"/api/business/establishments/{place_id}",
        "/api/establishments",
    ]
    answers = {path: client.get(path, headers=headers) for path in paths}
    return {path: (a.status_code, a.text) for path, a in answers.items()}


def test_a_business_sees_the_same_at_every_stage_of_a_visit(client, people):
    business, admin = people["business"][0], people["admin"][0]
    # Two requests, so the order of the list is tested: the second is the one that gets a visit.
    first = open_request(client, business, "Premier")
    second = open_request(client, business, "Second")
    place_id = second["establishment"]["id"]
    views, details, errors = [], [], []

    def look():
        views.append(business_view(client, business, place_id))
        details.append(client.get(f"/api/business/requests/{first['id']}", headers=business).text)
        details.append(client.get(f"/api/business/requests/{second['id']}", headers=business).text)
        # An update request on a place with an open request: refused the same way at every stage.
        refusal = client.post(
            f"/api/business/establishments/{place_id}/update-requests", json={"services_added": "x"}, headers=business
        )
        errors.append((refusal.status_code, refusal.text))

    look()  # pending
    assert plan_visit(client, admin, second["id"]).status_code == 200
    look()  # visit planned
    set_status(second["id"], "visited")
    look()  # visited
    assert views[0] == views[1] == views[2]
    assert details[0:2] == details[2:4] == details[4:6]
    assert errors[0] == errors[1] == errors[2] and errors[0][0] == 409
    listed = json.loads(views[0]["/api/business/requests"][1])["items"]
    assert [r["id"] for r in listed] == [second["id"], first["id"]]  # by sending date, never by update
    assert {r["status"] for r in listed} == {"pending"}
    # Nothing in any answer names the audit, the auditor or a date of visit.
    everything = json.dumps(views) + "".join(details)
    for word in ("audit", "visit", "planned", "Test admin", people["admin"][1]["id"], "2026-12-20"):
        assert word not in everything


def test_rejection_shows_only_the_reason_whatever_happened_before(client, people):
    business, admin = people["business"][0], people["admin"][0]
    with_visit = open_request(client, business, "A")
    without_visit = open_request(client, business, "B")
    plan_visit(client, admin, with_visit["id"])
    for sent in (with_visit, without_visit):
        client.post(
            f"/api/admin/requests/{sent['id']}/status",
            json={"status": "rejected", "rejection_reason": "Non"},
            headers=admin,
        )
    seen = [client.get(f"/api/business/requests/{r['id']}", headers=business).json() for r in (with_visit, without_visit)]
    for item in seen:
        item.pop("id"), item.pop("establishment")
    assert seen[0] == seen[1] and seen[0]["rejection_reason"] == "Non"


def test_the_public_never_sees_unconfirmed_places(client, people):
    sent = open_request(client, people["business"][0])
    plan_visit(client, people["admin"][0], sent["id"])
    set_status(sent["id"], "visited")
    assert client.get("/api/establishments").json() == []
    assert client.get(f"/api/establishments/{sent['establishment']['id']}").status_code == 404
