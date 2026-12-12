# Dauphine-Ey: Project Context

This file is the shared reference for the whole project. Read it before starting work, and update it in every PR (see [Keeping this file current](#11-keeping-this-file-current)).

**Last updated:** 2026-12-12
**Stage:** Definition, with a first map prototype in `map/`.

How to read it:

- **Decided** items (`D-xx`) were confirmed by the project owner.
- **Open** items (`Q-xx`) are not settled. Do not build on a guess: get an answer first, then record it here.
- Anything marked *Proposed* is a suggestion that still needs confirmation.

## 1. Purpose

People with disabilities and autistic people often cannot tell in advance whether a place will suit them. Dauphine-Ey gives them an interactive map of establishments with accessibility scores based on real visits, so they can choose where to go.

The first version is a **demo for a school / EY challenge**, covering **Tunisia**. It should show the main flows working from end to end. Sample data is acceptable where needed, but must be identifiable as sample data.

## 2. Roles

| Role | Who | Interface | Main goal |
| --- | --- | --- | --- |
| User | People with disabilities, autistic people | Mobile app | Find suitable places and share experiences |
| Admin | The project team, including the auditors who visit establishments | Admin space with a dashboard and an audit chatbot | Audit establishments and manage business accounts |
| Business | Establishments | Business space | Get audited, follow their score and reviews, run promo codes |

An **auditor** is an admin carrying out a visit. Whether auditors need different permissions from other admins is open (Q-03).

## 3. Core flow

1. A business creates an account and submits an **opening request**.
2. The request appears as pending in the admin dashboard.
3. An auditor visits **undercover**. The business knows a visit will follow its request, but is not told when it is happening or who the auditor is.
4. During the tour, the audit chatbot guides the auditor through the criteria and records every detail.
5. The chatbot **suggests** scores with its reasons. The auditor adjusts them if needed and **confirms**.
6. The establishment appears on the map, and the business can read its report.
7. After adding services, the business can submit an **update request**. This triggers a new visit and an updated score.

## 4. Features by role

### 4.1 User: mobile app

- **Map:** interactive map showing audited establishments and their score indicators.
  - *Prototype built:* the base map of Tunisia with its controls (Plan, 3D and Satellite views, zoom, full screen, place names, legend) and a chat bubble that is not connected yet. It shows no establishments. The interface is in French only.
- **Establishment page:** opened by tapping a place. Shows scores, reviews and active promo codes.
- **Reviews:** star rating, comment and image.
- **Bad-word filter:** a review containing bad words is not posted. The user is asked to edit it and can then resubmit.
- **Chat bubble:** an assistant available in the app. Its exact scope is open (Q-01).
- **Access:** the map and chat are open to everyone. An account is needed only to post a review.

### 4.2 Admin

**Audit chatbot**, used inside the establishment:

- Guides the auditor on what to look at and which criteria to check.
- Records each detail the auditor reports.
- Suggests questions to ask staff as an ordinary customer would, such as "Can I bring in my service dog?", and records the answers.
- Suggests the overall score and the score per need, with reasons, for the auditor to confirm.

**Dashboard:**

- Lists business accounts with their details and status, including those pending.
- Shows opening requests and update requests.

### 4.3 Business

- Create an account and submit an opening request.
- Submit an update request after adding services.
- Read the reviews about their establishment.
- Read the **report**: the score from our visit, with all the details explaining it.
- Create promo codes, which customers see when they tap the establishment on the map.

*Proposed:* the report must not reveal who the auditor was.

## 5. Scoring

Each audited establishment has **one overall score** and **one score for each need**, all **out of 10** where higher is better (D-17):

- Mobility / wheelchair
- Autism / sensory
- Blind / low vision
- Deaf / hard of hearing

### 5.1 Confirmed criteria

The audit chatbot must record these on every visit (D-14, D-15). The notes and the need each one counts towards are *Proposed*.

| Criterion | What the auditor notes (*Proposed*) | Need (*Proposed*) |
| --- | --- | --- |
| Wheelchair ramps | Whether there is a ramp wherever there are steps, and whether it is usable | Mobility |
| Table height | Whether tables are too high for a wheelchair user, and whether lower ones are available | Mobility |
| Spacing | Whether there is enough room to move between tables, furniture and other obstacles | Mobility, vision |
| Toilet passage | Whether the way to the toilets and their entrance are wide enough and unobstructed | Mobility |
| Sign language | Whether any staff can communicate in sign language | Hearing |
| Written communication | Whether staff can communicate in writing, and whether key information is available in written form | Hearing |
| Visual alerts | Whether sound alerts, such as alarms or order calls, also have a visual signal | Hearing |
| Braille menu | Whether a braille menu is available | Vision |
| Ambiance | What the atmosphere is like, such as noise, lighting and crowding | Autism / sensory |
| Animal friendly | Whether animals are welcome, with service dogs noted separately | Vision, autism / sensory |

*Proposed:* a criterion that does not apply, such as a menu in a place that has none, is recorded as "not applicable" and does not lower the score.

### 5.2 Further criteria to consider (*Proposed*)

- **Mobility:** door widths, lifts, adapted toilets, parking
- **Autism / sensory:** quiet space, predictable service
- **Vision:** contrast, tactile guidance

### 5.3 Rules

- The AI only suggests. No score is published without an auditor's confirmation.
- Every score can be traced to the details recorded during the visit.
- The overall score is always shown with the scores per need, because an average can hide a serious barrier for one group.

Any further criteria, the weights and the calculation of the overall score are open (Q-05).

## 6. Statuses (*Proposed*)

The brief confirms only that accounts have statuses and that some are pending. Suggested statuses for a request:

`Pending` → `Visit planned` → `Visited, awaiting confirmation` → `Published`

A request could also be `Rejected`. During an update request, the existing score would stay visible until the new one is confirmed. See Q-06.

## 7. Main concepts

| Term | Meaning |
| --- | --- |
| Establishment | A physical place run by a business, shown on the map once audited |
| Opening request | A business's first request to be audited and listed |
| Update request | A request for a new visit after services have changed |
| Audit (visit, tour) | An undercover visit in which an auditor checks the criteria |
| Criterion | One item checked during an audit |
| Score | The result of an audit, overall or for one need. Separate from review stars |
| Report | The scores and the recorded details that explain them, shared with the business |
| Review | A user's stars, comment and image about an establishment |
| Promo code | An offer created by a business and shown on its establishment page |

Use these terms consistently in code, interfaces and PRs.

## 8. Cross-cutting requirements

- **Languages:** French, Arabic, Tunisian Derja and English. Arabic requires right-to-left layouts. How Derja applies to the interface is open (Q-07).
- **Accessibility** (*Proposed*)**:** the app itself must be usable by the people it serves, including with a screen reader. Target: WCAG 2.2 level AA.
- **Auditor anonymity** (*Proposed*, follows from D-06)**:** no auditor identity in anything a business or user can see, including reports, notifications and image metadata.
- **Sensitive data** (*Proposed*)**:** a person's disability is sensitive information. Collect it only if a feature needs it.
- **Honest information** (*Proposed*)**:** chatbots must not present a guess about accessibility as a fact.

### 8.1 Team

| Person | Main area | Also responsible for |
| --- | --- | --- |
| Aziz | AI: RAG, ontology and both chatbots | Bad-word filter |
| Mariem Barhoumi | User app and map | Translations and right-to-left Arabic layout |
| Fatma | Admin interface, including the audit screens | Sample audits |
| Mariem Zitouna | Backend and database: API, login and roles, image storage, request and audit flow | Hosting |
| Hiba | Charte graphique first, then the business interface | Accessibility, demo and pitch |

Two people are called Mariem, so use the full name in tasks and PRs.

### 8.2 Tech stack

| Part | Choice |
| --- | --- |
| Interfaces | React and Tailwind CSS |
| User mobile app | Installable web app (PWA), reusing the map prototype |
| Map | MapLibre |
| Backend | FastAPI (Python) |
| Database | PostgreSQL, with PostGIS for positions and pgvector for AI search |
| Ontology | PostgreSQL tables: need → criterion → evidence → score |

Chatbots read scores from the database with normal queries. RAG is for reports, reviews and accessibility guidance, so that a score is never invented.

### 8.3 Agree before splitting up

- [ ] Database schema
- [ ] API contract between the backend, the interfaces and the AI
- [ ] Basic colours and shared components

Once these are agreed, each interface can start with fake data without waiting for the backend.

## 9. Decisions

| ID | Decision | Date |
| --- | --- | --- |
| D-01 | The first version is a demo for a school / EY challenge | 2026-12-12 |
| D-02 | Launch area is Tunisia | 2026-12-12 |
| D-03 | Three roles: user (mobile app), admin, business | 2026-12-12 |
| D-04 | Scores are shown as one overall score plus one per need | 2026-12-12 |
| D-05 | Four needs are scored: mobility, autism / sensory, vision, hearing | 2026-12-12 |
| D-06 | Auditors visit undercover | 2026-12-12 |
| D-07 | The AI suggests a score and the auditor confirms it | 2026-12-12 |
| D-08 | Only audited places appear on the map | 2026-12-12 |
| D-09 | Languages are French, Arabic, Tunisian Derja and English | 2026-12-12 |
| D-10 | Reviews containing bad words are blocked until edited | 2026-12-12 |
| D-11 | Users need an account only to post a review | 2026-12-12 |
| D-12 | Questions such as the service dog one are asked by the auditor to staff during the visit | 2026-12-12 |
| D-13 | The choice of tech stack is postponed. **Replaced by D-20** | 2026-12-12 |
| D-14 | Every audit records wheelchair ramps, table height, spacing, toilet passage, staff sign language, braille menu, ambiance and animal friendliness | 2026-12-12 |
| D-15 | Every audit also records written communication and visual alerts, both counting towards the hearing score | 2026-12-12 |
| D-16 | All scores use a scale of 0 to 100 (answers Q-04). **Replaced by D-17** | 2026-12-12 |
| D-17 | All scores are out of 10 | 2026-12-12 |
| D-18 | The map is based on the one from our earlier project, without its data or filters | 2026-12-12 |
| D-19 | The team of five and their areas are set (section 8.1) | 2026-12-12 |
| D-20 | Stack: React, Tailwind CSS, a PWA for users, MapLibre, FastAPI, and PostgreSQL with PostGIS and pgvector (section 8.2) | 2026-12-12 |

## 10. Open questions

| ID | Question | Needed before |
| --- | --- | --- |
| Q-01 | What should the user chat bubble do: find places, answer questions about a place, help with the app, or all of these? | Building the user chat |
| Q-02 | Which AI model and hosting do we use? Do we keep the Esri imagery from the map prototype? Its terms must be checked before a public launch. | AI work and deployment |
| Q-03 | Do auditors and other admins have different permissions? | Admin accounts |
| Q-05 | Which criteria do we add to the confirmed list (section 5.1), how much does each one weigh, and how is the overall score calculated from the four needs? | Audit chatbot |
| Q-06 | Are the proposed statuses right, and can a request be rejected? | Admin dashboard |
| Q-07 | Is Derja for the chatbots only or also for the interface, and in Arabic or Latin script? | Translations and chat |
| Q-08 | Are review images moderated, and can users or businesses report a review? | Reviews |
| Q-09 | Can a business reply to reviews or contest its score? | Business space |
| Q-10 | What are the promo code rules (expiry, usage limits, admin approval)? | Promo codes |
| Q-11 | Can one business account manage several establishments? | Data model |
| Q-12 | Which categories of establishment are included, and in which Tunisian cities do we start? | Sample data |
| Q-13 | Can auditors take photos, and are these shown in the report? | Audit chatbot |
| Q-14 | Is the service free for businesses? | Business space |
| Q-15 | What is the demo date, and which flows must be shown? | Planning |
| Q-16 | Is "Dauphine-Ey" the product name or only the repo name? | Branding |

## 11. Keeping this file current

Every PR must check this file and update whatever it changes:

1. Update the affected sections and the **Last updated** date.
2. When a question is answered, remove it from section 10 and add a decision to section 9.
3. When a decision changes, add a new one and mark the old one "Replaced by D-xx". Do not delete it or reuse its ID.
4. Add a line to the change log.

If a PR changes nothing here, say so in its description.

## 12. Change log

| Date | PR | Change |
| --- | --- | --- |
| 2026-12-12 | Initial commit of this file | Created the project context from the owner's brief and answers |
| 2026-12-12 | Direct commit | Added the confirmed audit criteria (D-14) |
| 2026-12-12 | Direct commit | Added two hearing criteria (D-15) |
| 2026-12-12 | Direct commit | Set the score scale to 0 to 100 (D-16) |
| 2026-12-12 | Direct commit | Changed the score scale to out of 10 (D-17 replaces D-16) |
| 2026-12-12 | Direct commit | Added the Tunisia map prototype (D-18) |
| 2026-12-12 | Direct commit | Added the team and the tech stack (D-19, D-20) |
