# Incluvia

This repository was called `Dauphine-Ey` until 2026-12-13. Its packages keep that name (`@dauphine-ey/...`).

An interactive map that helps people with disabilities find places that suit their needs, with accessibility scores based on real visits.

**Status:** demo version, for a school / EY challenge, covering Tunisia. The three apps, the API, the AI and the sample data work together. Online for now: [landing page](https://incluvia.pages.dev), [map for users](https://incluvia-map.pages.dev), [admins and associations](https://incluvia-admin.pages.dev), [businesses](https://incluvia-business.pages.dev) ([how](docs/HOSTING.md)).

## Run the same version on your computer

You need [Python](https://www.python.org/downloads/) 3.12 or newer, [Node.js](https://nodejs.org) 22 or newer, and [Docker Desktop](https://www.docker.com/products/docker-desktop), started. From the root of the repo:

```powershell
python run.py
```

The first time takes a few minutes. It installs the packages, starts the database, loads the data and starts everything:

| App | Address | Login and password |
| --- | --- | --- |
| Landing page | http://localhost:5183 | none |
| User | http://localhost:5180 | `user` |
| Admin | http://localhost:5174 | `admin`, or `association` |
| Business | http://localhost:5182 | `business` |

- **The data is in the repo:** 18 fictional places with their visits, scores, reviews and requests, and 23 accounts ([places.json](backend/app/sample/places.json)). What people add online is not in it.
- `python run.py --reset` puts the sample places back as at the start.
- **The AI** (assistant, voice, visit chat, picture check) needs an access key. Ask Aziz for the two lines `AI_RELAY_URL` and `AI_RELAY_KEY`, and put them in `backend/.env`. Or use your own free keys there. Everything else works without. Never send a key in a PR, an issue or a group chat.

## How it works

1. A business asks to be listed.
2. An auditor visits, guided by an AI chatbot that records the details. The auditor can be a member of an association, with an account created by an admin.
3. The chatbot suggests scores, and the auditor confirms them.
4. The place appears on the map, and the business receives a report explaining its score.

Each place gets an overall score out of 10, plus one for each need: mobility, vision and hearing.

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

## Run one app alone

### User app

Requires Node.js. The apps and shared packages are npm workspaces, installed together from the root of the repo:

```
npm install
npm run dev:user
```

Then open http://localhost:5180. To check a production build, run `npm run build:user`. `npm test` runs the tests of the shared packages and of the user app (node tests, and Vitest with jsdom for the components).

Alone, the user app shows the map of Tunisia with 12 sample establishments, a list view and a page for each place (`/place/<id>`). By default, all of it is sample data. The interface is in French, Arabic (right to left) and English: the language selector is in the banner. The texts are in [packages/i18n](packages/i18n/README.md).

By default, login, sign-up, reviews, reports and the assistant use a fake API (`apps/user/src/api/mock.ts`). In the fake API, accounts are kept in the browser tab only, and the comment is refused if it contains one of the invented test words of `FAKE_BAD_WORDS`. To use the real API instead, start the backend ([backend/README.md](backend/README.md)), copy `apps/user/.env.example` to `apps/user/.env.local`, set `VITE_API_URL=http://localhost:8000`, then restart `npm run dev:user`. Places, accounts, reviews and reports then come from the database.

The API types of the user app are generated from Aziz's contract. After `backend/openapi.json` changes, run `npm run api:types -w @dauphine-ey/user`, then commit `apps/user/src/api/schema.ts`.

### Admin app

```
npm install
npm run demo:admin
```

Then open http://localhost:5174 and choose a role. This mode uses fictional data and a scripted assistant in the browser, without the backend. To use the real backend instead, see [apps/admin/README.md](apps/admin/README.md).

### Landing page

```
npm install
npm run dev:landing
```

Then open http://localhost:5183. It presents the project to visitors, then to businesses, in French, Arabic and English, and calls no API. Its links lead to the apps on this computer, or to the addresses of `apps/landing/.env.example`.

## Preview the theme and shared components

```
npm install
npm run ui
```

Then open http://localhost:5181. The page shows the colours, typography and every shared component, in French, Arabic and English, and can run an automatic accessibility check. How to use the components in an app: [packages/ui/README.md](packages/ui/README.md).

## Backend and API contract

The contract is [backend/openapi.json](backend/openapi.json), with an example response for every route. [backend/README.md](backend/README.md) explains how to get a fake API from it, and how to run the real backend.

## Trust and privacy

How the AI is used, its risks, the personal data, and the standards used as references: [docs/trust](docs/trust/README.md). The project has no certification.

## Project context

[CONTEXT.md](CONTEXT.md) is the reference for the whole project: features, audit criteria, decisions and open questions. Read it before starting work, and update it in every PR.
