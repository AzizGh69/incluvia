# Test report

Run on 2026-12-12, on Windows 11 with Node.js 24.22.1 and Chromium from Playwright 1.66.0.

## Results

| Check | Command | Result |
| --- | --- | --- |
| Types, all workspaces | `npm run typecheck` (root) | No error |
| Unit, component, integration | `npm test` | 90 of 90 passed, 6 files |
| Browser | `npm run test:e2e` | 10 of 10 passed: 5 tests on a desktop size and on a phone size |
| Normal build | `npm run build` | Succeeds. Warning: the main file is 598 kB (187 kB compressed) |
| Demo build | `npm run build:demo` | Succeeds |
| Fictional data in the normal build | Search in `dist/` | None found |

Code coverage was not measured, so no percentage is given.

## What is tested

| File | Subject |
| --- | --- |
| `src/test/domain.test.ts` | Coverage, transitions and roles, scores, dashboard numbers |
| `src/test/contract.test.ts` | Codes and 15 example answers of `backend/openapi.json` against our schemas |
| `src/test/genui.test.tsx` | Accepted and refused AI instructions, HTML shown as text |
| `src/test/outbox.test.ts` | Order, lost answer, refusal, double sending, separate accounts |
| `src/test/criteria.test.tsx` | Two criteria saved one after the other |
| `src/test/journey.test.tsx` | Whole journey, filters, return, refusal, roles, failures, recovery after a refresh |
| `e2e/demo.spec.ts` | Whole journey with a cut and a refresh, axe and width on 11 pages, keyboard, skip link |
| `e2e/api.spec.ts` | Normal build with the example answers of the contract |

## Failures that are simulated

Server error, no connection, unreadable answer, AI unavailable, unknown or malformed card, suggested score of 14, publication refused, sending the report fails then succeeds, double click, answer lost after the server received the message.

## Problems found and corrected

| Problem | Found by |
| --- | --- |
| Without a listener, a waiting item was deleted from the device and never sent | `outbox.test.ts` |
| A correction made right after the answer of the assistant was lost when the data was refreshed | Journey test |
| The draft came back on the device after the report was sent | Journey test |
| A slow save closed the next criterion that the auditor had opened | Browser test on a phone size |
| The visible text of a button and its accessible name were different | axe |
| The reset button put fictional data in the normal build | Search in the build |

Each of the first four now has a test that failed before the correction.

## Not tested

- The real backend, PostgreSQL and Gemini. Docker was not running on this machine.
- Firefox, Safari and a real phone.
- A screen reader, and people with disabilities. axe finds only part of the problems.
- Arabic and right-to-left layout.
- Many users or a large amount of data.
