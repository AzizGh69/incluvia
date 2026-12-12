# Dauphine-Ey backend

The database, the API and, later, the AI. Built with FastAPI and PostgreSQL (PostGIS and pgvector).

## Building an interface? Start here

You do not need to run the backend. The API contract is in [openapi.json](openapi.json), with an example response for every route.

Start a fake API that answers with these examples (needs Node.js only, run from the repo root):

```powershell
npx -y @stoplight/prism-cli@5 mock backend/openapi.json --port 4010
```

Then call it, for example:

```powershell
Invoke-RestMethod http://localhost:4010/api/establishments
```

- The fake API checks logins: send any token on routes marked with a lock, such as `Authorization: Bearer test`.
- To get an error instead of the normal answer, add the header `Prefer: code=404`.
- TypeScript types can be generated: `npx -y openapi-typescript backend/openapi.json -o api.d.ts`.
- Chat messages and the five map actions are under `POST /api/assistant/messages`. The audit chat is under `POST /api/admin/audits/{audit_id}/messages`.

Built: login and roles, business establishments and requests, the admin request routes, the map search and place details. Roles are checked on every protected route, built or not: 401 without a valid token, 403 for another role. Failed logins are limited (5 per email and address, 30 per address, in 15 minutes), counted in memory by one process.

On the real API, a route that is not built yet answers **501** with the code `not_built`.

## Run the backend

Needs Python 3.12 or newer and Docker Desktop, started. Run these in PowerShell, from the `backend` folder.

First time only:

```powershell
python -m venv .venv
```

```powershell
.\.venv\Scripts\python -m pip install -r requirements-dev.txt
```

Start the database. The first start builds the image and takes a few minutes:

```powershell
docker compose up -d --wait
```

Create or update the tables, then load the needs and criteria. Both can be run again safely:

```powershell
.\.venv\Scripts\python -m alembic upgrade head
```

```powershell
.\.venv\Scripts\python -m app.ontology.load
```

Start the API:

```powershell
.\.venv\Scripts\python -m uvicorn app.main:app --reload --port 8000
```

- Documentation: http://localhost:8000/api/docs
- Health check: http://localhost:8000/api/health

Create an admin account (no route does it). The password is typed twice and not displayed:

```powershell
.\.venv\Scripts\python -m app.create_admin --email you@example.com --name "Your name"
```

**Settings** are optional: everything above works without a `.env` file. To change one, copy `.env.example` to `.env`. Never commit `.env`. Outside local development (`ENVIRONMENT` is not `local`), set `JWT_SECRET` to a random value of 32 characters or more, or the API refuses to start.

**Stop the database** with `docker compose down`. Adding `-v` also deletes its data.

## Test

The database must be running. The tests use their own temporary database, so your data is not touched.

```powershell
.\.venv\Scripts\python -m pytest
```

## Change the API or the database

After changing a route or a model of the API, regenerate the contract and commit it. A test fails if you forget:

```powershell
.\.venv\Scripts\python -m app.export_openapi
```

After changing a table, create a migration, read it, then apply it:

```powershell
.\.venv\Scripts\python -m alembic revision --autogenerate --rev-id 0002 -m "what changed"
```

Alembic does not notice changes to the list of values of a text column (`app/enums.py`). Write those by hand.

To change the needs, the criteria or their names, edit `app/ontology/content.py` and load it again.

## Where things are

| Folder | Content |
| --- | --- |
| `app/accounts`, `establishments`, `requests`, `audits`, `reviews`, `promo_codes` | One module per area: `models.py` (tables), `schemas.py` (API), `routes.py` |
| `app/ontology` | Needs, criteria and allowed results, with their content |
| `app/ai` | User assistant, voice and the table for AI search. No other module imports it, except `main.py` and `models.py` |
| `app/examples.py` | The example responses |
| `migrations` | Database versions |

**To build a route that answers 501:** replace `not_built(...)` with the logic, pass `built=True` to `documented(...)`, then export the contract.

**Privacy rule:** answers outside `/api/admin` must never contain the auditor, the audit messages or the visit time. Tests check the models. They cannot check text typed by an auditor, so notes and reasons must not mention them either.
