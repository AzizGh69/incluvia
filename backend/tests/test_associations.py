"""Accounts of association members, made by an admin, and the visits they carry out (D-33, D-43)."""

import pytest

from app.ai.client import get_ai
from app.enums import CriterionCode
from app.main import app
from tests.helpers import FakeAi, chat_turn, make_association, score_sheet
from tests.test_requests import business_view, open_request

SCORES = {"overall": 6, "mobility": 8, "sensory": 6.5, "vision": 4, "hearing": 7.5}


@pytest.fixture
def given_visit(client, people):
    """A visit that an admin gave to an association member."""
    request = open_request(client, people["business"][0])
    body = {"status": "visit_planned", "auditor_id": people["association"][1]["id"]}
    answer = client.post(f"/api/admin/requests/{request['id']}/status", json=body, headers=people["admin"][0])
    assert answer.status_code == 200, answer.text
    return request, answer.json()["audit"]["id"]


def test_a_member_carries_out_the_visit_and_an_admin_publishes(client, people, given_visit):
    request, audit_id = given_visit
    member, admin, business = (people[role][0] for role in ("association", "admin", "business"))
    url = f"/api/association/audits/{audit_id}"
    before = business_view(client, business, request["establishment"]["id"])

    visits = client.get("/api/association/audits", headers=member)
    assert [(v["id"], v["status"]) for v in visits.json()] == [(audit_id, "planned")]
    assert "@" not in visits.text  # The owner of the place stays unknown.
    assert client.post(f"{url}/start", headers=member).json()["status"] == "in_progress"
    assert client.post(f"{url}/start", headers=member).status_code == 200

    ai = FakeAi(
        chat_turn(("wheelchair_ramps", "Une rampe large", "met", "Rampe large à l'entrée.")), score_sheet()
    )
    app.dependency_overrides[get_ai] = lambda: ai
    try:
        reply = client.post(f"{url}/messages", json={"text": "Une rampe large."}, headers=member)
        assert [e["criterion"] for e in reply.json()["recorded_evidence"]] == ["wheelchair_ramps"], reply.text
        for criterion in CriterionCode:
            body = {"result": "met", "note": "Bien.", "details": {}}
            assert client.put(f"{url}/evidence/{criterion}", json=body, headers=member).status_code == 200
        assert len(client.post(f"{url}/suggested-scores", headers=member).json()) == 5
    finally:
        app.dependency_overrides.clear()

    # Only an admin publishes, and the business saw nothing until then.
    assert client.post(f"{url}/confirm", json={"scores": SCORES}, headers=member).status_code in (404, 405)
    admin_url = f"/api/admin/audits/{audit_id}/confirm"
    assert client.post(admin_url, json={"scores": SCORES}, headers=member).status_code == 403
    assert business_view(client, business, request["establishment"]["id"]) == before
    assert client.post(admin_url, json={"scores": SCORES}, headers=admin).status_code == 200
    place = client.get(f"/api/establishments/{request['establishment']['id']}")
    assert place.json()["scores"]["mobility"] == 8
    assert people["association"][1]["display_name"] not in place.text
    assert place.json()["verified_by"] == "association"


def test_a_member_sees_only_their_own_visits(client, people, given_visit):
    _, audit_id = given_visit
    stranger, _ = make_association(client, people["admin"][0])

    assert client.get("/api/association/audits", headers=stranger).json() == []
    url = f"/api/association/audits/{audit_id}"
    evidence = {"result": "met", "note": None, "details": {}}
    for method, path, body in (
        ("GET", "", None), ("POST", "/start", None), ("GET", "/messages", None), ("POST", "/messages", {"text": "x"}),
        ("PUT", "/evidence/ambiance", evidence), ("POST", "/suggested-scores", None),
    ):
        assert client.request(method, url + path, json=body, headers=stranger).status_code == 404, path


def test_a_visit_taken_by_an_admin_leaves_the_member(client, people, given_visit):
    request, audit_id = given_visit
    client.post("/api/admin/audits", json={"request_id": request["id"]}, headers=people["admin"][0])
    member = people["association"][0]
    assert client.get("/api/association/audits", headers=member).json() == []
    assert client.get(f"/api/association/audits/{audit_id}", headers=member).status_code == 404


def test_a_business_cannot_be_given_a_visit(client, people):
    request = open_request(client, people["business"][0])
    body = {"status": "visit_planned", "auditor_id": people["business"][1]["id"]}
    url = f"/api/admin/requests/{request['id']}/status"
    assert client.post(url, json=body, headers=people["admin"][0]).status_code == 422


def test_the_password_is_given_once_and_can_be_replaced(client, people):
    admin = people["admin"][0]
    body = {"email": "Membre.Unique@example.com", "display_name": "Membre"}
    created = client.post("/api/admin/accounts", json=body, headers=admin).json()
    assert created["account"]["role"] == "association"
    assert client.post("/api/admin/accounts", json=body, headers=admin).status_code == 409
    listed = client.get("/api/admin/accounts?role=association", headers=admin)
    assert "membre.unique@example.com" in listed.text and created["password"] not in listed.text

    url = f"/api/admin/accounts/{created['account']['id']}/password"
    renewed = client.post(url, headers=admin).json()["password"]
    login = lambda password: client.post("/api/auth/login", json={"email": body["email"], "password": password})
    assert login(created["password"]).status_code == 401
    assert login(renewed).status_code == 200


def test_an_admin_cannot_replace_the_password_of_a_business_or_an_admin(client, people):
    for role in ("business", "admin", "user"):
        url = f"/api/admin/accounts/{people[role][1]['id']}/password"
        assert client.post(url, headers=people["admin"][0]).status_code == 409


def test_nobody_signs_up_as_an_association(client):
    body = {"email": "a@example.com", "password": "12345678", "display_name": "A", "role": "association"}
    assert client.post("/api/auth/signup", json=body).status_code == 422
