"""A whole visit through the HTTP routes, with a fake AI."""

import json

import pytest

from app.ai.client import AiUnavailable, GeminiClient, get_ai
from app.enums import CriterionCode
from app.main import app
from tests.helpers import FakeAi, chat_turn, make_admin, score_sheet
from tests.test_requests import business_view, open_request, plan_visit

SCORES = {"overall": 6, "mobility": 8, "sensory": 6.5, "vision": 4, "hearing": 7.5}
MISSING_ID = "00000000-0000-4000-8000-000000000000"
SECRET_TEXT = "Le patron Samir m'a parlé d'une rampe large"


@pytest.fixture
def use_ai(client):
    """Gives the routes a fake AI with these answers."""

    def use(*answers):
        ai = FakeAi(*answers)
        app.dependency_overrides[get_ai] = lambda: ai
        return ai

    use()  # Without prepared answers, any call to the AI fails the test.
    yield use
    app.dependency_overrides.clear()


class Visit:
    """Shortcuts for one request and its audit."""

    def __init__(self, client, people, request=None, admin=None):
        self.client = client
        self.business = people["business"][0]
        self.admin = admin or people["admin"][0]
        self.request = request or open_request(client, self.business)
        self.place_id = self.request["establishment"]["id"]
        self.id = None

    def plan(self):
        assert plan_visit(self.client, self.admin, self.request["id"]).status_code == 200
        return self

    def start(self):
        return self.client.post("/api/admin/audits", json={"request_id": self.request["id"]}, headers=self.admin)

    def started(self):
        answer = self.plan().start()
        assert answer.status_code == 200, answer.text
        self.id = answer.json()["id"]
        return self

    def call(self, method, path="", body=None):
        return self.client.request(method, f"/api/admin/audits/{self.id}{path}", json=body, headers=self.admin)

    def details(self):
        return self.call("GET").json()

    def say(self, text):
        return self.call("POST", "/messages", {"text": text})

    def record(self, criterion, result="met", note=None, details=None):
        return self.call("PUT", f"/evidence/{criterion}", {"result": result, "note": note, "details": details or {}})

    def record_all(self):
        for code in CriterionCode:
            assert self.record(code, note=f"Note {code}").status_code == 200
        return self

    def suggest(self):
        return self.call("POST", "/suggested-scores")

    def confirm(self, scores=None, **more):
        return self.call("POST", "/confirm", {"scores": scores or SCORES} | more)

    def reject(self):
        answer = self.client.post(
            f"/api/admin/requests/{self.request['id']}/status",
            json={"status": "rejected", "rejection_reason": "Non"},
            headers=self.admin,
        )
        assert answer.status_code == 200

    def report(self, headers=None):
        return self.client.get(
            f"/api/business/establishments/{self.place_id}/report", headers=headers or self.business
        )

    def request_status(self):
        return self.client.get(f"/api/admin/requests/{self.request['id']}", headers=self.admin).json()["status"]


@pytest.fixture
def visit(client, people, use_ai):
    return Visit(client, people)


def test_the_whole_flow(client, visit, use_ai):
    visit.started()
    use_ai(
        chat_turn(
            ("wheelchair_ramps", "une rampe large", "met", "Rampe large à l'entrée."),
            reply="C'est noté. Et les tables ?",
            questions=["Vous avez une table basse ?"],
        ),
        score_sheet(),
    )
    reply = visit.say(SECRET_TEXT).json()
    assert reply["auditor_message"]["text"] == SECRET_TEXT and reply["auditor_message"]["language"] == "fr"
    assert reply["chatbot_message"]["text"] == "C'est noté. Et les tables ?"
    recorded = reply["recorded_evidence"]
    assert [(e["criterion"], e["result"], e["needs"]) for e in recorded] == [("wheelchair_ramps", "met", ["mobility"])]
    assert recorded[0]["source_message_id"] == reply["auditor_message"]["id"]
    assert len(reply["missing_criteria"]) == 9
    assert reply["suggested_questions"] == ["Vous avez une table basse ?", "Est-ce que je peux venir avec mon chien d'assistance ?"]
    assert [m["author"] for m in visit.call("GET", "/messages").json()] == ["auditor", "chatbot"]

    for code in list(CriterionCode)[1:]:
        assert visit.record(code, note="Noté à la main.").status_code == 200
    suggested = visit.suggest()
    assert suggested.status_code == 200, suggested.text
    assert [(s["area"], s["suggested_value"], s["confirmed_value"]) for s in suggested.json()] == [
        ("overall", 7, None), ("mobility", 8, None), ("sensory", 6.5, None), ("vision", 5, None), ("hearing", 7.5, None),
    ]
    assert visit.request_status() == "visited"
    assert client.get("/api/establishments").json() == []

    confirmed = visit.confirm(reasons={"vision": "Pas de menu en braille."})
    assert confirmed.status_code == 200, confirmed.text
    details = confirmed.json()
    assert details["status"] == "confirmed" and details["confirmed_at"] and details["missing_criteria"] == []
    assert details == visit.details()
    vision = next(s for s in details["scores"] if s["area"] == "vision")
    assert (vision["suggested_value"], vision["confirmed_value"]) == (5, 4)
    assert visit.request_status() == "published"

    places = client.get("/api/establishments").json()
    assert [p["id"] for p in places] == [visit.place_id] and places[0]["scores"] == SCORES
    report = visit.report().json()
    assert {s["area"]: s["value"] for s in report["scores"]} == SCORES
    assert {s["area"]: s["reason"] for s in report["scores"]}["vision"] == "Pas de menu en braille."
    assert [c["criterion"] for c in report["criteria"]] == list(CriterionCode)
    assert report["request_id"] == visit.request["id"] and len(report["published_on"]) == 10


def test_the_report_and_public_page_reveal_nothing(client, people, visit, use_ai):
    visit.started()
    use_ai(
        chat_turn(
            ("wheelchair_ramps", "une rampe large", "met", "Rampe large. Le serveur l'a dit ce matin."),
            reply="Réponse secrète du chatbot",
        ),
        score_sheet(reason="Rampe large. L'auditeur est venu mardi."),
    )
    visit.say(SECRET_TEXT)
    for code in list(CriterionCode)[1:]:
        visit.record(code)
    visit.suggest()
    audit = visit.confirm().json()
    paths = [
        f"/api/business/establishments/{visit.place_id}/report",
        f"/api/business/requests/{visit.request['id']}",
        f"/api/business/establishments/{visit.place_id}",
        "/api/business/requests",
    ]
    answers = "".join(client.get(path, headers=visit.business).text for path in paths)
    answers += client.get(f"/api/establishments/{visit.place_id}").text + client.get("/api/establishments").text
    secrets = [
        "Samir", "Réponse secrète", "serveur", "matin", "auditeur", "mardi", "Test admin",
        audit["id"], people["admin"][1]["id"], "2026-12-20", audit["started_at"], audit["finished_at"],
        "source_message", "auditor", "suggested", "started", "finished", "planned",
    ]
    assert [word for word in secrets if word in answers] == []
    assert "Rampe large." in answers


def test_d30_a_business_gets_no_sign_at_any_step_before_publication(client, people, visit, use_ai):
    """Every answer a business or the public can get is compared, byte for byte, after each step."""
    other = open_request(client, visit.business, "Autre")
    seen = []

    def look(step):
        view = business_view(client, visit.business, visit.place_id)
        for path in (
            f"/api/business/requests/{visit.request['id']}",
            f"/api/business/requests/{other['id']}",
            f"/api/business/establishments/{visit.place_id}/report",
            f"/api/establishments/{visit.place_id}",
            f"/api/establishments/{visit.place_id}/reviews",
        ):
            answer = client.get(path, headers=visit.business)
            view[path] = (answer.status_code, answer.text)
        refusal = client.post(
            f"/api/business/establishments/{visit.place_id}/update-requests",
            json={"services_added": "x"},
            headers=visit.business,
        )
        view["update"] = (refusal.status_code, refusal.text)
        seen.append((step, view))
        assert view == seen[0][1], step

    look("sent")
    visit.plan()
    look("planned")
    visit.id = visit.start().json()["id"]
    look("started")
    use_ai(
        chat_turn(("wheelchair_ramps", "rampe", "met", "Rampe.")),
        AiUnavailable(),
        AiUnavailable(),
        score_sheet(),
        score_sheet(),
    )
    assert visit.say("Il y a une rampe").status_code == 200
    look("message answered")
    assert visit.say("Les tables sont hautes").status_code == 503
    look("message without AI")
    visit.record_all()
    look("recorded by hand")
    assert visit.suggest().status_code == 503
    look("visit ended without AI")
    assert visit.suggest().status_code == 200
    look("scores suggested")
    visit.record("ambiance", "not_met")
    look("corrected")
    assert visit.suggest().status_code == 200
    look("suggested again")
    assert visit.confirm({"overall": 99}).status_code == 422
    look("confirmation refused")
    assert json.loads(seen[-1][1]["/api/establishments"][1]) == []
    assert visit.confirm().status_code == 200
    assert visit.report().status_code == 200 and len(client.get("/api/establishments").json()) == 1


def test_an_update_keeps_the_old_scores_until_confirmation(client, people, visit, use_ai):
    visit.started().record_all()
    use_ai(score_sheet(), score_sheet(reason="Nouveau."))
    visit.suggest()
    visit.confirm()
    before = (client.get("/api/establishments").text, visit.report().text)
    page = client.get(f"/api/establishments/{visit.place_id}").text
    sent = client.post(
        f"/api/business/establishments/{visit.place_id}/update-requests",
        json={"services_added": "Menu en braille"},
        headers=visit.business,
    ).json()
    # Another admin can carry out the second visit.
    second = Visit(client, people, request=sent, admin=make_admin(client)[0]).started()
    second.record_all()
    second.record("braille_menu", "not_met", "Aucun menu.")
    second.suggest()
    assert (client.get("/api/establishments").text, visit.report().text) == before
    assert client.get(f"/api/establishments/{visit.place_id}").text == page
    new = dict.fromkeys(SCORES, 9.5)
    assert second.confirm(new).status_code == 200
    places = client.get("/api/establishments").json()
    assert len(places) == 1 and places[0]["scores"] == new
    report = visit.report().json()
    assert report["request_type"] == "update" and report["request_id"] == sent["id"]
    assert {s["reason"] for s in report["scores"]} == {"Nouveau."}


# Without the AI


def test_a_visit_can_be_finished_by_hand_without_a_key(client, visit):
    """The real client, without a key: 503 for the two AI routes, and the rest works."""
    app.dependency_overrides[get_ai] = lambda: GeminiClient(None, "any", 1, 2)
    visit.started()
    failed = visit.say("Il y a une rampe")
    assert failed.status_code == 503 and failed.json()["code"] == "ai_unavailable"
    assert [m["text"] for m in visit.call("GET", "/messages").json()] == ["Il y a une rampe"]
    visit.record_all()
    assert visit.suggest().status_code == 503
    details = visit.details()
    assert details["status"] == "awaiting_confirmation" and details["scores"] == []
    confirmed = visit.confirm(reasons={"mobility": "Écrit à la main."}).json()
    assert {s["suggested_value"] for s in confirmed["scores"]} == {None}
    reasons = {s["area"]: s["reason"] for s in visit.report().json()["scores"]}
    assert reasons == {"overall": None, "mobility": "Écrit à la main.", "sensory": None, "vision": None, "hearing": None}


def test_messages_left_without_an_answer_are_read_again(visit, use_ai):
    visit.started()
    ai = use_ai(AiUnavailable(), AiUnavailable(), chat_turn(("wheelchair_ramps", "une rampe", "met", "Rampe.")))
    assert visit.say("Il y a une rampe").status_code == 503
    assert visit.say("Les tables sont basses").status_code == 503
    # Sent again with the same text: not stored twice.
    assert visit.say("Les tables sont basses").status_code == 200
    assert ai.calls[-1]["data"]["auditor_message"] == "Il y a une rampe\nLes tables sont basses"
    assert [m["author"] for m in visit.call("GET", "/messages").json()] == ["auditor", "auditor", "chatbot"]


# Recording


def test_a_message_can_correct_evidence(visit, use_ai):
    visit.started()
    visit.record("wheelchair_ramps", "met", "Rampe large.")
    ai = use_ai(
        chat_turn(("wheelchair_ramps", "trop raide", "partly_met", "Rampe raide.")),
        chat_turn(("wheelchair_ramps", "raide", "partly_met", "Rampe raide.")),
    )
    changed = visit.say("En fait la rampe est trop raide").json()["recorded_evidence"]
    assert [(e["result"], e["note"]) for e in changed] == [("partly_met", "Rampe raide.")]
    assert ai.calls[0]["data"]["recorded"][0]["result"] == "met"
    # Nothing new: nothing reported as changed.
    assert visit.say("Oui, raide").json()["recorded_evidence"] == []
    assert len(visit.details()["evidence"]) == 1


def test_the_ai_gets_no_personal_data(client, people, visit, use_ai):
    visit.started()
    ai = use_ai(chat_turn(), score_sheet(hearing=None, sensory=None, vision=None))
    visit.say("Bonjour")
    visit.record("wheelchair_ramps")
    assert visit.suggest().status_code == 200
    sent = json.dumps(ai.calls, ensure_ascii=False)
    for secret in ("Test admin", "Test business", "@example.com", "Café Test", "1 rue Test", people["admin"][1]["id"], visit.id):
        assert secret not in sent


def test_correcting_evidence_removes_only_the_reasons_it_makes_wrong(visit, use_ai):
    visit.started().record_all()
    use_ai(score_sheet(), score_sheet(mobility=3))
    visit.suggest()
    visit.record("ambiance", note="Note ambiance")  # unchanged
    assert None not in [s["reason"] for s in visit.details()["scores"]]
    visit.record("wheelchair_ramps", "not_met", "Trois marches.")
    scores = {s["area"]: (s["suggested_value"], s["reason"]) for s in visit.details()["scores"]}
    assert scores["mobility"] == (8, None) and scores["overall"] == (7, None)
    assert scores["sensory"] == (6.5, "Rampe large.")
    again = visit.suggest().json()[1]
    assert again["suggested_value"] == 3 and again["reason"] == "Rampe large."


def test_confirming_without_a_change_is_remembered(visit, use_ai):
    """The admin must see that a person checked what the AI had understood."""
    visit.started()
    use_ai(chat_turn(("wheelchair_ramps", "une rampe large", "met", "Rampe large.")))
    assert visit.say(SECRET_TEXT).json()["recorded_evidence"][0]["source_message_id"]
    saved = visit.record("wheelchair_ramps", "met", "Rampe large.")
    assert saved.status_code == 200 and saved.json()["source_message_id"] is None


def test_service_dog_answer_by_hand(visit):
    visit.started()
    saved = visit.record("animal_friendly", "partly_met", "Chiens d'assistance seulement.", {"service_dogs_accepted": True})
    assert saved.json()["details"] == {"service_dogs_accepted": True}
    assert saved.json()["needs"] == ["sensory", "vision"] and saved.json()["source_message_id"] is None


# Statuses and permissions


def all_steps(visit):
    return {
        "message": visit.say("Bonjour"),
        "evidence": visit.record("ambiance"),
        "suggest": visit.suggest(),
        "confirm": visit.confirm(),
    }


def test_starting(client, people, visit):
    assert visit.start().status_code == 409  # not planned
    visit.plan()
    visit.id = client.get(f"/api/admin/requests/{visit.request['id']}", headers=visit.admin).json()["audit"]["id"]
    assert {step: a.status_code for step, a in all_steps(visit).items()} == dict.fromkeys(all_steps(visit), 409)
    # Any admin can carry out the visit, and becomes its auditor.
    second_admin, account = make_admin(client)
    visit.admin = second_admin
    first = visit.start().json()
    assert first["status"] == "in_progress" and first["auditor"]["id"] == account["id"] and first["id"] == visit.id
    visit.admin = people["admin"][0]
    assert visit.start().json() == first  # the same audit, unchanged
    missing = client.post("/api/admin/audits", json={"request_id": MISSING_ID}, headers=visit.admin)
    assert missing.status_code == 404


@pytest.mark.parametrize("stage", ["planned", "in progress", "awaiting confirmation"])
def test_a_rejected_request_stops_its_visit(client, visit, use_ai, stage):
    if stage == "planned":
        visit.plan()
        visit.id = client.get(f"/api/admin/requests/{visit.request['id']}", headers=visit.admin).json()["audit"]["id"]
    else:
        visit.started().record_all()
    if stage == "awaiting confirmation":
        use_ai(score_sheet())
        assert visit.suggest().status_code == 200
    visit.reject()
    before = visit.details()
    use_ai()
    assert visit.start().status_code == 409
    for step, answer in all_steps(visit).items():
        assert answer.status_code == 409 and "rejected" in answer.json()["message"], step
    assert visit.details() == before and visit.request_status() == "rejected"
    assert client.get("/api/establishments").json() == [] and visit.report().status_code == 404


@pytest.mark.parametrize("step", ["message", "suggest"])
def test_a_rejection_while_the_ai_answers_wins(visit, use_ai, step):
    """Also shows that nothing stays locked during the call: the rejection goes through."""
    visit.started()
    visit.record("wheelchair_ramps")

    def reject_then(answer):
        visit.reject()
        return answer

    use_ai(lambda: reject_then(chat_turn(("ambiance", "calme", "met", "Calme.")) if step == "message" else score_sheet()))
    answer = visit.say("C'est calme") if step == "message" else visit.suggest()
    assert answer.status_code == 409
    details = visit.details()
    assert [e["criterion"] for e in details["evidence"]] == ["wheelchair_ramps"] and details["scores"] == []


def test_evidence_changed_while_the_ai_scores(visit, use_ai):
    visit.started().record_all()

    def change():
        visit.record("ambiance", "not_met")
        return score_sheet()

    use_ai(change)
    assert visit.suggest().status_code == 409
    assert visit.details()["scores"] == []


def test_confirmation_needs_the_end_of_the_visit_and_every_criterion(client, visit, use_ai):
    visit.started()
    visit.record("wheelchair_ramps")
    assert visit.confirm().status_code == 409
    use_ai(score_sheet(), score_sheet())
    scores = visit.suggest().json()
    assert "Non vérifié" in scores[0]["reason"] and scores[4]["suggested_value"] is None
    refused = visit.confirm()
    assert refused.status_code == 409 and "braille_menu" in refused.json()["message"]
    assert client.get("/api/establishments").json() == [] and visit.request_status() == "visited"
    assert visit.say("Encore une chose").status_code == 409  # the visit has ended
    visit.record_all()
    visit.suggest()
    assert visit.confirm().status_code == 200
    for step, answer in all_steps(visit).items():
        assert answer.status_code == 409, step
    assert visit.start().json()["status"] == "confirmed"


def test_unknown_audit_and_other_business(client, people, visit, use_ai):
    visit.id = MISSING_ID
    for answer in (*all_steps(visit).values(), visit.call("GET"), visit.call("GET", "/messages")):
        assert answer.status_code == 404
    visit = Visit(client, people, request=visit.request).started().record_all()
    use_ai(score_sheet())
    visit.suggest()
    visit.confirm()
    theirs, nothing = visit.report(people["other"][0]), client.get(
        f"/api/business/establishments/{MISSING_ID}/report", headers=people["other"][0]
    )
    assert theirs.status_code == nothing.status_code == 404 and theirs.json() == nothing.json()


def test_reasons_can_be_removed(visit, use_ai):
    visit.started().record_all()
    use_ai(score_sheet())
    visit.suggest()
    visit.confirm(reasons={"overall": None, "mobility": ""})
    reasons = {s["area"]: s["reason"] for s in visit.report().json()["scores"]}
    assert reasons["overall"] is None and reasons["mobility"] is None and reasons["vision"] == "Rampe large."


def test_confirmation_is_all_or_nothing(client, visit, use_ai, monkeypatch):
    from fastapi.testclient import TestClient

    from app.audits import service
    from app.establishments.models import Establishment

    visit.started().record_all()
    use_ai(score_sheet())
    visit.suggest()
    before = visit.details()
    real = service.Session.get

    def broken(self, model, *args, **kwargs):
        if model is Establishment:
            raise RuntimeError("failure in the middle")
        return real(self, model, *args, **kwargs)

    monkeypatch.setattr(service.Session, "get", broken)
    visit.client = TestClient(app, raise_server_exceptions=False)
    assert visit.confirm().status_code == 500
    monkeypatch.undo()
    assert visit.details() == before and visit.request_status() == "visited"
    assert visit.confirm().status_code == 200
