import pytest
from pydantic import ValidationError

from app.config import LOCAL_JWT_SECRET, Settings
from app.create_admin import create_admin
from app.database import SessionLocal
from tests.helpers import sign_up

PASSWORD = "a-test-password-1"


def test_sign_up_then_log_in_and_read_the_account(client):
    headers, account = sign_up(client, "business", "Cafe@Example.com")
    assert account["role"] == "business"
    me = client.get("/api/auth/me", headers=headers)
    assert me.status_code == 200 and me.json() == account
    login = client.post("/api/auth/login", json={"email": "cafe@example.com", "password": PASSWORD})
    assert login.status_code == 200 and login.json()["account"] == account


def test_sign_up_twice_with_the_same_email_answers_409(client):
    sign_up(client, "user", "same@example.com")
    again = client.post(
        "/api/auth/signup",
        json={"email": "SAME@example.com", "password": PASSWORD, "display_name": "B", "role": "business"},
    )
    assert again.status_code == 409


def test_password_is_hashed_with_argon2(client):
    from sqlalchemy import select

    from app.accounts.models import Account

    sign_up(client, "user", "hash@example.com")
    with SessionLocal() as session:
        stored = session.scalar(select(Account.password_hash).where(Account.email == "hash@example.com"))
    assert stored.startswith("$argon2id$") and PASSWORD not in stored


def test_unknown_email_and_wrong_password_look_the_same(client):
    sign_up(client, "user", "known@example.com")
    wrong = client.post("/api/auth/login", json={"email": "known@example.com", "password": "wrong-password"})
    unknown = client.post("/api/auth/login", json={"email": "nobody@example.com", "password": "wrong-password"})
    assert wrong.status_code == unknown.status_code == 401
    assert wrong.json() == unknown.json()


def test_repeated_failed_logins_are_limited(client):
    sign_up(client, "user", "limit@example.com")
    for _ in range(5):
        assert client.post("/api/auth/login", json={"email": "limit@example.com", "password": "bad-password"}).status_code == 401
    for email in ("limit@example.com", "nobody@example.com"):
        pass
    blocked = client.post("/api/auth/login", json={"email": "limit@example.com", "password": PASSWORD})
    assert blocked.status_code == 429
    # An unknown email is limited the same way, so the limit does not reveal which emails exist.
    for _ in range(5):
        client.post("/api/auth/login", json={"email": "nobody@example.com", "password": "bad-password"})
    assert client.post("/api/auth/login", json={"email": "nobody@example.com", "password": "bad-password"}).status_code == 429


def test_a_token_expires(client, monkeypatch):
    from app.config import settings

    monkeypatch.setattr(settings, "access_token_minutes", -1)
    headers, _ = sign_up(client, "user")
    answer = client.get("/api/auth/me", headers=headers)
    assert answer.status_code == 401 and answer.json()["code"] == "not_logged_in"


def test_a_token_signed_with_another_secret_is_refused(client):
    import jwt

    headers, account = sign_up(client, "user")
    forged = jwt.encode({"sub": account["id"], "exp": 4102444800}, "another-secret-another-secret-1234", algorithm="HS256")
    assert client.get("/api/auth/me", headers={"Authorization": f"Bearer {forged}"}).status_code == 401


def test_admin_cannot_be_created_by_sign_up(client):
    answer = client.post(
        "/api/auth/signup", json={"email": "a@example.com", "password": PASSWORD, "display_name": "A", "role": "admin"}
    )
    assert answer.status_code == 422


def test_create_admin_command_logic(client):
    with SessionLocal() as session:
        admin = create_admin(session, "Boss@Example.com", PASSWORD, "Boss")
        assert admin.role == "admin" and admin.email == "boss@example.com"
        with pytest.raises(ValueError):
            create_admin(session, "boss@example.com", PASSWORD, "Again")
        with pytest.raises(ValueError):
            create_admin(session, "short@example.com", "short", "Short")


def test_secret_is_compulsory_outside_local_development():
    Settings(_env_file=None, environment="local")
    assert Settings(_env_file=None).signing_secret == LOCAL_JWT_SECRET
    for secret in (None, LOCAL_JWT_SECRET, "too-short"):
        with pytest.raises(ValidationError):
            Settings(_env_file=None, environment="production", jwt_secret=secret)
    # Outside local development the other settings must be explicit too (test_production_settings.py).
    accepted = Settings(
        _env_file=None,
        environment="production",
        jwt_secret="x" * 40,
        cors_origins="https://app.example.org",
        database_url="postgresql://api:not-the-local-one@db.example.org/api",
    )
    assert accepted.signing_secret == "x" * 40
