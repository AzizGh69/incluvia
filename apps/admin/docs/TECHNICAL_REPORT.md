# Technical report: admin app and association audits

Date: 2026-12-12. Branch: `admin/association-audits`.

## 1. Executive summary

`apps/admin` contains two spaces: one for the administration, one for independent associations that evaluate places. The whole path works in demo mode: a request is assigned, evaluated with an assistant, sent, reviewed, corrected with a reason, then published.

Three ideas carry the work:

- **The AI suggests, a person decides.** The assistant can only fill in cards from a fixed list. An observation counts as checked only after a person confirms it, and a score is published only by an administrator.
- **What is not known stays visible.** Contradictions, unknown criteria and barriers have their own state, and block or precede the publication.
- **Nothing is lost during a visit.** Messages and confirmations are kept on the device until the server accepts them.

**Not done:** the app has not been used with a real AI, and the association routes do not exist in the backend. The replacement of undercover visits (D-33) waits for the project owner.

## 2. Initial repository assessment

| Found on `main` | Consequence |
| --- | --- |
| npm workspaces, with `packages/ui` (theme, accessible components) and `apps/user` | Same tools and components reused |
| FastAPI backend: login, requests, audits with Gemini, confirmation, report | Its contract is the base of the app. Nothing was changed there |
| No `apps/admin` | Created |
| Three roles: user, business, admin. Any admin can carry out a visit (D-27) | No role for associations |
| Undercover visits (D-06), hidden from businesses (D-30) | The brief replaces this model. Recorded as a proposal, D-33 |
| Scores have no formula and no weights (D-31) | No formula added. The demo uses an average, labelled as illustrative |

The GitHub issues could not be read (private repository, `gh` not installed). `CONTEXT.md` and the merged code were used instead.

## 3. Architectural changes

| Change | Reason |
| --- | --- |
| One app with two spaces, not two apps | Same login, components and rules. The code of each space is loaded only when needed |
| Mission status separate from the request and the account | An association can decline or be asked for details without changing what the business sees |
| Same audit screens for both roles, with a `scope` | The current backend lets an admin carry out an audit. That still works |
| A fictional server (MSW) behind the same HTTP client | The demo and the tests go through the real client and its checks |
| Proposed routes are refused by the client unless enabled | The app never pretends that a missing function works |

Nothing was changed in `backend/`, `apps/user` or `packages/ui`.

## 4. Technologies

Versions installed, read from `package-lock.json`. Adding this app changed no version that was already there.

| Technology | Version | Status | Use |
| --- | --- | --- | --- |
| React, React DOM | 19.3.1 | Existing | Interface |
| TypeScript | 7.0.2 | Existing | Types |
| Vite | 8.4.2 | Existing | Build |
| Tailwind CSS | 4.3.5 | Existing | Styles, with the theme of `packages/ui` |
| lucide-react | 1.90.0 | Existing | Icons |
| `@dauphine-ey/ui` (React Aria) | workspace | Existing | Accessible components |
| React Router | 8.5.4 | New | Pages |
| TanStack Query | 5.108.7 | New | Server data and its cache |
| Zod | 4.6.7 | New | Checks every answer and every AI instruction |
| React Hook Form, resolvers | 7.93.0, 7.0.14 | New | Login and scores |
| Dexie, dexie-react-hooks | 4.4.7, 4.4.0 | New | Drafts in IndexedDB |
| MSW | 3.0.10 | New, development | Fictional server |
| Vitest, jsdom, fake-indexeddb | 5.1.2, 31.2.0, 6.2.9 | New, development | Tests |
| Testing Library: react, dom, user-event, jest-dom | 16.3.3, 10.4.2, 14.6.15, 8.0.0 | New, development | Tests |
| Playwright, axe | 1.66.0, 4.14.1 | New, development | Browser and accessibility tests |

**Proposed but not used**

| Technology | Why |
| --- | --- |
| Vercel AI SDK | The assistant runs in our backend. A checked list of cards is enough |
| XState | Eight transitions fit in one table |
| TanStack Table | Short lists: filters are one line each |
| Service worker for the app itself | Data is already kept in IndexedDB. Opening the app without any connection is listed in section 16 |

## 5. Architecture

```mermaid
flowchart LR
  subgraph App[apps/admin]
    Admin[Administration] --> Query[TanStack Query]
    Asso[Association] --> Query
    Asso --> Device[(IndexedDB: draft and waiting items)]
    Device --> Client
    Query --> Client[HTTP client and Zod]
  end
  Client -->|normal build| API[FastAPI backend]
  Client -->|demo and tests| Fake[Fictional server, MSW]
  API --> DB[(PostgreSQL)]
  API --> AI[Gemini]
```

The AI key stays in the backend. The app never calls the model.

## 6. Stakeholder workflow

```mermaid
sequenceDiagram
  participant B as Business
  participant A as Administration
  participant S as Association
  participant M as Public map
  B->>A: Request, with a declaration
  A->>S: Mission
  S->>A: Accepts, or declines with a reason
  S->>S: Audit: describes, confirms, clarifies
  S->>A: Report (nothing is published)
  alt Needs details
    A->>S: Returned, with a reason
    S->>A: Report again
  else Refused
    A->>A: The request can be assigned again
  else Confirmed
    A->>M: Four scores and criteria
    A->>B: Report
  end
```

Every change is in one table (`src/domain/workflow.ts`). It gives the starting statuses, the role and whether a reason is needed. The interface uses it to show buttons, and the fictional server to refuse requests. The real server must apply the same rules.

The account creation, the request form and the report of the business belong to the business interface and are not in this app.

## 7. Generative UI

The assistant does not write interface code. It names a card and gives data. Both are checked:

```ts
export const uiInstructionSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('text'), props: z.object({ text: z.string().min(1).max(2000) }) }),
  assessment('mobility_assessment'),
  // …
  z.object({ type: z.literal('contradiction'), criterionId, props: z.object({ conflictId: z.uuid() }) }),
]);
```

Then the card is found in a fixed list, and TypeScript refuses a card type without its component:

```tsx
export const componentRegistry: { [T in UiType]: (props: CardProps<T>) => ReactNode } = {
  text: TextCard,
  mobility_assessment: AssessmentCard,
  // …
};
```

- A card about a criterion is shown in the form, in the place of that criterion (`latestCards`). The conversation only links to it, so a criterion is never filled in at two places.
- Ten card types exist. An unknown card, or wrong data, becomes plain text that points to the manual form.
- Text is always shown as text. The app contains no `dangerouslySetInnerHTML` and no `eval`.
- The current backend sends no instruction. The cards are then worked out from the evidence that it recorded for the message.

## 8. Coverage

Coverage says how complete the audit is, not how accessible the place is. It is always worked out from the evidence, never stored.

| State | Counted as checked |
| --- | --- |
| Confirmed: suitable, partly suitable, **not suitable** | Yes |
| Not applicable | Shown apart |
| To confirm (written by the AI) | No |
| Contradictory | No |
| Unknown | No |
| Not assessed | No |

A report can be sent with unknown criteria, so that an association never has to invent an answer. It cannot be published until they are known, because the backend requires the ten criteria.

## 9. Scores

- Each score shows the evidence behind it: favourable points, partial points, barriers and missing information.
- The suggested score and the confirmed one are both kept. Changing a suggestion needs an internal reason.
- A typed score must be between 0 and 10, with one decimal at most. Anything else is refused, never adjusted.
- A suggested score outside 0 to 10 is shown as ignored, without hiding the rest of the audit.
- No confidence percentage is shown: nothing measures it.
- Barriers are listed above the scores, because an average can hide one.

**The demo average is not a project rule.** `src/mocks/scores.ts` gives 9, 5.5 or 2 points per criterion and is only used by the fictional server.

**Contradictions:** "there is a ramp" and "the ramp is blocked" are both kept. The association chooses between usable, usable with help, blocked, or not enough information. Both sentences stay in the report.

## 10. Offline

1. Every message and confirmation is first written to IndexedDB, then sent in order.
2. An item is removed only after the server has accepted it.
3. After a cut, the auditor sees what waits and presses **Envoyer maintenant**.
4. A message that may already have arrived is looked for on the server before being sent again.
5. Once the report is received, the draft is deleted.

Drafts are separate for each account. They contain observations about a place, no password and no token. They are not encrypted: someone with access to the unlocked device could read them.

Contradictions, unknown criteria and the final submission need a connection, because the server must check them.

## 11. Security and accessibility

**Security**

- The role check in the app is for comfort. **The server must check every request.** The fictional server does, to show the expected refusals.
- The token is in `sessionStorage`, for one tab. The password is never stored. A browser test checks this.
- An association gets 404 for the mission of another one. An admin cannot rewrite the observations of an association.
- Errors in the console give the wrong field, not its value.
- The normal build was searched: it contains no fictional data.

**Accessibility**

- axe finds no WCAG 2.2 A or AA violation on 11 pages, on a desktop and a phone size. Automatic checks find only part of the problems.
- No state is shown by colour alone. Scores are typed, not set with a slider.
- Skip link, focus moved to the content on each new page, tables that become blocks on a phone, at least 44 px for the main controls.
- One complete task is tested with the keyboard only.
- **Not done:** screen reader, and tests with the people concerned.

## 12. API integration

Every route, its status and what the backend needs: [API_INTEGRATION.md](API_INTEGRATION.md).

In short: 14 existing operations are used and match the contract. The association role, missions, contradictions, unknown criteria and correction reasons are proposals.

## 13. Tests

90 unit, component and integration tests, and 10 browser runs, all pass. Details, and the bugs they found: [TEST_REPORT.md](TEST_REPORT.md).

## 14. Code changes

| File | Change |
| --- | --- |
| `apps/admin/` | New |
| `package.json` | Scripts `dev:admin`, `demo:admin`, `build:admin`, `test:admin` |
| `package-lock.json` | 132 entries added, no version changed |
| `.gitignore` | Demo build and Playwright results |
| `.claude/launch.json` | Admin demo on port 5174 |
| `README.md` | How to run the demo, and D-33 as a proposal |
| `CONTEXT.md` | Section 4.4, mission statuses, D-33 (*Proposed*), Q-21, Q-22, change log |

## 15. Limitations

- Run with the real backend and its database, but never with Gemini.
- The assistant of the demo recognises keywords. It shows the interface, not the quality of an AI.
- A correction reason is not stored by the current backend. The screen says so.
- After a request is assigned, the administration cannot take it back. The association must decline, or the report be refused.
- The interface is in French only. The shared translations (`packages/i18n`) do not exist yet. The layout uses start and end sides, ready for Arabic, but has not been checked in Arabic.
- Lists load every page at once. That suits a demo, not thousands of requests.
- The main file is 598 kB (187 kB compressed). Vite warns about it.
- Conflicts between two people editing the same audit are not handled: the last change wins.

## 16. Future improvements

1. Association routes in the backend, if D-33 is confirmed.
2. Test with a screen reader, and with associations.
3. Open the app without any connection, with a service worker.
4. Translations and Arabic.
5. Take back a mission, and due dates.

## 17. How to run

See the [README](../README.md). In short, from the root: `npm install`, `npm run demo:admin`, then http://localhost:5174.

## 18. Questions from the jury

**Why associations instead of undercover visits?** They know the needs, they are independent from the business, and they can ask questions openly. The price: the business may prepare for the visit. This still has to be approved by the project owner.

**What stops the AI from inventing a score?** It only suggests. Every criterion must be confirmed by a person, each score shows its evidence, and only an administrator publishes.

**What if the AI sends something dangerous?** It cannot send code. An instruction that is not in the list becomes text.

**What if the AI is down?** The ten criteria can be filled in by hand, and the report can leave without suggested scores.

**Can an association publish a good score for a friend?** No. It cannot publish, and the administrator sees the evidence, barriers and contradictions. The app does not detect dishonest observations.

**Why can a good overall score be shown next to a barrier?** Because hiding either would mislead. The four scores and the barriers are always shown together.

**Is this connected to the real server?** Not yet. The formats match its contract, and the missing routes are written down.

**Is the data real?** No. Every place and association is fictional, and no association is a partner.
