"""The messages to the assistant kept for the admins: what they are about, and what is never kept."""

import uuid

import pytest
from sqlalchemy import select

from app.ai.client import AiUnavailable, get_ai
from app.database import SessionLocal
from app.insights.models import ChatRecord
from app.insights.reading import read_message, without_identity
from app.main import app
from tests.helpers import sign_up


class NoAi:
    def generate(self, **_):
        raise AiUnavailable("no_key")


@pytest.fixture(autouse=True)
def no_ai():
    app.dependency_overrides[get_ai] = NoAi
    yield
    app.dependency_overrides.pop(get_ai, None)


@pytest.mark.parametrize(
    "text, needs, category, city, topic",
    [
        ("Un café accessible en fauteuil à Sfax ?", ["mobility"], "cafe", "Sfax", "search"),
        ("Hotel for a deaf person in Sousse", ["hearing"], "hotel", "Sousse", "search"),
        ("مطعم للمكفوفين في تونس", ["vision"], "restaurant", "Tunis", "search"),
        ("n7eb 9ahwa fi soussa", [], "cafe", "Sousse", "search"),
        ("Quels sont les horaires ?", [], None, None, "practical"),
        ("Bonjour", [], None, None, "greeting"),
        ("Que veut dire vérifié ?", [], None, None, "app"),
        ("Quelle est la capitale du Pérou ?", [], None, None, "other"),
    ],
)
def test_what_a_message_is_about(text, needs, category, city, topic):
    about = read_message(text)
    assert (about.needs, about.category, about.city, about.topic) == (needs, category, city, topic)


def test_what_identifies_a_person_is_removed():
    text = without_identity("Je m'appelle Amal Exemple, amal@example.com, +216 20 123 456. Un café pour 12 personnes ?")
    assert "Amal" not in text and "@" not in text and "123" not in text
    assert "12 personnes" in text


def test_a_message_is_saved_without_its_author_and_only_with_a_conversation(client):
    user, conversation = sign_up(client, "user"), str(uuid.uuid4())
    body = {"text": "Un restaurant pour sourds à Tunis, appelez le 20 123 456"}
    assert client.post("/api/assistant/messages", json=body, headers=user[0]).status_code == 503
    with SessionLocal() as session:
        assert session.scalars(select(ChatRecord)).all() == []
    client.post("/api/assistant/messages", json=body | {"conversation_id": conversation}, headers=user[0])
    with SessionLocal() as session:
        record = session.scalars(select(ChatRecord)).one()
        assert "123" not in record.question and record.answer is None and record.needs == ["hearing"]
    assert not {"account_id", "email", "address", "position"} & set(ChatRecord.__table__.columns.keys())


def test_only_admins_read_the_analysis(client, people):
    conversation = str(uuid.uuid4())
    for text in ("Un café en fauteuil à Tunis", "Et un hôtel en fauteuil ?", "Bonjour"):
        client.post("/api/assistant/messages", json={"text": text, "conversation_id": conversation})
    for path in ("/api/admin/chats", "/api/admin/chats/insights"):
        assert client.get(path).status_code == 401
        assert client.get(path, headers=people["business"][0]).status_code == 403
    headers = people["admin"][0]
    found = client.get("/api/admin/chats/insights", headers=headers).json()
    assert (found["messages"], found["conversations"], found["unanswered"]) == (3, 1, 3)
    assert found["needs"] == [{"name": "mobility", "count": 2}] and found["cities"] == [{"name": "Tunis", "count": 1}]
    page = client.get("/api/admin/chats", params={"need": "mobility"}, headers=headers).json()
    assert page["total"] == 2 and page["items"][0]["question"] == "Et un hôtel en fauteuil ?"
