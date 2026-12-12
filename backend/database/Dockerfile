# PostgreSQL 17 with PostGIS and pgvector.
FROM postgres:17-bookworm
# The server is upgraded in the same step, because PostGIS does not load
# on an older minor version than the one it was built for.
RUN apt-get update \
    && apt-get install -y --no-install-recommends \
        postgresql-17 postgresql-17-postgis-3 postgresql-17-pgvector \
    && rm -rf /var/lib/apt/lists/*
