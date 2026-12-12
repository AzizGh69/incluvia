# API integration

Status of every route the app calls, against `backend/openapi.json` on `main` (2026-12-12).

**What was checked:** our schemas accept the example answer of every existing route below, and the codes are the same on both sides (`src/test/contract.test.ts`). The normal build was run in a browser with those examples (`e2e/api.spec.ts`).
The app was also run against the real backend and its database, with the sample data and no AI key ([TEST_REPORT.md](TEST_REPORT.md)).
**What was not checked:** answers of a real AI.

Errors use the body `{code, message, fields}` of the backend. `501 not_built`, `503 ai_unavailable`, `409 conflict`, `401` and `403` each have their own message.


> **Built (D-43):** association members have accounts, created by an admin, and carry out the visits given to them (`POST /admin/accounts`, `/association/audits/…`). What follows about missions, contradictions and unknown criteria is still only proposed (Q-22).

## Routes that exist

All start with `/api`.

| Route | Used for |
| --- | --- |
| `POST /auth/login` | Login |
| `GET /admin/accounts`, `GET /admin/accounts/{id}` | Businesses |
| `GET /admin/requests`, `GET /admin/requests/{id}` | Requests |
| `POST /admin/requests/{id}/status` | Plan a visit (optional date), refuse a request |
| `POST /admin/audits`, `GET /admin/audits/{id}` | Start and read an audit |
| `GET` and `POST /admin/audits/{id}/messages` | Conversation |
| `PUT /admin/audits/{id}/evidence/{criterion}` | Confirm or correct a criterion |
| `POST /admin/audits/{id}/suggested-scores` | End the visit, get the scores |
| `POST /admin/audits/{id}/confirm` | Confirm and publish |
| `GET /admin/reviews`, `POST /admin/reviews/{id}/status` | Reported reviews, hide or keep one |
| `GET /admin/reviews/{id}/image` | Image of a review, read with the login token |
| `GET /establishments/{id}` | What the map receives |

## Proposed additions

None of these exist. They are only called when `VITE_ASSOCIATION_API=true`, or in the demo. The exact shapes are the Zod schemas in `src/api/schemas.ts`, and `src/mocks/handlers.ts` shows the expected behaviour and refusals.

### Role and data

| Addition | Why |
| --- | --- |
| Role `association` | An association must not have the rights of an admin |
| `associations`: name, region, expertise (need codes), status `pending`, `active`, `suspended` | Approval and assignment |
| `missions`: request, association, audit, status, reason, dates, history | Workflow of section 6 in `CONTEXT.md` |
| Second audit for one request | `audits.request_id` is unique today. After a refused report, another association must be able to start again |

### Routes

| Route | Body | Rules |
| --- | --- | --- |
| `GET /admin/associations` | | |
| `POST /admin/associations/{id}/status` | `{status}` | |
| `POST /admin/requests/{id}/assign` | `{association_id}` | Request `pending`, association `active`. The request becomes `visit_planned` |
| `GET /admin/missions` | | |
| `POST /admin/missions/{id}/review`, `/return`, `/reject` | `{reason}` | Reason required for the last two. After `reject`, the request is `pending` again |
| `GET /association/missions`, `GET /association/missions/{id}` | | Own missions only, 404 otherwise |
| `POST /association/missions/{id}/accept`, `/decline`, `/start`, `/submit` | `{reason}` | Reason required to decline. `submit` needs every criterion answered or unknown, and no open contradiction |
| `/association/audits/{id}/…` | Same as the admin routes | Only while the mission is `in_progress` or `returned` |
| `PUT /{role}/audits/{id}/unverified/{criterion}` | `{reason}` | Removes the evidence of the criterion |
| `POST /{role}/audits/{id}/conflicts/{id}/resolve` | `{option, note}` | Keeps both observations |

An admin must get `403` when writing in the audit of an association.

### Fields

| Where | Field | Without it, today |
| --- | --- | --- |
| Evidence | `source`: `direct_observation`, `staff_statement`, `measurement`, `other` | Ignored by the backend |
| Evidence | `confirmation`: `pending`, `confirmed`, `corrected`, and `ai_original` | The confirmation is kept on the device of the auditor only |
| Audit | `mission`, `unverified`, `conflicts` | Empty |
| Message | `client_id` | A repeated message is recognised by its text |
| Message | `ui`: list of card instructions (`src/genui/schema.ts`) | The cards are worked out from the recorded evidence |
| Confirmation | `correction_reasons` | The reason is asked, then lost. The screen says so |
| Account | `status` | Not shown |

### Two points found in the backend

1. Sending the same evidence again changes nothing (`save_finding`), so the server cannot know that a person agreed with the AI. `confirmation` would solve it.
2. Fields that the backend does not know are ignored without an error. A spelling mistake in a request would not be noticed.

## To connect the associations

1. Aziz adds the role, tables and routes above, and their examples in `openapi.json`.
2. Add those routes to `src/test/contract.test.ts` and correct the differences.
3. Set `VITE_ASSOCIATION_API=true`. No screen needs to change if the shapes are the same.
