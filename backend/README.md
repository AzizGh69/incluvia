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

Built: login and roles, business establishments and requests, the admin request routes, the map search and place details, the audit (conversation, evidence, scores, confirmation) and the business report. Roles are checked on every protected route, built or not: 401 without a valid token, 403 for another role. Failed logins are limited (5 per email and address, 30 per address, in 15 minutes), counted in memory by one process.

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

Load the **sample places** so the map and the interfaces have something to show. They are fictional (every name contains "Exemple") and can be run again safely:

```powershell
.\.venv\Scripts\python -m app.sample.load
```

- Nine places are published and appear on the map. One visit is planned, one request is pending and one is rejected: they do not appear on the map.
- Sample accounts end with `@sample.example`. Their password is random and nobody knows it. To log in to the sample business and admin accounts locally, add `--set-password` and type a password (it is not displayed):

```powershell
.\.venv\Scripts\python -m app.sample.load --set-password
```

- Remove only the sample data (anything else is left alone):

```powershell
.\.venv\Scripts\python -m app.sample.load --remove
```

- The command refuses to run when `ENVIRONMENT` is not `local`, unless you add `--allow-non-local`. It refuses to remove sample places that have a real review or promo code.
- **Format:** `app/sample/places.json`. Each place has `key`, `name` (keep "Exemple"), `category` (`cafe`, `restaurant`, `shop` or `museum`), `city` (`Tunis`, `Ariana` or `Ben Arous`), an invented `address`, `description`, `longitude` and `latitude` (within 6 km of the city), `status` (`published`, `visit_planned`, `pending` or `rejected`) and `request_message`. A `rejected` place has a `rejection_reason`. A `published` place also has `criteria` (all ten, each with `result`, `note` and optional `details`) and `scores` (`overall`, `mobility`, `sensory`, `vision` and `hearing`, each with `value` out of 10 and `reason`). The results and levels are described in `app/ai/guidance.py`. Notes and reasons describe the place only.
- Phone numbers are not allowed. The command checks the file before it writes anything.

**Settings** are optional: everything above works without a `.env` file. To change one, copy `.env.example` to `.env`. Never commit `.env`. Outside local development (`ENVIRONMENT` is not `local`), set `JWT_SECRET` to a random value of 32 characters or more, or the API refuses to start.

**Stop the database** with `docker compose down`. Adding `-v` also deletes its data.

## Test

The database must be running. The tests use their own temporary database, so your data is not touched.

```powershell
.\.venv\Scripts\python -m pytest
```

The tests use a fake AI and never call Gemini.

## The audit and the AI

Put the Gemini key in `.env` under `GeminiApiKEy`. Without it, the two AI routes answer 503 and a visit can be finished by hand.

Steps of a visit, for an admin:

1. `POST /api/admin/requests/{id}/status` plans it, then `POST /api/admin/audits` starts it.
2. `POST /api/admin/audits/{id}/messages` for the conversation, or `PUT .../evidence/{criterion}` by hand.
3. `POST .../suggested-scores` ends the visit, even when the AI is unavailable.
4. `POST .../confirm` publishes. It needs the ten criteria and the five scores. `reasons` is optional and replaces texts of the AI.

| Setting | Use |
| --- | --- |
| `GEMINI_MODEL` | Model name. Default: `gemini-3.8-flash` (proposed, Q-02) |
| `GEMINI_TIMEOUT_SECONDS`, `GEMINI_ATTEMPTS` | 30 seconds for one attempt, 2 attempts |
| `ENV_FILE` | Path of another settings file. Useful in a git worktree, to use the `.env` of the main folder. Set it in the terminal, not in `.env` |

**Evaluate the AI** with invented visits in the five languages. This makes 21 real calls. A free-tier key allows only 20 a day for the default model, so run it in parts:

```powershell
.\.venv\Scripts\python scripts\evaluate_audit_ai.py
```

Add `--only aeb-Latn` (or `fr`, `en`, `ar`, `aeb-Arab`, `scores`) to run one part. The script stops after two failures in a row.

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
| `app/ai` | `client.py` (the only file that calls Gemini), `audit.py` (audit chatbot and scores), `guidance.py` (criteria, score levels, Tunisian words: to review), `privacy.py` (removes revealing sentences from AI text). Also the user assistant and voice, not built yet. Only `audits` uses it |
| `app/audits/service.py` | The steps of a visit. `publish` is the only function that makes something visible |
| `app/examples.py` | The example responses |
| `migrations` | Database versions |

**To build a route that answers 501:** replace `not_built(...)` with the logic, pass `built=True` to `documented(...)`, then export the contract.

**Privacy rule:** answers outside `/api/admin` must never contain the auditor, the audit messages or the visit time. Tests check the models. They cannot check text typed by an auditor, so notes and reasons must not mention them either. Text written by the AI is filtered.
