"""Helpers shared by the route tests."""

import json
import uuid



def sign_up(client, role="business", email=None, password="a-test-password-1"):
    email = email or f"{role}-{uuid.uuid4().hex[:8]}@example.com"
    answer = client.post(
        "/api/auth/signup",
        json={"email": email, "password": password, "display_name": f"Test {role}", "role": role},
    )
    assert answer.status_code == 201, answer.text
    return {"Authorization": f"Bearer {answer.json()['access_token']}"}, answer.json()["account"]


def make_admin(client):
    from app.create_admin import create_admin
    from app.database import SessionLocal

    email = f"admin-{uuid.uuid4().hex[:8]}@example.com"
    with SessionLocal() as session:
        account = create_admin(session, email, "a-test-password-1", "Test admin")
    answer = client.post("/api/auth/login", json={"email": email, "password": "a-test-password-1"})
    assert answer.status_code == 200
    return {"Authorization": f"Bearer {answer.json()['access_token']}"}, {"id": str(account.id)}


def make_association(client, admin):
    """An account created by an admin, logged in with the password of the answer."""
    body = {"email": f"member-{uuid.uuid4().hex[:8]}@example.com", "display_name": "Test member"}
    created = client.post("/api/admin/accounts", json=body, headers=admin)
    assert created.status_code == 201, created.text
    answer = client.post("/api/auth/login", json={"email": body["email"], "password": created.json()["password"]})
    assert answer.status_code == 200
    return {"Authorization": f"Bearer {answer.json()['access_token']}"}, answer.json()["account"]


OPENING = {
    "establishment": {
        "name": "Café Test",
        "category": "cafe",
        "description": "Un café.",
        "address": "1 rue Test",
        "city": "Tunis",
        "phone": None,
        "position": {"longitude": 10.18, "latitude": 36.80},
    },
    "message": "Bonjour",
}



class FakeAi:
    """Answers with prepared results, in order. An exception is raised instead of returned. Never calls Gemini."""

    def __init__(self, *answers):
        self.answers = list(answers)
        self.calls = []

    def generate(self, *, instructions, data, output, check=None):
        self.calls.append({"instructions": instructions, "data": json.loads(data)})
        answer = self.answers.pop(0)
        if callable(answer) and not isinstance(answer, dict):
            answer = answer()
        if isinstance(answer, Exception):
            raise answer
        result = output.model_validate(answer)
        if check:
            check(result)
        return result


def chat_turn(*findings, language="fr", reply="C'est noté.", questions=(), unclear=()):
    """What Gemini would return. A finding is (criterion, quote, result, note[, service dogs accepted])."""
    return {
        "language": language,
        "unclear": list(unclear),
        "findings": [
            {
                "criterion": criterion,
                "quote": quote,
                "result": result,
                "note": note,
                "service_dogs_accepted": dogs[0] if dogs else None,
            }
            for criterion, quote, result, note, *dogs in findings
        ],
        "reply": reply,
        "questions": list(questions),
    }


def score_sheet(mobility=8, sensory=6.5, vision=5, hearing=7.5, overall=7, reason="Rampe large."):
    values = {"mobility": mobility, "sensory": sensory, "vision": vision, "hearing": hearing, "overall": overall}
    return {area: None if value is None else {"value": value, "reason": reason} for area, value in values.items()}
