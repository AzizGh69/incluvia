# The API for hosting. Build from the repository root: docker build -t dauphine-ey-api backend
# The database has its own image (database/Dockerfile) and is only for local use and the tests.
FROM python:3.13-slim-bookworm

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1 \
    ENVIRONMENT=production

WORKDIR /srv

COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt

COPY alembic.ini ./
COPY app ./app
COPY migrations ./migrations

RUN useradd --system --uid 10001 --no-create-home api
USER api

EXPOSE 8000

# Migrations are not run here. Run them as a separate step: python -m alembic upgrade head
# One process: the login limit is counted in memory. Hosting services give the port in PORT.
# --no-proxy-headers: only TRUSTED_PROXY_HOPS decides whether X-Forwarded-For is believed.
CMD ["sh", "-c", "exec uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000} --workers 1 --no-proxy-headers --no-server-header"]
