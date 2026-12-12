"""The search in published texts (D-45): only public texts are found, and the assistant says where they come from."""

import uuid

import pytest
from sqlalchemy import select

from app.ai import search
from app.ai.assistant import answer
from app.ai.client import AiUnavailable
from app.ai.models import DocumentChunk
from app.audits.models import Audit, AuditMessage
from app.database import SessionLocal
from app.enums import AuditMessageAuthor, ChunkSource
from app.sample.load import load_sample
from tests.test_assistant import TwoStepAi, place
from tests.test_reviews import cafe, post  # noqa: F401

WORDS = ("rampe", "bruit", "calme", "serveur", "score", "braille")


def fake_embed(texts):
    """Texts with the same words are close. No AI."""
    return [[1.0 if word in text.lower() else 0.01 for word in WORDS] + [0.0] * (search.DIMENSIONS - len(WORDS)) for text in texts]


def indexed():
    with SessionLocal() as session:
        return {row.text for row in session.scalars(select(DocumentChunk))}


def find(question, place_id=None):
    with SessionLocal() as session:
        return search.find(session, question, place_id, fake_embed)


def test_a_review_is_found_then_disappears_once_hidden(client, people, cafe):  # noqa: F811
    review = post(client, people, cafe, comment="Le serveur est patient.").json()
    found = find("Comment est le serveur ?", cafe)
    assert [(item.source, item.text) for item in found][0] == (ChunkSource.REVIEW, "Le serveur est patient.")

    url = f"/api/admin/reviews/{review['id']}/status"
    client.post(url, json={"status": "hidden"}, headers=people["admin"][0])
    assert all(item.source != ChunkSource.REVIEW for item in find("Comment est le serveur ?", cafe))
    assert "Le serveur est patient." not in indexed()


def test_a_hidden_review_is_never_found_even_when_the_ai_is_down(client, people, cafe):  # noqa: F811
    review = post(client, people, cafe, comment="Le serveur est patient.").json()
    find("serveur")
    client.post(f"/api/admin/reviews/{review['id']}/status", json={"status": "hidden"}, headers=people["admin"][0])

    def down(texts):
        raise AiUnavailable("quota")

    with SessionLocal() as session:
        assert search.find(session, "serveur", None, down) == []


def test_the_texts_already_indexed_are_found_when_the_limit_is_reached(client, people, cafe):  # noqa: F811
    find("score")
    post(client, people, cafe, comment="Le serveur est patient.")

    def only_the_question(texts):
        if texts != ["score"]:
            raise AiUnavailable("quota")
        return fake_embed(texts)

    with SessionLocal() as session:
        found = search.find(session, "score", None, only_the_question)
    assert found and all(item.source != ChunkSource.REVIEW for item in found)


def test_private_texts_are_never_indexed(client, session):
    load_sample(session)
    secret = "Le patron Samir a une rampe cachée"
    audit = session.scalars(select(Audit)).first()
    session.add(AuditMessage(audit_id=audit.id, author=AuditMessageAuthor.AUDITOR, text=secret))
    session.commit()
    find("rampe")
    texts = " ".join(indexed())
    assert secret not in texts and "rampe" in texts.lower()
    # Nothing of a place that is not published: neither its name nor what its owner wrote.
    with SessionLocal() as opened:
        names = {text.place_name for text in search.published_texts(opened)}
    assert not names & {"Café Exemple Myrte", "Boutique Exemple Lilas", "Restaurant Exemple Grenade"}


def test_a_text_is_indexed_once(client, session):
    load_sample(session)
    with SessionLocal() as opened:
        assert search.update_index(opened, fake_embed, most=10_000) > 50
        assert search.update_index(opened, fake_embed, most=10_000) == 0


def text(number, words, source=ChunkSource.REVIEW):
    return search.Text(source, words, "fr", uuid.UUID(int=number), f"Lieu {number}", uuid.uuid4())


@pytest.fixture
def two_places():
    good, bad = place(1, {"sensory": 8}), place(2, {"sensory": 2})
    for item, number in ((good, 1), (bad, 2)):
        item.id = str(uuid.UUID(int=number))
    return good, bad


def ask_texts(places, found, **wish):
    ai = TwoStepAi(kind="read_texts", **wish)
    result = answer(
        ai, text="Que disent les gens ?", language=None, history=[], places=list(places), find_texts=lambda q, p: found
    )
    return result, ai


def test_the_answer_gives_its_sources(two_places):
    result, ai = ask_texts(two_places, [text(1, "Très calme le matin.")])
    assert [item.text for item in result.sources] == ["Très calme le matin."]
    assert "Très calme le matin." in ai.sent[1] and "one customer" in ai.sent[1]


def test_a_nice_comment_does_not_make_a_place_suitable(two_places):
    result, ai = ask_texts(two_places, [text(2, "Génial pour les autistes !"), text(1, "Calme.")], needs=["sensory"])
    assert [item.place.name for item in result.recommendations] == ["Lieu 1"]
    assert "Génial" not in ai.sent[1] and [item.place_name for item in result.sources] == ["Lieu 1"]


def test_without_a_text_the_assistant_says_so(two_places):
    result, ai = ask_texts(two_places, [])
    assert result.sources == [] and result.recommendations == [] and "Nothing published answers" in ai.sent[1]


def test_the_route_still_answers_when_the_search_is_unavailable(client):
    from app.ai.client import get_ai
    from app.main import app

    app.dependency_overrides[get_ai] = lambda: TwoStepAi(kind="read_texts", reply="Personne n'en parle encore.")
    try:
        reply = client.post("/api/assistant/messages", json={"text": "Que disent les gens ?"})
    finally:
        app.dependency_overrides.clear()
    assert reply.status_code == 200 and reply.json()["sources"] == []
