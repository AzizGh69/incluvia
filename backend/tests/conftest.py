"""Database tests run in a new, empty database that is deleted at the end.

They use the server from the settings (docker compose up -d --wait) and never touch the normal database.
If the server is not running, they fail: they are not skipped.
"""

import uuid

import pytest
from alembic import command
from alembic.config import Config
from sqlalchemy import create_engine, make_url, text

from app.config import BACKEND_DIR, settings

# Must come before the other app imports, which connect using these settings.
server_url = settings.database_url
test_name = f"dauphine_ey_test_{uuid.uuid4().hex[:8]}"
settings.database_url = make_url(server_url).set(database=test_name).render_as_string(hide_password=False)
settings.gemini_api_key = None

from fastapi.testclient import TestClient  # noqa: E402

from app.database import SessionLocal, engine  # noqa: E402
from app.main import app  # noqa: E402
from app.ontology.load import load_ontology  # noqa: E402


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
def client():
    return TestClient(app)
