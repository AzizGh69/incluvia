"""Helpers shared by the route tests."""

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

