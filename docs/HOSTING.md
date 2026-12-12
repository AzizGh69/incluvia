# Hosting the API

**Status:** the demo runs with option D, below. No option is chosen for a real launch (Q-02). Prices and limits below were read on the providers' official pages on 2026-12-12. Check them again before signing up.

**The need:** a demo for a few people, by a student team. The API runs from `backend/Dockerfile`. The database must be PostgreSQL with both PostGIS and pgvector.

## Comparison

| | A. Render + Neon (recommended) | B. Render only, paid | C. Azure for Students |
| --- | --- | --- | --- |
| API | Render free web service (512 MB) | Render web service | Azure Container Apps |
| Database | Neon free | Render Postgres | Azure PostgreSQL, Burstable B1ms |
| PostGIS and pgvector | Both listed | Both listed | Both listed |
| Price | $0 | $7 + $6 = $13 a month, plus storage ($0.30 per GB) | $0 within the student offer: $100 credit for 12 months, and 750 hours a month of B1ms with 32 GB for 12 months |
| Sleep | API after 15 minutes without requests, about 1 minute to wake. Database after 5 minutes, wakes in under a second | None | API can scale to zero |
| Other limits | 750 hours a month, no shell, no step before a deployment. Database: 1 GB, 100 compute hours a month | None that matter for the demo | Price after the free amounts not read. The API image must be stored in a registry, not priced here |
| Region | Frankfurt (both) | Frankfurt | Choose a European region |
| Payment card | Neon: not needed. Render: not stated on its pages | Needed | Not needed. Full-time university students only |
| Secrets | Environment variables in the dashboard | Same | Container Apps secrets |
| Work to set it up | Low | Low | Higher |

**Not retained:**

- **Render free database:** it expires 30 days after creation and has no backup.
- **Supabase free:** the project is paused after a week without activity, and the pages read did not confirm PostGIS and pgvector.
- **Railway:** its pricing page did not confirm PostgreSQL with both extensions.
- **A small server (Hetzner, from about €5.49 a month without tax):** full control, but the team would have to secure and update it.

**Data location:** none of these options stores data in Tunisia. Use sample data for the demo.

## Recommendation

**Option A.** It costs nothing, needs little work and both parts run in Frankfurt. Its weak point is the wake-up time. For the demo, either open the API a few minutes before, or move the Render service to the $7 instance for that week only: it is billed by the second, so about $2.

Choose C instead if a team member has the student offer and wants no sleeping API.

The AI is billed separately by Google (Q-02) and is not included here.

## Settings of the hosted API

Type these in the hosting dashboard. Never write them in a file of the repository.

| Variable | Value |
| --- | --- |
| `ENVIRONMENT` | `production` (already set in the image) |
| `DATABASE_URL` | The connection string of the database. `postgresql://` is accepted |
| `JWT_SECRET` | A new random value: `python -c "import secrets; print(secrets.token_urlsafe(48))"` |
| `CORS_ORIGINS` | The addresses of the hosted interfaces, separated by commas. No `*` |
| `TRUSTED_PROXY_HOPS` | Start with `1`, then check it (below) |
| `S3_BUCKET`, `S3_ENDPOINT`, `S3_REGION`, `S3_ACCESS_KEY`, `S3_SECRET_KEY` | Storage of the review images, in any S3-compatible service (not chosen yet). Keep the bucket **private**: the API checks each image before giving it. Without it, posting an image answers 503 and the rest works |
| `GeminiApiKEy` | Optional: without it, only the AI routes answer 503 |

The API refuses to start if the secret is missing or short, if the web origins are not set or contain `*`, or if the database password is missing or is the local one. The error does not print the values.

## Deploy option A

You create the accounts and type the secrets yourself.

1. **Database.** Create a Neon account and a project: PostgreSQL 17, region Frankfurt (`aws-eu-central-1`). In the Console, press **Connect**, turn **Connection pooling** off and copy the string.
2. **Tables.** On your computer, in the `backend` folder, set the address for this terminal only. PowerShell asks for it, so it is not saved in the command history:

   ```powershell
   $env:DATABASE_URL = Read-Host "Database URL"
   ```

   Then run the migrations, load the needs and criteria, and create the first admin:

   ```powershell
   .\.venv\Scripts\python -m alembic upgrade head
   ```

   ```powershell
   .\.venv\Scripts\python -m app.ontology.load
   ```

   ```powershell
   .\.venv\Scripts\python -m app.create_admin --email you@example.com --name "Your name"
   ```

   For the demo places, add `.\.venv\Scripts\python -m app.sample.load`. Close the terminal afterwards.
3. **API.** Create a Render account and give it access to the repository. New > Web Service > the repository, then: language **Docker**, root directory `backend`, region **Frankfurt**, instance **Free**. Add the variables of the table above, then deploy.
4. **Check.** `https://<your service>.onrender.com/api/health` must answer `"status": "ok"`. Then check the proxy setting.
5. **Interfaces.** Put their hosted addresses in `CORS_ORIGINS`. Hosting them is not covered here.

**For each later change of the database:** run step 2's migration before merging the code that needs it, because the free plan has no step before a deployment.

## Option D: the API on your own computer (in use for the demo)

The three apps and the landing page are on Cloudflare Pages, with fixed addresses. The API and the database stay on a computer, behind a Cloudflare tunnel. It is free, but it stops when that computer is off, asleep (lid closed) or without network.

| App | Address |
| --- | --- |
| Landing page | https://incluvia.pages.dev |
| User | https://incluvia-map.pages.dev |
| Admin and associations | https://incluvia-admin.pages.dev |
| Business | https://incluvia-business.pages.dev |

**The map moved (D-50).** It used to be at `incluvia.pages.dev`. This applies from the next `publish`. Before the first one, check that the name `incluvia-map` is free: Cloudflare adds letters to a name that is taken, and the links would then be wrong. Old links to a place, the login or the sign-up page lead to the map. A link to the list view opens the landing page. People who installed the map app must install it again from its new address.

Each site answers `/api/...` itself and passes the call to the tunnel (`backend/scripts/online_api.js`). The address of the tunnel changes at each start: the script writes the new one in a Cloudflare store (`incluvia-link`), so the sites never need to be built again for that. It can take a minute.

It uses its own database and random passwords, kept in `backend/.env.online` (never in Git). Development data cannot be reached. It needs Docker, Node.js, `cloudflared`, and `npx wrangler login` once. In `backend`:

| Command | Use |
| --- | --- |
| `.\.venv\Scripts\python scripts/online.py setup` | Once: the database, the sample data and the passwords |
| `.\.venv\Scripts\python scripts/online.py logins` | For the demo: the accounts `user`, `business`, `association` and `admin`, whose password is their name. Anyone can guess them: only with sample data, and to be changed after the demo |
| `.\.venv\Scripts\python scripts/online.py keys` | Sends the AI keys of `.env` to Cloudflare. Only the owner of the keys runs it, then starts the API again |
| `.\.venv\Scripts\python scripts/online.py publish` | After each change of an app: builds and sends the four sites |
| `.\.venv\Scripts\python scripts/online.py start` | Starts the API and its tunnel, checks them every 10 seconds and restarts what stops. Leave it open |
| `.\.venv\Scripts\python scripts/online.py health` | Says whether each part works, also seen from the internet |

**AI keys.** `incluvia-ai.pages.dev` holds them as encrypted secrets, which nobody can read back, and passes the calls on to Groq and Gemini (`backend/scripts/online_ai.js`). The computers only have an access key, `AI_RELAY_KEY` in `.env.online`. To let a teammate use the AI, send them `AI_RELAY_URL` and `AI_RELAY_KEY` in private, and nothing else from that file. Everyone then shares the same free limits. To stop someone, delete the `AI_RELAY_KEY` line, run `keys` again, and send the new one to the others.

Limits on logins count each visitor alone: the sites give the address of the visitor with a secret key (`PROXY_KEY`), and an invented address is ignored (checked online).

## Check the proxy setting

Behind a proxy, `TRUSTED_PROXY_HOPS` must equal the number of proxies that add an address to `X-Forwarded-For`. Render does not document it, so test it once deployed. Azure Container Apps documents that only the rightmost address is its own: use `1`.

1. From a computer, send 31 failed logins, each with another email and an invented `X-Forwarded-For` header:

   ```powershell
   1..31 | ForEach-Object { "{`"email`":`"test$_@example.com`",`"password`":`"wrong-password`"}" | curl.exe -s -o NUL -w "%{http_code} " -H "Content-Type: application/json" -H "X-Forwarded-For: 198.51.100.$_" -d "@-" https://<your service>.onrender.com/api/auth/login }
   ```

   The last one must answer `429`. If all answer `401`, the invented address is believed: lower the number.
2. Within 15 minutes, try one wrong login from another network, such as a phone on mobile data. It must answer `401`. A `429` means everyone shares one address: raise the number by one and repeat.

## Keep in mind

- **One process.** Failed logins and sign-ups are counted in memory. With several processes or instances, each counts alone, so the limits are multiplied. A restart, including waking from sleep, resets them. The image starts one process: keep one instance, or move the counts to a shared store first.
- **Do not ping the API to keep it awake.** It would keep the database awake too and use up its free hours.
- **Files.** The free web service loses its files at each restart. Review images therefore need the `S3_*` variables: without them, the hosted API refuses images instead of losing them.
- **Memory.** Images are read one at a time, and very large ones are refused. On the tested files (48 megapixels in JPEG, 12 in PNG and WebP) this took about 190 MB at most, beside the rest of the API.

## Build and run the image locally

From the repository root:

```powershell
docker build -t dauphine-ey-api backend
```

It needs the variables of the table above. Migrations are a separate step, for example `docker run --rm <variables> dauphine-ey-api python -m alembic upgrade head`.

## Sources

- Render: [pricing](https://render.com/pricing), [free plan](https://render.com/docs/free), [extensions](https://render.com/docs/postgresql-extensions), [regions](https://render.com/docs/regions), [variables](https://render.com/docs/configure-environment-variables), [Docker](https://render.com/docs/docker), [deployments](https://render.com/docs/deploys)
- Neon: [pricing](https://neon.com/pricing), [extensions](https://neon.com/docs/extensions/pg-extensions), [regions](https://neon.com/docs/introduction/regions), [connection pooling](https://neon.com/docs/connect/connection-pooling)
- Azure: [students](https://azure.microsoft.com/en-us/free/students), [PostgreSQL extensions](https://learn.microsoft.com/en-us/azure/postgresql/extensions/concepts-extensions-versions), [Container Apps pricing](https://azure.microsoft.com/en-us/pricing/details/container-apps/), [secrets](https://learn.microsoft.com/en-us/azure/container-apps/manage-secrets), [ingress](https://learn.microsoft.com/en-us/azure/container-apps/ingress-overview)
- Others: [Supabase pricing](https://supabase.com/pricing), [Railway pricing](https://railway.com/pricing), [Hetzner Cloud](https://www.hetzner.com/cloud)
