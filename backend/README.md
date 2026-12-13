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

Built: login and roles, business establishments and requests, the admin request routes, the map search and place details, the audit (conversation, evidence, scores, confirmation) the business report, and reviews with their images. Roles are checked on every protected route, built or not: 401 without a valid token, 403 for another role. Failed logins are limited (5 per email and address, 30 per address, in 15 minutes), counted in memory by one process: with several processes each counts alone. The address is the one of the connection. Behind a hosting proxy, set `TRUSTED_PROXY_HOPS`.

On the real API, a route that is not built yet answers **501** with the code `not_built`.

## Run the backend

`python run.py`, from the root of the repo, does all of this and starts the apps too. Step by step:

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

- 39 places are published and appear on the map, in Tunis, Ariana, Ben Arous, the northern suburbs (La Marsa, Gammarth, Sidi Bou Said) and the southern ones (Mégrine, Radès, Ezzahra, Hammam Lif). Four others do not: a visit is planned, a visit is finished, a request is pending, and one is rejected.
- Sample accounts end with `@sample.example`. Their password is random and nobody knows it. To log in to them locally, add `--set-password` and type a password (it is not displayed):

```powershell
.\.venv\Scripts\python -m app.sample.load --set-password
```

- Or, for a demo, add `--easy-logins`: the accounts `user` (it replaces `yasmine`), `business` (it replaces `owner-cafe-jasmin`), `association` and `admin`, whose password is the same word. Anyone can guess them.
- `--if-missing` adds only the places that are new in `places.json`, and leaves the others as they are. `python run.py` does this at each start.
- Remove only the sample data (anything else is left alone):

```powershell
.\.venv\Scripts\python -m app.sample.load --remove
```

- The command refuses to run when `ENVIRONMENT` is not `local`, unless you add `--allow-non-local`. It refuses to remove sample places that have a real review or promo code.
- **Accounts for a demo**, all with the password you typed:

  | Email | App | Shows |
  |---|---|---|
  | `admin@sample.example` | Admin | Requests to answer, a finished visit to publish, a reported review |
  | `association@sample.example` | Admin | Its visits: one to start, one finished |
  | `owner-cafe-jasmin@sample.example` | Business | Three places: published, asking for a new visit, waiting |
  | `yasmine@sample.example`, `karim@…`, `salma@…`, `sami@…` | User | Accounts that wrote reviews |

- **Three stories**, each with a suitable place and a popular one that has a serious barrier: a wheelchair user looking for a restaurant (Basilic, Olivier), someone who wants a calm café (Amande, Jasmin), a deaf person looking for staff who sign (Mosaïque, Populaires).
- Loading again puts the sample places back as at the start. Reviews written in the app stay.
- After loading, fill the search of the assistant, so that the first question does not wait: `.\.venv\Scripts\python -m app.ai.search`.
- **Format:** `app/sample/places.json`. Each place has `key`, `name` (keep "Exemple"), `category`, `city` (one of `CITY_CENTRES` in `app/sample/load.py`), an invented `address`, `description`, `longitude` and `latitude` (within 6 km of the city), `status` (`published`, `visited`, `visit_planned`, `pending` or `rejected`) and `request_message`. A `rejected` place has a `rejection_reason`. A `published` or `visited` place also has `criteria` (all ten, each with `result`, `note` and optional `details`) and `scores` (`overall`, `mobility`, `vision` and `hearing`, each with `value` out of 10 and `reason`). The results and levels are described in `app/ai/guidance.py`. Notes and reasons describe the place only. A `published` place can also have `reviews` (`author`, `stars`, `comment`, `days_ago`), an `update_request`, a `promo_code` and an `owner` (key of the place whose account owns it).
- Phone numbers are not allowed. The command checks the file before it writes anything.

**Settings** are optional: everything above works without a `.env` file. To change one, copy `.env.example` to `.env`. Never commit `.env`. Outside local development (`ENVIRONMENT` is not `local`), the API refuses to start unless `JWT_SECRET` is a random value of 32 characters or more, `CORS_ORIGINS` is set without `*`, and `DATABASE_URL` has a password other than the local one.

**Stop the database** with `docker compose down`. Adding `-v` also deletes its data.

## Test

The database must be running. The tests use their own temporary database, so your data is not touched.

```powershell
.\.venv\Scripts\python -m pytest
```

The tests use a fake AI and never call a provider.

## Hosting

`Dockerfile` builds the API alone, without tests or development tools, and runs it as a user without rights. Migrations are a separate step. The comparison of hosting options and the steps to deploy are in [docs/HOSTING.md](../docs/HOSTING.md). The demo is online with option D of that document.

## Checks on each pull request

GitHub runs these on every pull request and on every push to `main` (`.github/workflows/checks.yml`):

| Check | What fails it |
| --- | --- |
| Backend | A migration or a test that fails, or an `openapi.json` that is out of date |
| Frontend | `npm ci`, the type check or the build of an app or package |
| No secrets in files | A committed `.env` file, or something that looks like an API key or a private key |

No secret is needed and the AI is never called. To run the last check before pushing, from the repo root:

```powershell
python .github/scripts/check_secrets.py
```

It reads the current files, not the Git history. A key that was pushed must be replaced, even after it is removed.

## The audit and the AI

Put the keys in `.env`: `GeminiApiKEy` for Gemini and `Groq` for Groq, written exactly like this. One is enough. `Groq2` and `Groq3` can hold more Groq keys, and `dauph5` and `dauph6` more Gemini keys for the voice. Without any, the AI routes answer 503 and a visit can be finished by hand.

**When a provider cannot answer** (D-36), the next one in `AI_PROVIDERS` is asked: after a quota error, a refused key, two invalid answers, a timeout or an outage. A provider with no quota left is then skipped for the time it asks for, or 5 minutes. If none answers, the route answers 503. The log names the provider, the model and the kind of error, never a key or a message.

**Several Groq keys:** the next one is asked only after a quota error or a refused key, not after a timeout, so the longest wait stays the same. Each key has its own pause. Groq counts its limits per organization, so keys of the same organization add nothing.

**Several Gemini keys:** only for listening and reading aloud. The next key is asked for the same model and the same voice, never a cheaper model (D-53). Google counts its limits per project: 10 readings a day for free on 2026-12-13.

**Longest wait:** about 72 seconds for one answer with the default settings, when the three models fail in the slowest way (21 for each Groq model, 30 for Gemini). The assistant asks twice. In practice an answer takes 1 to 3 seconds.

Steps of a visit, for an admin:

1. `POST /api/admin/requests/{id}/status` plans it, then `POST /api/admin/audits` starts it.
2. `POST /api/admin/audits/{id}/messages` for the conversation, or `PUT .../evidence/{criterion}` by hand.
3. `POST .../suggested-scores` ends the visit, even when the AI is unavailable.
4. `POST .../confirm` publishes. It needs the ten criteria and the four scores. `reasons` is optional and replaces texts of the AI.

| Setting | Use |
| --- | --- |
| `AI_RELAY_URL`, `AI_RELAY_KEY` | Use the AI keys kept on Cloudflare instead of keys in `.env` (`scripts/online_ai.js`) |
| `GEMINI_LITE_MODEL` | The backup asked second, with its own free limit. Default: `gemini-3.5-flash-lite` |
| `IMAGE_SCAN` | Looks at each review picture before it is published. Cannot be turned off online |
| `AI_PROVIDERS` | Order of the providers. Default: `groq,gemini-lite,groq-second,gemini` |
| `AI_SECONDS_PER_PROVIDER` | 30 seconds for all attempts at one provider |
| `AI_QUOTA_PAUSE_SECONDS` | 300 seconds without asking a provider again after a quota error, when it does not say how long |
| `GEMINI_MODEL`, `GROQ_MODEL` | Model names. Defaults: `gemini-3.8-flash` and `openai/gpt-oss-120b` (proposed, Q-02) |
| `GROQ_SECOND_MODEL` | Asked when the first Groq model has no quota left. Each model has its own limit, with the same keys. Default: `qwen/qwen3.8-27b` |
| `GEMINI_LISTENING_MODEL` | Speech to text. Default: `gemini-transcribe-1` |
| `GEMINI_SPEAKING_MODEL` | Text to speech. Default: `gemini-3.8-flash-tts` |
| `GEMINI_VOICE` | Name of the voice. Default: `Leda`, a young woman |
| `SPEECH_FOLDER`, `SPEECH_FILES_KEPT` | Where the audio of the answers is kept, and how many files. Default: `data/speech`, 500 |
| `GEMINI_TIMEOUT_SECONDS`, `GEMINI_ATTEMPTS` | 30 seconds for one attempt, 2 attempts |
| `GROQ_TIMEOUT_SECONDS`, `GROQ_ATTEMPTS` | 10 seconds for one attempt, 2 attempts |
| `ENV_FILE` | Path of another settings file. Useful in a git worktree, to use the `.env` of the main folder. Set it in the terminal, not in `.env` |

**The user assistant** (`app/ai/assistant.py`) works in three steps: the AI says what the person wants, our code chooses the places from the confirmed scores, and the AI writes the sentence from the facts of these places. On the free plan, about five messages in a row are answered by Groq before Gemini is needed (measured on 2026-12-12).

**Test the Tunisian messages** of a native speaker, with about 20 real calls: `python scripts/evaluate_tunisian.py --provider groq --pause 30`. Results are added to `evaluations/tunisian.jsonl`.

**Evaluate one model** with invented visits in the five languages. Each model is measured alone, without failover. This makes 21 real calls:

```powershell
.\.venv\Scripts\python scripts\evaluate_audit_ai.py --provider groq --model openai/gpt-oss-120b --pause 27
```

- `--only aeb-Latn aeb-Arab` runs some languages (`fr`, `en`, `ar`, `aeb-Arab`, `aeb-Latn`, `scores`). `--max-calls 5` stops after 5 calls.
- `--pause 27` keeps Groq under its limit of 8,000 tokens a minute. Gemini on a free key allows 20 requests a day.
- Answers are saved at once in `evaluations/audit_ai.jsonl`, which is committed. Run the same command again to continue: a visit already measured with the same instructions is not sent again.
- It stops at once on a quota error, and after two failures in a row.
- `--report` prints the tables without any call. Results and comparison: [docs/TUNISIAN.md](../docs/TUNISIAN.md).

## Reviews and images

- `POST /api/establishments/{id}/reviews` is a form: `stars`, optional `comment` and `image`. The review is visible at once if the filter accepts it.
- A logged-in user can report a review (`.../reviews/{review_id}/reports`). An admin reads the reports at `GET /api/admin/reviews` and hides or keeps the review with `POST /api/admin/reviews/{id}/status`. A hidden review disappears everywhere except for admins, with its image and its stars.
- **Images:** JPEG, PNG or WebP, 10 MB at most. The picture is drawn again as a new JPEG of 1600 pixels at most, so the position, the device and everything else in the file are gone. Its name is random.
- `image_url` is a path: add the address of the API in front of it. For admins, the image needs the login token.
- Limits: 10 reviews in 24 hours for an account, 30 attempts and 20 reports an hour.
- **Storage:** `data/images` locally (not in Git), an S3-compatible bucket online with the `S3_*` settings.

## The bad-word filter

`app/moderation` decides if a review comment is accepted (D-10). It uses rules and word lists only: no AI, no key, no network, so it is fast, free, private and works when the AI is down.

```python
from app.moderation import check_comment, ensure_comment_allowed

verdict = check_comment("some comment")
verdict.accepted  # True or False
verdict.refusals  # parts to show the user: start, end (in the original text), text, category, language
ensure_comment_allowed(comment)  # raises the 422 `bad_words` error of the contract
```

The review route calls `ensure_comment_allowed` before saving. Positions count Python characters; a browser counts UTF-16 units, so convert before highlighting.

**Change the word lists.** They are in `app/moderation/words/`, one file per language: `fr.txt`, `en.txt`, `ar.txt`, `aeb-arab.txt` (Tunisian, Arabic letters) and `aeb-latn.txt` (Tunisian, Latin letters). The Arabic and Tunisian files are *Proposed*: no native speaker has read them. What they must check is in `words/REVIEW.md`.

- One word or phrase per line, under a category: `[insult]`, `[sexual]`, `[hate]`, `[threat]`. Text after `#` is a comment. Write a word once, in any usual spelling: capitals, accents, Arabic diacritics and letter variants, repeated letters, separators between letters and digits used as letters (`3 7 9 5 8 2` in arabizi, `0 1 3 4 @ $ !` as leetspeak) are handled by the code, and so are the usual endings and prefixes.
- A line starting with `=` matches only that exact spelling. Words of one or two letters always do.
- **Never put an ordinary word alone in a category.** A word that is also needed in reviews (dog, blind, deaf, autistic, wheelchair, disabled) goes under `[context:GROUP]` and is refused only after an insulting frame listed under `[frames]` or `[frames:GROUP]` ("espèce de", "يا", "you stupid"). Groups: `insult`, `animal`, `hate`, `disability`, `plain`. Frames apply to the context words of their own language only (the Latin-letter Tunisian list also accepts French and English frames).
- `[allow]` lists words that must never be refused although they look like a listed word.
- After a change, run the tests. They check every word of the lists and two test sets: `tests/moderation_heldout.py` (written before the lists; do not tune the lists on it) and `tests/moderation_tuning.py` (add new cases here).

To see how the filter does on the downloaded public comments (`python backend/scripts/fetch_tunisian_corpus.py download`), without copying any of them:

```powershell
.\.venv\Scripts\python scripts\measure_moderation.py --top 40
```

Add `--show 30` to read a sample of refused and accepted lines on your screen. These are an estimate only: no native speaker has read them. Never commit corpus texts.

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
| `app/ai` | `client.py` (the only file that calls Gemini and Groq, and that switches between them), `audit.py` (audit chatbot and scores), `guidance.py` (criteria, score levels, Tunisian words: to review), `privacy.py` (removes revealing sentences from AI text). `assistant.py` (user assistant), `speech.py` (listening and reading aloud, with Gemini) |
| `app/audits/service.py` | The steps of a visit. `publish` is the only function that makes something visible |
| `app/moderation` | The bad-word filter and its word lists (`words/`). Used by the review route |
| `app/images` | `clean.py` (makes an image safe), `storage.py` (local folder or S3) |
| `app/body_limit.py` | Refuses a request larger than 11 MB before it is read |
| `app/examples.py` | The example responses |
| `migrations` | Database versions |

**To build a route that answers 501:** replace `not_built(...)` with the logic, pass `built=True` to `documented(...)`, then export the contract.

**Privacy rule:** answers outside `/api/admin` must never contain the auditor, the audit messages or the visit time. Tests check the models. They cannot check text typed by an auditor, so notes and reasons must not mention them either. Text written by the AI is filtered.
