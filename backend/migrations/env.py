from logging.config import fileConfig

from alembic import context
from geoalchemy2 import alembic_helpers
from sqlalchemy import create_engine, pool

from app.config import settings
from app.models import Base

# Tests pass their own database address. Otherwise the one in the settings is used.
url = context.config.attributes.get("database_url", settings.database_url)

if "database_url" not in context.config.attributes:
    fileConfig(context.config.config_file_name)

with create_engine(url, poolclass=pool.NullPool).connect() as connection:
    context.configure(
        connection=connection,
        target_metadata=Base.metadata,
        include_object=alembic_helpers.include_object,
        render_item=alembic_helpers.render_item,
        process_revision_directives=alembic_helpers.writer,
    )
    with context.begin_transaction():
        context.run_migrations()
