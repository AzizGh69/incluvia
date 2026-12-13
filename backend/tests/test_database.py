import pytest
from alembic import command
from sqlalchemy import func, inspect, select, text
from sqlalchemy.exc import IntegrityError, StatementError

from app.database import engine
from app.models import (
    Account,
    Audit,
    Base,
    Criterion,
    DocumentChunk,
    Establishment,
    Evidence,
    Request,
    Score,
)
from app.ontology.content import CRITERIA
from app.ontology.load import load_ontology
from tests.test_map import names, place


@pytest.fixture
def audit(session):
    owner = Account(email="owner@example.com", password_hash="x", role="business", display_name="Owner")
    auditor = Account(email="auditor@example.com", password_hash="x", role="admin", display_name="Auditor")
    session.add_all([owner, auditor])
    session.flush()
    place = Establishment(
        owner_id=owner.id,
        name="Test",
        category="cafe",
        address="Test",
        city="Tunis",
        position="POINT(10.18 36.80)",
    )
    session.add(place)
    session.flush()
    request = Request(establishment_id=place.id, type="opening")
    session.add(request)
    session.flush()
    audit = Audit(request_id=request.id, auditor_id=auditor.id)
    session.add(audit)
    session.flush()
    return audit


def test_migrations_create_every_table(database):
    tables = set(inspect(engine).get_table_names())
    assert set(Base.metadata.tables) <= tables
    with engine.connect() as connection:
        extensions = set(connection.scalars(text("SELECT extname FROM pg_extension")))
    assert {"postgis", "vector"} <= extensions


def test_migrations_match_the_models(database, alembic_config):
    command.check(alembic_config)


def test_ontology_links(session):
    criteria = session.scalars(select(Criterion)).all()
    links = {c.code: {link.need_code: link.is_confirmed for link in c.needs} for c in criteria}
    assert links == {
        "wheelchair_ramps": {"mobility": False},
        "table_height": {"mobility": False},
        "spacing": {"mobility": False, "vision": False},
        "toilet_passage": {"mobility": False},
        "sign_language": {"hearing": False},
        "written_communication": {"hearing": True},
        "visual_alerts": {"hearing": True},
        "braille_menu": {"vision": False},
        "ambiance": {},
        "animal_friendly": {"vision": False},
    }
    for criterion in criteria:
        assert "not_applicable" in {result.result_code for result in criterion.results}


def test_ontology_names(session):
    for table, key, count in (
        ("need_names", "need_code", 3),
        ("criterion_names", "criterion_code", 10),
        ("result_names", "result_code", 4),
    ):
        rows = session.execute(text(f"SELECT {key}, language, name, needs_review FROM {table}")).all()
        assert len(rows) == count * 3
        assert {row.language for row in rows} == {"fr", "en", "ar"}
        assert all(row.name for row in rows)
        assert all(row.needs_review == (row.language == "ar") for row in rows)


def test_ontology_can_be_loaded_again(session):
    load_ontology(session)
    assert session.scalar(select(func.count()).select_from(Criterion)) == len(CRITERIA)


def test_position_search_in_metres(session, audit):
    near = func.ST_DWithin(Establishment.position, text("'POINT(10.181 36.80)'::geography"), 200)
    far = func.ST_DWithin(Establishment.position, text("'POINT(10.28 36.80)'::geography"), 200)
    assert session.scalar(select(func.count()).where(near)) == 1
    assert session.scalar(select(func.count()).where(far)) == 0


def test_new_places_are_hidden(session, audit):
    assert session.scalars(select(Establishment)).one().visible_on_map is False


def test_scores_keep_both_values_for_each_need_and_overall(session, audit):
    for need in (None, "mobility", "vision", "hearing"):
        session.add(Score(audit_id=audit.id, need_code=need, suggested_value=6.5, confirmed_value=7))
    session.flush()
    assert session.scalar(select(func.count()).select_from(Score)) == 4


@pytest.mark.parametrize(
    "row",
    [
        lambda audit: Score(audit_id=audit.id, confirmed_value=10.5),
        lambda audit: Score(audit_id=audit.id, suggested_value=-1),
        lambda audit: Evidence(audit_id=audit.id, criterion_code="ambiance", result_code="unknown"),
        lambda audit: Account(email="OWNER@example.com", password_hash="x", role="user", display_name="Copy"),
        lambda audit: Account(email="other@example.com", password_hash="x", role="auditor", display_name="X"),
    ],
    ids=["score above 10", "score below 0", "result not allowed", "email used twice", "unknown role"],
)
def test_database_refuses_invalid_rows(session, audit, row):
    session.add(row(audit))
    with pytest.raises(StatementError):
        session.flush()


def test_only_one_overall_score(session, audit):
    session.add(Score(audit_id=audit.id, suggested_value=5))
    session.flush()
    session.add(Score(audit_id=audit.id, suggested_value=6))
    with pytest.raises(IntegrityError):
        session.flush()


def test_rejection_needs_a_reason(session, audit):
    request = session.get(Request, audit.request_id)
    request.status = "rejected"
    with pytest.raises(IntegrityError):
        session.flush()


def test_text_search_by_embedding(session):
    for name, vector in (("near", [1, 0, 0]), ("far", [0, 1, 0])):
        session.add(
            DocumentChunk(
                source_type="guidance", text=name, language="en", embedding=vector, embedding_model="test"
            )
        )
    session.flush()
    closest = select(DocumentChunk.text).order_by(DocumentChunk.embedding.cosine_distance([0.9, 0.1, 0]))
    assert session.scalars(closest).first() == "near"


def test_migrations_can_be_undone_and_run_again(database, alembic_config, session):
    session.close()
    engine.dispose()
    command.downgrade(alembic_config, "base")
    assert "accounts" not in inspect(engine).get_table_names()
    command.upgrade(alembic_config, "head")
    load_ontology(session)


def test_places_published_with_the_old_sensory_score_stay_on_the_map(client, people, alembic_config):
    """Migration 0004 (D-52). A place is shown only with one score for each area, so a leftover one would hide it."""
    place(client, people, "Café", 10.18, 36.80, criteria=(("ambiance", "met"), ("animal_friendly", "met")))
    before = client.get("/api/establishments").json()[0]["scores"]
    engine.dispose()
    command.downgrade(alembic_config, "0003")
    with engine.begin() as connection:
        for statement in (
            "INSERT INTO needs (code, position) VALUES ('sensory', 2)",
            "INSERT INTO need_names (need_code, language, name) VALUES ('sensory', 'fr', 'Sensoriel')",
            "INSERT INTO criterion_needs (criterion_code, need_code) VALUES ('ambiance', 'sensory'), ('animal_friendly', 'sensory')",
            "INSERT INTO scores (id, audit_id, need_code, suggested_value, confirmed_value)"
            " SELECT gen_random_uuid(), id, 'sensory', 6.5, 6.5 FROM audits",
        ):
            connection.execute(text(statement))
    assert names(client.get("/api/establishments")) == []  # What would happen without the migration.

    engine.dispose()
    command.upgrade(alembic_config, "head")

    (shown,) = client.get("/api/establishments").json()
    assert shown["scores"] == before and set(before) == {"overall", "mobility", "vision", "hearing"}
    criteria = client.get(f"/api/establishments/{shown['id']}").json()["criteria"]
    assert {c["criterion"]: c["needs"] for c in criteria} == {"ambiance": [], "animal_friendly": ["vision"]}
