# Admin app and association audits

One app with two spaces, chosen by the role of the account:

- **Administration:** requests, businesses, associations, reports, reported reviews, score confirmation and publication.
- **Association:** missions, audit on a phone with an assistant, report.

The association space implements D-33, which is still *Proposed*: the project owner must confirm it (see `CONTEXT.md`).

## Run the demo

Requires Node.js (tested with 24.22). From the root of the repo:

```
npm install
npm run demo:admin
```

Open http://localhost:5174 and choose a role. Everything is fictional and stays in the browser: no backend, no AI, no key. The banner lets you cut the connection and reset the data. The script of the demo is in [docs/DEMO_GUIDE.md](docs/DEMO_GUIDE.md).

## Run with the real backend

1. Start the backend on port 8000 ([backend/README.md](../../backend/README.md)) and create an admin with `python -m app.create_admin`.
2. Copy `.env.example` to `.env.local` in this folder.
3. Run `npm run dev:admin` from the root and log in.

An admin can then use the requests, plan and carry out a visit, and publish. Missions and associations need routes that the backend does not have: those pages say so. This mode was run by a script against the real backend and database, with the sample data and without an AI key ([docs/TEST_REPORT.md](docs/TEST_REPORT.md)). Real AI answers have not been tried.

## Commands

Run these from `apps/admin`:

| Command | Use |
| --- | --- |
| `npm run typecheck` | TypeScript |
| `npm test` | Unit, component and integration tests |
| `npx playwright install chromium`, then `npm run test:e2e` | Browser tests. They build and serve the app themselves |
| `npm run build` | Normal build in `dist/`, without any fictional data |
| `npm run build:demo` | Demo build in `dist/`. Serve it over HTTPS or localhost: it needs a service worker |

## Where things are

| Folder | Content |
| --- | --- |
| `src/domain` | Rules without interface: criteria, coverage, scores, mission statuses |
| `src/api` | HTTP client, routes, and the Zod schemas that check every answer |
| `src/genui` | Cards that the assistant can ask for |
| `src/offline` | Drafts and messages kept on the device |
| `src/features` | Screens: `admin`, `association`, `audit` |
| `src/mocks` | Fictional server and data, used by the demo and the tests |

## Documents

- [Technical report](docs/TECHNICAL_REPORT.md)
- [API integration](docs/API_INTEGRATION.md): what exists, and what the backend still needs
- [Test report](docs/TEST_REPORT.md)
- [Demo guide](docs/DEMO_GUIDE.md)
