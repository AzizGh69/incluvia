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

**Settings** are optional: everything above works without a `.env` file. To change one, copy `.env.example` to `.env`. Never commit `.env`. Outside local development (`ENVIRONMENT` is not `local`), set `JWT_SECRET` to a random value of 32 characters or more, or the API refuses to start.

**Stop the database** with `docker compose down`. Adding `-v` also deletes its data.

## Test

The database must be running. The tests use their own temporary database, so your data is not touched.

```powershell
.\.venv\Scripts\python -m pytest
```

The tests use a fake AI and never call a provider.

## The audit and the AI

Put the keys in `.env`: `GeminiApiKEy` for Gemini and `Groq` for Groq, written exactly like this. One is enough. Without any, the two AI routes answer 503 and a visit can be finished by hand.

**When a provider cannot answer** (D-32), the next one in `AI_PROVIDERS` is asked: after a quota error, a refused key, two invalid answers, a timeout or an outage. A provider with no quota left is then skipped for the time it asks for, or 5 minutes. If none answers, the route answers 503. The log names the provider, the model and the kind of error, never a key or a message.

**Longest wait:** about 51 seconds with the default settings, when both providers fail in the slowest way (30 for Gemini, 21 for Groq). Each further provider can add at most `AI_SECONDS_PER_PROVIDER`.

Steps of a visit, for an admin:

1. `POST /api/admin/requests/{id}/status` plans it, then `POST /api/admin/audits` starts it.
2. `POST /api/admin/audits/{id}/messages` for the conversation, or `PUT .../evidence/{criterion}` by hand.
3. `POST .../suggested-scores` ends the visit, even when the AI is unavailable.
4. `POST .../confirm` publishes. It needs the ten criteria and the five scores. `reasons` is optional and replaces texts of the AI.

| Setting | Use |
| --- | --- |
| `AI_PROVIDERS` | Order of the providers. Default: `gemini,groq` |
| `AI_SECONDS_PER_PROVIDER` | 30 seconds for all attempts at one provider |
| `AI_QUOTA_PAUSE_SECONDS` | 300 seconds without asking a provider again after a quota error, when it does not say how long |
| `GEMINI_MODEL`, `GROQ_MODEL` | Model names. Defaults: `gemini-3.8-flash` and `openai/gpt-oss-120b` (proposed, Q-02) |
| `GEMINI_TIMEOUT_SECONDS`, `GEMINI_ATTEMPTS` | 30 seconds for one attempt, 2 attempts |
| `GROQ_TIMEOUT_SECONDS`, `GROQ_ATTEMPTS` | 10 seconds for one attempt, 2 attempts |
| `ENV_FILE` | Path of another settings file. Useful in a git worktree, to use the `.env` of the main folder. Set it in the terminal, not in `.env` |

**Evaluate one model** with invented visits in the five languages. Each model is measured alone, without failover. This makes 21 real calls:

```powershell
.\.venv\Scripts\python scripts\evaluate_audit_ai.py --provider groq --model openai/gpt-oss-120b --pause 27
```

- `--only aeb-Latn aeb-Arab` runs some languages (`fr`, `en`, `ar`, `aeb-Arab`, `aeb-Latn`, `scores`). `--max-calls 5` stops after 5 calls.
- `--pause 27` keeps Groq under its limit of 8,000 tokens a minute. Gemini on a free key allows 20 requests a day.
- Answers are saved at once in `evaluations/audit_ai.jsonl`, which is committed. Run the same command again to continue: a visit already measured with the same instructions is not sent again.
- It stops at once on a quota error, and after two failures in a row.
- `--report` prints the tables without any call. Results and comparison: [docs/TUNISIAN.md](../docs/TUNISIAN.md).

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
| `app/ai` | `client.py` (the only file that calls Gemini and Groq, and that switches between them), `audit.py` (audit chatbot and scores), `guidance.py` (criteria, score levels, Tunisian words: to review), `privacy.py` (removes revealing sentences from AI text). Also the user assistant and voice, not built yet. Only `audits` uses it |
| `app/audits/service.py` | The steps of a visit. `publish` is the only function that makes something visible |
| `app/examples.py` | The example responses |
| `migrations` | Database versions |

**To build a route that answers 501:** replace `not_built(...)` with the logic, pass `built=True` to `documented(...)`, then export the contract.

**Privacy rule:** answers outside `/api/admin` must never contain the auditor, the audit messages or the visit time. Tests check the models. They cannot check text typed by an auditor, so notes and reasons must not mention them either. Text written by the AI is filtered.
