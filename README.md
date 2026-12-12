# Dauphine-Ey

An interactive map that helps people with disabilities and autistic people find places that suit their needs, with accessibility scores based on real visits.

**Status:** foundations. The repo contains the map in the user app, without establishments yet, the shared components, the database and the API contract. The first version will be a demo for a school / EY challenge, covering Tunisia.

## How it works

1. A business asks to be listed.
2. An auditor visits, guided by an AI chatbot that records the details. *Proposed (D-33):* the auditor comes from an independent association, instead of visiting undercover.
3. The chatbot suggests scores, and the auditor confirms them.
4. The place appears on the map, and the business receives a report explaining its score.

Each place gets an overall score out of 10, plus one for each need: mobility, autism / sensory, vision and hearing.

## Who it is for

| Role | Interface | What they can do |
| --- | --- | --- |
| User | Mobile app | Explore the map, use the chat, and review places with stars, a comment and an image |
| Admin | Admin space | Audit places with the chatbot, and manage business accounts and requests |
| Business | Business space | Request visits, read their report and reviews, and create promo codes |

Planned languages: French, Arabic, Tunisian Derja and English.

## Who does what

| Person | Area | Start with |
| --- | --- | --- |
| Aziz | Backend, database, hosting, AI and both chatbots, bad-word filter | Database schema and API contract |
| Mariem Barhoumi | User app and map, translations, Arabic layout | Moving the map prototype to React, with fake establishments |
| Fatma | Admin interface, audit screens, sample audits | Dashboard with fake data |
| Hiba | Charte graphique and shared components, then the business interface; accessibility, demo and pitch | Colours and typography, then shared components |

**Before you start:**

1. Read [CONTEXT.md](CONTEXT.md). Your full plan is in section 8.4: what to build, what you need from others, the order, and when it is done.
2. See section 8.5 for what is shared between people, and section 8.6 for folders and branches.
3. Work on your own branch and open a PR. Do not push directly to `main`.
4. Update CONTEXT.md in every PR.

The plans are proposals. If something in yours should change, edit it in a PR.

## Run the user app

Requires Node.js. The apps and shared packages are npm workspaces, installed together from the root of the repo:

```
npm install
npm run dev:user
```

Then open http://localhost:5180. To check a production build, run `npm run build:user`. `npm test` runs the tests of the shared packages and of the user app (node tests, and Vitest with jsdom for the components).

The user app shows the map of Tunisia with 12 sample establishments, a list view and a page for each place (`/place/<id>`). By default, all of it is sample data. The interface is in French, Arabic (right to left) and English: the language selector is in the banner. The texts are in [packages/i18n](packages/i18n/README.md).

By default, login, sign-up, reviews, reports and the assistant use a fake API (`apps/user/src/api/mock.ts`). In the fake API, accounts are kept in the browser tab only, and the comment is refused if it contains one of the invented test words of `FAKE_BAD_WORDS`.

### Use the real API

1. Start the backend on port 8000, with the sample places: follow "Run the backend" in [backend/README.md](backend/README.md) (Docker Desktop, then PowerShell). Its default `CORS_ORIGINS` already allows http://localhost:5180.
2. Copy `apps/user/.env.example` to `apps/user/.env.local` and set `VITE_API_URL=http://localhost:8000`.
3. Restart `npm run dev:user`.

The map then loads the places of the area shown, again after each move. Places, accounts, reviews (with the real bad-word filter), images and reports come from the database. The assistant, the microphone and reading aloud are not built in the backend yet (it answers 501): they fall back to the fake API, and each reply says "Réponse de démo". The list of these routes is in `apps/user/src/api/demoFallback.ts`. When the backend does not answer, the map says so and offers "Réessayer".

On Windows, if `pip install` or `alembic` fails with a missing file in a long folder path, create the virtual environment in a short folder (for example `C:\dev\venv`), or clone the repo there.

The API types of the user app are generated from Aziz's contract. After `backend/openapi.json` changes, run `npm run api:types -w @dauphine-ey/user`, then commit `apps/user/src/api/schema.ts`.

### Test the installed app (PWA)

The service worker that makes the app installable and opens it offline is built by `npm run build:user` only, never by `npm run dev:user`. To test it:

```
npm run build:user
npm run preview -w @dauphine-ey/user
```

Then open http://localhost:5180 in Chrome (port 5180, so stop `npm run dev:user` first) and press F12 → Application:

- **Manifest**: no error, the icons are shown. The "Installer l'app" button appears under "Légende".
- **Service workers**: active. **Cache storage**: only the app's files, never an Esri tile, an API answer or audio.
- **Network → Offline**, then reload: the app opens, with the offline notice, and a sample place's page opens. Sending a review or a chat message says that nothing was sent, and keeps the text.
- After another `npm run build:user` with a small change, reload: "Nouvelle version disponible" offers "Recharger".

To start again from nothing: Application → Storage → "Clear site data".

## Run the admin app

```
npm install
npm run demo:admin
```

Then open http://localhost:5174 and choose a role. This mode uses fictional data and a scripted assistant in the browser, without the backend. To use the real backend instead, see [apps/admin/README.md](apps/admin/README.md).

## Preview the theme and shared components

```
npm install
npm run ui
```

Then open http://localhost:5181. The page shows the colours, typography and every shared component, in French, Arabic and English, and can run an automatic accessibility check. How to use the components in an app: [packages/ui/README.md](packages/ui/README.md).

## Backend and API contract

The contract is [backend/openapi.json](backend/openapi.json), with an example response for every route. [backend/README.md](backend/README.md) explains how to get a fake API from it, and how to run the real backend.

## Project context

[CONTEXT.md](CONTEXT.md) is the reference for the whole project: features, audit criteria, decisions and open questions. Read it before starting work, and update it in every PR.
