"""Database tests run in a new, empty database that is deleted at the end.

They use the server from the settings (docker compose up -d --wait) and never touch the normal database.
If the server is not running, they fail: they are not skipped.
"""

import tempfile
import uuid
from pathlib import Path

import pytest
from alembic import command
from alembic.config import Config
from sqlalchemy import create_engine, make_url, text

from app.config import BACKEND_DIR, settings

# Must come before the other app imports, which connect using these settings.
server_url = settings.database_url
test_name = f"dauphine_ey_test_{uuid.uuid4().hex[:8]}"
settings.database_url = make_url(server_url).set(database=test_name).render_as_string(hide_password=False)
settings.gemini_api_key = settings.groq_api_key = settings.groq_api_key_2 = settings.groq_api_key_3 = None
settings.s3_bucket = ""
settings.image_scan = False  # The tests of the scan give the routes a fake one.
_images = tempfile.TemporaryDirectory(ignore_cleanup_errors=True)
settings.image_folder = Path(_images.name)
_speech = tempfile.TemporaryDirectory(ignore_cleanup_errors=True)
settings.speech_folder = Path(_speech.name)

from fastapi.testclient import TestClient  # noqa: E402

from tests.helpers import make_admin, make_association, sign_up  # noqa: E402

from app.database import SessionLocal, engine  # noqa: E402
from app.main import app  # noqa: E402
from app.accounts.routes import failed_logins_per_address, failed_logins_per_email, sign_ups_per_address  # noqa: E402
from app.ai import speech  # noqa: E402
from app.ai.routes import assistant_messages, readings, transcriptions  # noqa: E402
from app.ontology.load import load_ontology  # noqa: E402
from app.reviews.routes import report_attempts, review_attempts  # noqa: E402


def reset_limits():
    for limiter in (
        failed_logins_per_email, failed_logins_per_address, sign_ups_per_address, review_attempts, report_attempts,
        assistant_messages, transcriptions, readings,
    ):
        limiter.reset()
    speech.paused_until.clear()



@pytest.fixture(scope="session")
def alembic_config():
    config = Config(BACKEND_DIR / "alembic.ini")
    config.attributes["database_url"] = settings.database_url
    return config


@pytest.fixture(scope="session")
def database(alembic_config):
    """A migrated database with the ontology loaded."""
    server = create_engine(server_url, isolation_level="AUTOCOMMIT", connect_args={"connect_timeout": 3})
    with server.connect() as connection:
        connection.execute(text(f"CREATE DATABASE {test_name}"))
    try:
        command.upgrade(alembic_config, "head")
        with SessionLocal() as session:
            load_ontology(session)
        yield
    finally:
        engine.dispose()
        with server.connect() as connection:
            connection.execute(text(f"DROP DATABASE {test_name} WITH (FORCE)"))
        server.dispose()


@pytest.fixture
def session(database):
    """Changes made by a test are cancelled at the end of the test."""
    with SessionLocal() as session:
        yield session
        session.rollback()


@pytest.fixture
def client(database):
    """Routes commit their changes, so the tables are emptied after each test (the ontology stays)."""
    reset_limits()
    yield TestClient(app)
    with engine.begin() as connection:
        connection.execute(
            text(
                "TRUNCATE accounts, establishments, requests, audits, audit_messages, evidence, scores,"
                " reviews, promo_codes, chat_records CASCADE"
            )
        )


@pytest.fixture
def people(client):
    """A token and an account for each role, plus a second business."""
    admin = make_admin(client)
    return {
        "user": sign_up(client, "user"),
        "business": sign_up(client, "business"),
        "other": sign_up(client, "business"),
        "admin": admin,
        "association": make_association(client, admin[0]),
    }
