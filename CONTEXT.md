# Incluvia: Project Context

This file is the shared reference for the whole project. Read it before starting work, and update it in every PR (see [Keeping this file current](#11-keeping-this-file-current)).

**Last updated:** 2026-12-13
**Stage:** Foundations. The user app (`apps/user`) has the map with the establishments, their page, login and reviews, in French, Arabic and English, on sample data or on the real backend. Its assistant's chat still uses a fake API. The database, the API contract, login, roles, requests, the map search, the audit with its chatbot, the business report, and reviews with images are in `backend/`. The admin app (`apps/admin`) is built, with a demo mode on fictional data. It was run against the real backend without an AI key, not yet with real AI answers.

How to read it:

- **Decided** items (`D-xx`) were confirmed by the project owner.
- **Open** items (`Q-xx`) are not settled. Do not build on a guess: get an answer first, then record it here.
- Anything marked *Proposed* is a suggestion that still needs confirmation.

## 1. Purpose

People with disabilities often cannot tell in advance whether a place will suit them. Incluvia gives them an interactive map of establishments with accessibility scores based on real visits, so they can choose where to go.

The first version is a **demo for a school / EY challenge**, covering **Tunisia**. It should show the main flows working from end to end. Sample data is acceptable where needed, but must be identifiable as sample data.

## 2. Roles

| Role | Who | Interface | Main goal |
| --- | --- | --- | --- |
| User | People with disabilities | Mobile app | Find suitable places and share experiences |
| Admin | The project team, including the auditors who visit establishments | Admin space with a dashboard and an audit chatbot | Audit establishments and manage business accounts |
| Business | Establishments | Business space | Get audited, follow their score and reviews, run promo codes |

An **auditor** is an admin carrying out a visit. All admins have the same permissions, and any of them can carry out a visit (D-27).

## 3. Core flow

1. A business creates an account and submits an **opening request**.
2. The request appears as pending in the admin dashboard.
3. An auditor visits **undercover**. The business knows a visit will follow its request, but is not told when it is happening or who the auditor is.
   - An admin can give the visit to a member of an association, who carries it out undercover too (D-33, D-43, section 4.4).
4. During the tour, the audit chatbot guides the auditor through the criteria and records every detail.
5. The chatbot **suggests** scores with its reasons. The auditor adjusts them if needed and **confirms**.
6. The establishment appears on the map, and the business can read its report.
7. After adding services, the business can submit an **update request**. This triggers a new visit and an updated score.

## 4. Features by role

### 4.1 User: mobile app

- **Map:** interactive map showing audited establishments and their score indicators.
  - *Prototype built:* the map of Tunisia in the user app (`apps/user`), in React with Tailwind CSS. It fills the screen, and everything floats over it: a bar with the search (name, type or city), the preferences, the list, the language and the account; a row of buttons for one type of place (restaurants, cafés, shops, hotels, then all the others); the controls (map style, zoom, all the places, full screen). It opens on the person's governorate, or on all the places. The logo and the colours are temporary until the charte graphique is ready (`src/components/Logo.tsx`, and the opening screen in `index.html`).
  - *Proposed:* three **map styles**, kept on the device: Standard (light and quiet), Satellite (Esri), and Contrasté (dark, strong lines, for low vision or glare). Streets and names come from OpenStreetMap through OpenFreeMap (no key), in the interface language. No business of OpenStreetMap is shown, only our places (D-08). The place names and a tilted view with relief are options beside the styles, with the key.
  - *Prototype built:* each place is a **pin** with the icon and colour of its type, never a score. A purple tick says that it was verified on site; a white pin without a tick, that its business listed it and nobody checked it yet; a star, that it is one of the person's best matches. Under the pointer or with the keyboard focus, a preview shows its photo, name, address, stars and verification. The data follows the API contract: its TypeScript types are generated from `backend/openapi.json` (`npm run api:types`). The five map actions of the assistant (section 8.9) are functions of the app, which the assistant's answers call.
  - *Prototype built:* the interface in French, Arabic (right to left) and English (D-35), with a language selector on the map that shows each language in its own name. The choice is kept on the device only. In Arabic the banner, controls, legend, chat bubble, list, card and establishment page are mirrored; the map keeps north at the top, and numbers and scores are not reversed. Data from the API, such as place names and reviews, is shown as written. The Arabic texts still need a native speaker's review ([packages/i18n/REVIEW.md](packages/i18n/REVIEW.md)).
  - *Proposed* (issue #2): places close enough to cover each other's score are **grouped** (clustering of MapLibre's GeoJSON source, no extra library). A group is a button with its number of places ("3 lieux, zoomer") that zooms in until they separate, or lists them when even the closest zoom cannot. The open place is never grouped, a marker with the focus or the pointer is drawn above its neighbours, and the focus follows to the group or marker that replaces the one it was on. The list view stays the full alternative, without groups.
  - *Prototype built:* **preferences**: accessibility needs (Mobilité, Vue, Audition), types of places and governorate. Three short optional questions on the first visit, then the "Préférences" button, which also holds the map style and the display settings (calm mode, text size, spacing). They are kept on the device only, never sent to a server by themselves and need no account, because a person's need is sensitive data (section 8).
  - *Prototype built:* **"Vos meilleurs choix"**: up to three verified places, of the chosen types, without a low level for any chosen need, those of the chosen governorate first (`src/places/matching.ts`). Each one says why, in words; there is no matching score. The other places stay in the list and on the map.
  - *Prototype built:* this version of the user app does **not show the overall score**, and never averages the needs: each is shown on its own. The backend still records it (sections 5 and 8.8), and the other apps show it.
  - *Prototype built:* on a short screen (480 px high or less: a page zoomed to 400 %, or a phone on its side), the filters move into the "Menu" button, and the assistant takes the whole screen; so does an open place on a narrow one (WCAG 1.4.10).
  - *Proposed* (issue #2): a **list view**: the best matches, then the places in the area the map shows, with their photo, name, type, city, stars, verification and the level of each need, for people who cannot use a map, such as screen reader users. On a large screen it is open beside the map; on a smaller one it covers it, under the filters.
  - *Proposed* (issue #2): the view is kept in the address (`/?view=list`, or `/?view=map` to close it on a large screen), so a link can open the list and the back button returns to it from an establishment page, at the same scroll position, with the focus on the place just opened. Opening a place from the list no longer moves the map. Back from a page opened from the map, the focus returns to its marker.
  - *Proposed* (issue #2): the first prototype's satellite flight mode is not carried over. It is driven with keyboard keys, so it does not work on a phone, and it does not help anyone find an accessible place. It can come back for the demo if wanted.
- **Establishment panel:** opened by tapping a place, over the map. Shows scores, reviews and active promo codes.
  - *Prototype built:* `/place/:id` (from a marker, the list or a shared link) opens a panel beside the map, or a sheet at the bottom on a phone. First a **summary**: photo, name, stars, address, who verified the place, how it compares with the person's preferences, and the level of each need. "Voir toute la fiche" fills the screen with three parts, each labelled with **who says it**: *Vérifié sur place* (accessibility by dimension), *Selon les visiteurs* (photos, stars, reviews, kept apart from the assessment) and *Selon l’établissement* (description, address, phone, promo codes). Mobility covers the entrance, circulation, seating, restrooms and parking; sight covers braille, assistance dogs, tactile or audio guidance and screen readers; hearing covers writing, visual alerts, sign language and captions. What visits do not record yet (parking, tactile or audio guidance, screen readers, captions) shows "Non évalué", never as a barrier. An unknown place shows "Lieu introuvable".
  - *Proposed:* the API says **who verified** a place (`verified_by` in the details): an authorised association, or the Incluvia team. Never a name, since an association's account can hold the name of a person, and never a date (D-06).
  - *Proposed:* the API only sends visited places, so the demo adds eight fictional **"Référencé"** (listed, not verified) places in the app itself (`src/data/sample-listed.json`), only next to other sample places. They cannot receive reviews.
  - *Proposed:* a fictional sample place can show a free (CC0) photo, always labelled "Photo d’illustration, pas ce lieu" (`src/assets/illustrations`). A real place only shows its visitors' photos, or a drawing.
  - *Proposed* (issue #2): the map stays visible and usable beside the panel. Opening a place moves it only when the place would be hidden, and closing (button, Escape, the browser's back button) puts it back, with the same zoom, search and need, and the focus on the marker or the list.
- **Reviews:** star rating, comment and image.
  - *Prototype built:* the review form on the establishment page: 1 to 5 stars (required), a comment of up to 2000 characters and an image (both optional), kept apart from the scores. Without an account, "Écrire un avis" leads to the login page, which comes back to the place with the form open. A posted review comes first in the list. The login and sign-up pages (`/login`, `/signup`) ask only for an email, a password of 8 characters or more and the name shown next to reviews, never anything about a disability (section 8); the account is always a `user` account, in the interface language (D-35). On `main`, the API's routes for accounts (`POST /auth/signup`, `POST /auth/login`, `GET /auth/me`) and the map (`GET /establishments`, `GET /establishments/{id}`) are built, and so are the reviews and their reports. The promo codes and the assistant still answer 501 `not_built`. Without a setting, the app uses a fake API that follows the contract (`apps/user/src/api/mock.ts`) and the sample places; setting `VITE_API_URL` switches accounts, places, reviews and reports to the real one without changing the screens. The assistant then says it is not available. As in the contract, a wrong email or password gets 401 `invalid_credentials`, the same answer for both, and only visitor (`user`) accounts can post a review: any other account gets 403 `forbidden`, and the form says so and keeps what was typed. Every text is in French, Arabic and English.
  - *Proposed* (issue #2): the login token is kept in memory and in the browser tab's `sessionStorage`, not in `localStorage`. It survives a reload but not closing the tab, so a shared device does not stay logged in.
  - *Prototype built:* review images are JPEG, PNG or WebP, 10 MB at most, which is the API's own limit (section 8.8). The form checks this before sending, and the API answers 413 above it.
  - *Prototype built:* "Signaler" under each review (D-34) asks for a reason of up to 500 characters. It needs an account: without one, it leads to the login page, which comes back to the same form. The review stays visible until an admin decides. The fake API keeps no report.
  - *Prototype built:* when the session expires while a review or a report is being written, the text, stars and image are kept in memory during the new login. They are never written on the device, and logging out erases them.
  - *Prototype built:* if the places cannot be loaded, the map says so and offers to try again, so an empty map is never mistaken for an area without places.
  - *Prototype built:* an image refused when it is chosen (wrong type or too large) or by the API (413) is read out at once by screen readers, and the focus goes back to the image button, which stays marked invalid and linked to the message. Errors found when sending are listed in the error summary instead, so nothing is read twice.
  - *Proposed* (issue #2): "Se déconnecter" is in the map banner and at the top of the establishment page, next to the way back. On a phone it keeps a short visible text ("Déconnexion", "خروج", "Log out"), and its name is the text shown.
  - *Prototype built:* the assistant's bubble is hidden on the login and sign-up pages. The pages over the map keep the bubble's height free at their bottom, so it never covers a field or a button.
  - *Prototype built:* **visitors' accessibility score** (`backend/app/reviews/feedback.py`). A review can answer "was it accessible?" for mobility, vision and hearing: yes (10), partly (5) or no (0). The profile shows the average for each need, never across needs, from at least 3 people, over a year, one voice each. It is separate from the scores of the visit and from the stars, and one person's answers are never public.
  - *Prototype built:* a problem that at least 2 people name in their comments is shown on the profile, as long as its alert is open (section 4.2). Incidents and complaints about the staff stay with the admins.
- **Bad-word filter:** a review containing bad words is not posted. The user is asked to edit it and can then resubmit. Built as a module and connected to the review route (section 8.8).
  - *Prototype built:* when the API answers `bad_words` (D-10), the review is not published: a polite message in the interface language asks to edit the comment, the focus goes to it, and the stars, comment and image stay filled in. The fake API refuses a few invented test words only (`FAKE_BAD_WORDS`); the real filter is Aziz's, in the API. Images are not checked automatically: users report a review and an admin hides it (D-34).
- **Assistant (chat bubble):** a main feature of the app, not a help window. Users can write or speak to it in French, Arabic, Tunisian Derja or English. It:
  - answers questions about the map and its establishments;
  - acts on the map, for example by showing matching places or opening one;
  - recommends places that suit the person's needs, and says why;
  - can read its answers aloud.
  - *Prototype built:* the chat in the user app (`apps/user/src/assistant`), with Hiba's chat components. With `VITE_API_URL` set, the real assistant answers (section 8.9). Without it, a fake API answers in its documented shape (`askAssistant`, `transcribe`, `speak` in `apps/user/src/api`, behind the same `VITE_API_URL` switch). It knows only a few scripted requests about the sample places (a quiet café in Tunis, a place name, a city, "efface"), and says it does not know otherwise. Every reason and barrier it gives comes from the sample data, and scores are quoted as they are (D-31). It answers in the language and script of the message (D-35): Tunisian in Arabic letters, Arabizi, French, Arabic or English. Its Tunisian sentences need a native speaker's review ([packages/i18n/REVIEW.md](packages/i18n/REVIEW.md)). A note in the panel says the answers are a demo from a fake API.
  - *Prototype built:* the answer's map actions run in order with the map's functions; an unknown action or place is skipped. They work with grouped markers and with the list view, which then shows the same places. A short text under the answer says what changed ("La carte montre 1 lieu à Tunis"), and "Revenir à la carte normale" undoes it. Under the answer, cards for the recommended places give the name, the level of each need, the reasons and, always when there are any, the barriers, framed and titled; each card opens the place's page.
  - *Prototype built:* with an account, the last 60 messages of the conversation are kept **on the device** (`localStorage`) until the person erases them; without one, in memory only. The server keeps a copy without its author (section 4.2, "Needs expressed"), unless the person refuses in the chat. At most the last 20 messages are sent with a question. The position is sent only after "Utiliser ma position", then with each message until the person presses again or leaves the page (D-41). A need mentioned in the chat changes the markers for the conversation but is not saved, and does not change the preferences.
  - *Prototype built:* voice is optional (D-26). "Parler" asks for the microphone, shows that it is recording and stops by itself after a pause of 2 seconds, on a second press, or after 60 seconds. The recognised text goes into the field, where the person can correct it; nothing is sent by itself and the recording is not kept. A spoken question gets its answer read aloud by itself (D-42); for written ones, reading aloud is off by default; each answer has "Écouter" and "Arrêter". When the browser cannot record or read aloud, or the microphone is refused, the buttons are disabled with an explanation. Errors 413, 429 and 503 show a text chosen from their code. Focus goes to the field on opening and back to the bubble on closing, Escape closes the panel, and new messages are announced.
  - *Proposed* (issue #2): the chat is a panel beside the map on a large screen and a sheet at the bottom on a phone. The map controls move beside it or stay above it. It never covers the map credits on a large screen (Q-02) or the bar's fields; pages under it keep room at their bottom and scroll a focused field above it.
  - *Proposed:* while a place is open, the assistant is about it. Ready questions (one per need, and what visitors say) are answered **from its profile, without the AI**: what the visit found, what the business says and what visitors say are shown apart, and the answer says that the profile holds nothing more. For typed questions, the app sends the open place (`establishment_id`, optional in `POST /assistant/messages`), so "here" means it; the AI gets the business's text marked as not checked, and the list of what was not recorded.
  - *Prototype built:* on a large screen the assistant is a **bar along the bottom of the map**, which can be moved to the side (kept on the device). It is frosted glass without an edge: almost clear at the top, where the blurred map shows, and lavender at the bottom. Texts outside the bubbles have their own background. On the side it is the same glass, over the full height, and the round button hides while it is open. On a phone it stays a plain sheet. The places it recommends take the room of the list, on the left (on the right in Arabic). In calm mode nothing is transparent.
  - *Prototype built:* **everyday questions never stay without an answer** (`src/assistant/smallTalk.ts`): greetings, what "Vérifié" means, how to write a review, the address or the toilets of the open place, how many restaurants in a town. The answers are fixed texts, or facts of the profile. What the profile does not hold (opening hours, prices) is said to be missing, and a question that is not understood gets examples. They are used when the AI does not answer.
  - *Proposed:* ready questions to find or **compare** places (`src/assistant/localAnswer.ts`) are answered on the device from the places, without the AI, and always say so. They use the preferences, which are not sent. The same code answers simple typed questions when the AI service is unavailable. "Mes préférences" adds the preferences to a typed question, in sight, only when the person turns it on.
  - *Proposed* (issue #2): with the fake API, answers are read aloud by the browser's own voices (`speechSynthesis`), as a stand-in only. Arabizi has no voice there. With the real API, Gemini's voice reads them (D-40).
  - *Proposed* (issue #2): `set_filters` shows the first need's score on the markers and hides places under `min_score`. Criteria are not filtered in the app, since the map has no criteria per place; they wait for the search API. When the person is on a page over the map, an answer that changes the map goes back to it.
  - *Proposed* (issue #2): recordings stop after 60 seconds and the fake API refuses audio over 5 MB (413). The contract sets no limit yet. When a message gives no clue of its language (a city name alone), the fake answers in the conversation's language, else the interface's.
- **Access:** the map, the profiles and the assistant's ready questions are open to everyone. An account is needed to post a review and to write to the assistant.
- **Colours and display** (*Prototype built*): a soft lavender taken from the purple of the logo, in every app (`packages/ui/src/theme.css`). Filled buttons are pastel with dark text (`fill`, `on-fill`); text and icons use a darker purple that can be read on white. The user app also has a dark mode, and a calm mode with strong edges, larger text and no transparency for people who see poorly.

**Landing page** (`apps/landing`, D-50): presents the project to visitors, then to businesses, in French, Arabic and English. Its example shows a fictional place with 8 out of 10 overall and 2 for mobility. It calls no API, so it works when the server is off. It says nothing about a price for businesses (Q-14).

### 4.2 Admin

**Audit chatbot**, used inside the establishment:

- Guides the auditor on what to look at and which criteria to check.
- Records each detail the auditor reports.
- Suggests questions to ask staff as an ordinary customer would, such as "Can I bring in my service dog?", and records the answers.
- Suggests the overall score and the score per need, with reasons, for the auditor to confirm.

**Dashboard:**

- Lists business accounts with their details and status, including those pending.
- Shows opening requests and update requests.
- Lists reported reviews, which an admin hides or keeps (D-34).

**Quality alerts** (*Prototype built*, `backend/app/monitoring`, page "Alertes qualité"): places are watched after their visit, through the visitors' reviews.

- Every new review is read in French, Arabic, English and Tunisian (Arabic or Latin letters) and its complaint classified: entrance, toilets, guide dog refused, staff, injury and so on. This uses word lists and rules, **not an AI service**: it works offline and each alert shows the words behind it, but it can miss an unusual wording.
- Three signals: a **serious incident** (one review is enough), a **repeated problem** (at least 2 people in 90 days), and an **unusual drop in ratings** (at least 1 star lower, with at least 3 people in the last 45 days and 4 before, and a 5 % chance or less of being luck, by an exact permutation test). These limits are *Proposed*.
- An alert has a priority, its reasons and the reviews concerned. The priority rises when the reviews contradict the last visit.
- The admin can examine it, write to the business, ask for a new visit, close it or dismiss it. Nothing is automatic: an alert never changes a score, a verification or a review.
- The business sees neither the alert nor the visit requested from it, so the visit stays undercover (D-06).

**Needs expressed** (*Prototype built*, `backend/app/insights`, page "Besoins exprimés"): what people write to the assistant, to know what they look for.

- Totals for a period: needs, subjects, types of places, regions and languages, and how many messages the AI did not answer. Then the latest messages. Word lists read them, not an AI service.
- A message can mention a disability, so it is **never linked to a person**: no account, address or position. Emails, phone numbers, links and the name a person gives are masked, but a free text can still hold a personal detail. Messages are deleted after a year.
- The chat says it, and a switch refuses it. *Proposed:* the switch is on by default. To confirm before a real launch, since this can be health data.
- The ready questions are answered on the device and are not counted.

### 4.3 Business

- Create an account and submit an opening request.
- Submit an update request after adding services.
- Read the reviews about their establishment.
- Read the **report**: the score from our visit, with all the details explaining it.
- Create promo codes, which customers see when they tap the establishment on the map.

*Proposed:* the report must not reveal who the auditor was.

*Built:* `apps/business` (port 5182), in French, Arabic and English. It uses the real backend when `VITE_API_URL` is set, and fake data otherwise.

### 4.4 Association (D-33, D-43)

An association member evaluates a place undercover, and the admin team decides. Built in the backend and in `apps/admin`.

1. An admin creates the account of a member (page "Associations"). The password is shown once, and an admin can replace it.
2. The admin gives a pending request to a member, with or without a date. The business sees nothing (D-30).
3. The member finds the visit in "Mes visites", starts it on the spot, and describes the place to the assistant. The assistant turns the words into cards, and the member confirms or corrects each one.
4. The member ends the visit and receives suggested scores. This publishes nothing.
5. An admin reads the report, corrects the scores if needed, and publishes.

A member can never publish, and never sees another member's visits. The demo mode of the admin app also shows a longer workflow (missions to accept, contradictions) that the backend does not have (Q-22).

## 5. Scoring

Each audited establishment has **one overall score** and **one score for each need**, all **out of 10** where higher is better (D-17):

- Mobility / wheelchair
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
| Ambiance | What the atmosphere is like, such as noise, lighting and crowding | None: general information (D-52) |
| Animal friendly | Whether animals are welcome, with service dogs noted separately | Vision |

*Proposed:* a criterion that does not apply, such as a menu in a place that has none, is recorded as "not applicable" and does not lower the score.

### 5.2 Further criteria to consider (*Proposed*)

- **Mobility:** door widths, lifts, adapted toilets, parking
- **Vision:** contrast, tactile guidance

### 5.3 Rules

- The AI only suggests. No score is published without an auditor's confirmation.
- Every score can be traced to the details recorded during the visit.
- The overall score is always shown with the scores per need, because an average can hide a serious barrier for one group.

### 5.4 How scores are worked out (D-31)

There is no formula and there are no weights.

1. The auditor describes the visit and the AI records the ten criteria.
2. For each of the three needs, the AI suggests a score out of 10 with a reason, using only the recorded evidence.
3. It suggests the overall score in the same way, and mentions any serious barrier.
4. The auditor corrects and confirms all four scores before anything is published.

Examples of a low, medium and high score for each need, and how to choose a result for each criterion, are in `backend/app/ai/guidance.py`. They are *Proposed* and need a review by the team and by people concerned by each need.

Whether more criteria are added is open (Q-05).

## 6. Statuses

A request has one of these statuses (D-28):

`Pending` → `Visit planned` → `Visited, awaiting confirmation` → `Published`

A request can also be `Rejected`, always with a reason that the business can read.

The business sees only `Pending`, `Published` or `Rejected` (D-30). A request stays `Pending` while a visit is planned and after it has taken place, so nothing warns the business that an auditor is coming. Admins see every status.

During an update request, the existing score stays visible until the new one is confirmed.

*Proposed (D-33):* three statuses stay separate: the account (`pending`, `active`, `suspended`), the request (above, unchanged) and the mission of an association:

`assigned` → `accepted` → `in_progress` → `submitted` → `under_review` → `confirmed`

A mission can also be `declined`, `returned` for details (then sent again) or `rejected`.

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

## 8. Cross-cutting requirements, team and stack

- **Languages:** French, Arabic, Tunisian Derja and English (D-09). The interfaces are in French, Arabic and English. Derja is used only by the chatbots, in Arabic letters or in Latin letters (Arabizi), and the chatbot answers in the script the person uses (D-35). Arabic requires right-to-left layouts.
- **Accessibility** (*Proposed*)**:** the app itself must be usable by the people it serves, including with a screen reader. Target: WCAG 2.2 level AA.
- **Auditor anonymity** (*Proposed*, follows from D-06)**:** no auditor identity in anything a business or user can see, including reports, notifications and image metadata.
- **Sensitive data** (*Proposed*)**:** a person's disability is sensitive information. Collect it only if a feature needs it.
- **Trust** (*Proposed*)**:** the AI uses, risks, personal data and the standards used as references are in [docs/trust](docs/trust/README.md), and in plain words on the page `/trust` of the user app. Update them when a model or the data sent changes. The project has no certification: never say "certified" or "compliant".
- **Honest information** (*Proposed*)**:** chatbots must not present a guess about accessibility as a fact.

### 8.1 Team

| Person | Main area | Also responsible for |
| --- | --- | --- |
| Aziz | Backend and database, and AI: RAG, ontology and both chatbots | Bad-word filter, hosting |
| Mariem Barhoumi | User app and map | Translations and right-to-left Arabic layout |
| Fatma | Admin interface, including the audit screens | Sample audits |
| Hiba | Charte graphique and shared components first, then the business interface | Accessibility, demo and pitch |

### 8.2 Tech stack

| Part | Choice |
| --- | --- |
| Interfaces | React and Tailwind CSS |
| User mobile app | Installable web app (PWA), reusing the map prototype |
| Map | MapLibre |
| Backend | FastAPI (Python) |
| AI provider | Groq, then Gemini (D-36). The keys are `Groq` (and optionally `Groq2` and `Groq3`) and `GeminiApiKEy` in `backend/.env`, which is never committed |
| Database | PostgreSQL, with PostGIS for positions and pgvector for AI search |
| Ontology | PostgreSQL tables: need → criterion → evidence → score |

Chatbots read scores from the database with normal queries. RAG is for reports, reviews and accessibility guidance, so that a score is never invented.

### 8.3 Agree before splitting up

- [x] Database schema (section 8.8)
- [x] API contract between the backend, the interfaces and the AI ([backend/openapi.json](backend/openapi.json))
- [ ] Basic colours and shared components

Each interface can now start with fake data: [backend/README.md](backend/README.md) shows how to run a fake API from the contract.

### 8.4 Work plan per person (*Proposed*)

The areas are decided (D-21, D-23). The tools, screens and order below are proposals that each owner can adjust in a PR. Items marked with a `Q-xx` wait for that answer.

**Shared by the three interfaces:** React, TypeScript, Vite, Tailwind CSS, React Router, TanStack Query for API calls, react-i18next for languages.

#### Aziz: AI (with the backend below)

- **Stack:** Python, FastAPI, Gemini API, pgvector, a multilingual embedding model such as BGE-M3, pytest.
- **Builds:**
  - Ontology tables and their content: needs, criteria, evidence, scores.
  - Audit chatbot: guides the visit, suggests questions for staff, turns messages into recorded criteria, lists what is still missing, then suggests scores with reasons.
  - User assistant (section 8.9): answers questions, recommends places, acts on the map, and says so when it does not know.
  - Voice: speech to text and text to speech.
  - RAG over reports, reviews and accessibility guidance.
  - Bad-word filter for French, Arabic, Derja (Arabic and Latin script) and English.
- **Does not build:** chat screens, score publishing.
- **Needs from others:** sample audits (Fatma).
- **Order:** ontology, audit chatbot, user assistant with map actions, voice, bad-word filter, RAG.
- **Done when:** a set of test conversations in each language gives correct criteria, and no answer contains a score that is not in the database.

#### Aziz: backend and database

- **Stack:** FastAPI, SQLAlchemy, Alembic, PostgreSQL with PostGIS and pgvector, JWT login, S3-compatible image storage, Docker Compose, pytest, GitHub Actions.
- **Builds:**
  - Schema, migrations and a script that loads the sample data.
  - API with automatic documentation. Data and endpoints are outlined in section 8.8.
  - Permissions for the three roles (D-27).
  - Search by position, such as places near the user or inside the visible map.
  - Hosting and automatic checks on each PR.
- **Keeps separate:** AI logic has its own module in the same FastAPI project, so the rest of the API works even when the AI is unavailable.
- **Needs from others:** the data each screen needs (interface owners).
- **Order across backend and AI:**
  1. Schema, ontology tables and API contract, with example responses so the interfaces can start.
  2. Login and roles, establishments and requests.
  3. Audits and the audit chatbot, then score confirmation and reports.
  4. User assistant: questions, map actions and recommendations from the database.
  5. Voice, starting with French, and Derja tests.
  6. Reviews, images and the bad-word filter.
  7. RAG, promo codes, hosting.
- **Done when:** the full core flow (section 3) works through the API, and tests prove that businesses and users never receive an auditor's identity.

**Risk:** the backend and the AI now depend on one person, and the three interfaces wait for both. To reduce it: publish the API contract first, keep the core flow ahead of everything else, and host a first version early instead of at the end.

#### Mariem Barhoumi: user app and map

- **Stack:** shared stack, MapLibre, vite-plugin-pwa. Component tests with Vitest, jsdom and Testing Library (development only); plain logic keeps `node --test`.
- **Screens:** map, establishment page, write a review, login and sign-up, chat.
- **Builds:**
  - The map, moved from the prototype to React, with establishments and score indicators.
  - Establishment page with the overall score, the three need scores, reviews and promo codes.
  - Review form with stars, comment and image, and a clear message when the filter blocks it.
  - Assistant panel: chat, microphone button, read-aloud controls, and running the map actions it receives (section 8.9).
  - Translation setup shared by the three interfaces, and the right-to-left layout.
- **Does not build:** chatbot answers, the filter itself.
- **Needs from others:** components (Hiba), establishment, review and chat APIs (Aziz).
- **Order:** map in React with fake data, establishment page, login and reviews, chat, installable app.
- **Done when:** a visitor can find a place and read its scores without an account, then log in and post a review, on a phone, in French and in Arabic.

#### Fatma: admin interface

- **Stack:** shared stack, TanStack Table, React Hook Form with Zod.
- **Screens:** login, dashboard, business details, request details, audit chat, score confirmation.
- **Builds:**
  - Lists of business accounts and requests, with filters by status (section 6).
  - Audit chat designed for a phone and discreet enough to look like ordinary messaging, because visits are undercover.
  - Score confirmation: each suggested score with its reasons and recorded details, editable before publishing.
  - Sample audits for the demo, clearly identifiable as sample data (the sample places are in `backend/app/sample/`, D-32).
- **Does not build:** the audit chatbot's questions and score suggestions.
- **Needs from others:** components (Hiba), accounts, requests and audit chat APIs (Aziz).
- **Order:** dashboard with fake data, request details, audit chat, score confirmation.
- **Done when:** an auditor can open a request, complete a visit on a phone, correct a score and publish it.

#### Hiba: charte graphique and business interface

- **Stack:** Figma, Tailwind theme, React Aria Components for accessible behaviour (*Proposed*), a preview page in `packages/ui` instead of Storybook, then the shared stack with React Hook Form and Zod. axe and a screen reader for accessibility.
- **Builds first:**
  - Logo, colours, typography, icons and map indicators.
  - Shared components: button, field, card, score badge, stars, chat message, status label.
  - Mock-ups of the main screens for the three interfaces.
- **Builds next, the business interface:**
  - Sign-up, login and the opening request, with the establishment's details and its position on a map.
  - Dashboard showing the status of each request (section 6).
  - Report with the overall score, the three need scores and the recorded details behind them.
  - List of the establishment's reviews (Q-09).
  - Update request, describing the services added since the last visit.
  - Creation and list of promo codes (D-38).
- **Throughout:** accessibility checks on the three interfaces, the demo scenario and the pitch.
- **Does not build:** score calculation, the content of the report.
- **Needs from others:** the list of components each interface requires (Mariem Barhoumi, Fatma), accounts, requests, reports, reviews and promo code APIs (Aziz).
- **Order:** colours and typography, shared components, mock-ups, business screens with fake data, accessibility review, demo.
- **Done when:** the three interfaces use the same components, scores are never shown by colour alone, and a business can go from sign-up to reading its report without seeing anything that reveals the auditor or the exact visit time.

### 8.5 Where the work meets (*Proposed*)

| Shared item | Owner | Used by |
| --- | --- | --- |
| Database schema | Aziz | Everyone |
| API contract (OpenAPI) | Aziz | The three interfaces |
| Chat message format, including map actions | Aziz | Mariem Barhoumi, Fatma |
| Shared components and theme | Hiba | Mariem Barhoumi, Fatma |
| Translation files | Mariem Barhoumi | The three interfaces |
| Sample data | Fatma | Everyone |

A change to a shared item needs a review from at least one person who uses it.

### 8.6 Repo organisation (*Proposed*)

```
apps/user        User app, with the map moved from the first prototype
apps/admin       Admin interface
apps/business    Business interface
apps/landing     Landing page, with links to the three apps
packages/ui      Shared components and theme
packages/i18n    Interface languages (react-i18next): French, Arabic, English, one file per app
backend/         FastAPI project, with the AI in its own module
tools/api-types  Generates the API's TypeScript types from backend/openapi.json
```

- The repo root uses npm workspaces for `apps/*`, `packages/*` and `tools/*`: run `npm install` once at the root, then scripts such as `npm run dev:user`. An app can import `@dauphine-ey/ui`.
- `packages/i18n` sets the language and the direction (`dir`) for all three apps, and gives the same language to the components of `packages/ui`. Each app has its own texts in `locales/<language>/<app>.json`; how to add the admin or business texts: [packages/i18n/README.md](packages/i18n/README.md). `npm test` checks them.
- `tools/api-types` is a workspace of its own because openapi-typescript still needs TypeScript 5, while the apps use TypeScript 7. The admin and business apps can add their own output to it.
- `packages/ui` already holds the theme, the first shared components and a preview page (`npm run ui`). How to use them: [packages/ui/README.md](packages/ui/README.md).
- One branch per task, named `area/short-description`, such as `admin/request-list`.
- No direct pushes to `main` once the work is split. Each PR is reviewed by one other person.
- Passwords and API keys stay in a local `.env` file and are never committed.

### 8.7 Phases (*Proposed*)

The demo is on the evening of 2026-12-12.

| Phase | Goal | Result |
| --- | --- | --- |
| 1. Foundations | Schema, API contract, theme, repo set up | Everyone can work on their own |
| 2. Separate work | Interfaces with fake data, API and audit chatbot | Each part works alone |
| 3. Connection | Replace fake data with the real API | The core flow works from end to end |
| 4. Demo | Sample data, accessibility, fixes, rehearsal | Ready for the jury |

If time runs short, keep the core flow first: request, audit, confirmed score, place on the map, report. Promo codes, RAG and update requests can come later.

### 8.8 Backend

**Built:** the database schema, the ontology content, the API contract with example responses, and the health and ontology routes. Run instructions are in [backend/README.md](backend/README.md).

**Built since:** login (Argon2 passwords, expiring JWTs), the three roles on every protected route, business establishments and requests, the admin request and account routes, the map search and place details. A place appears on the map only with a confirmed audit, and a place with several confirmed audits shows the last one.

**Built since:** the audit: conversation with Gemini, evidence, suggested scores, confirmation and business report. A visit can be finished by hand when the AI is unavailable.

**Built since:** the bad-word filter, `backend/app/moderation`: rules and word lists in code, no AI and no external service. The review route calls it.

**Built since:** reviews: posting with an image, public and business lists, reports, and hiding by an admin (D-34). Images are drawn again as a new file, without any metadata, and kept outside the database.

**Built since:** hosting preparation: a production image of the API (`backend/Dockerfile`), stricter settings outside local development, and a trusted proxy setting for the login limit. Nothing is hosted: the options are compared in [docs/HOSTING.md](docs/HOSTING.md) (Q-02).

**Built since:** automatic checks on each pull request and on `main`: the backend tests with the contract, the type check and build of the interfaces, and a search for committed secrets (`.github/workflows/checks.yml`).

**Also built:** the user assistant, speech to text, text to speech, and promo codes.

The contract is [backend/openapi.json](backend/openapi.json). Changing it needs a review from someone who uses it (section 8.5). Details not covered by a decision are *Proposed*.

**Main data**

| Data | Table | Contains | Notes |
| --- | --- | --- | --- |
| Account | `accounts` | Email, hashed password, role, name shown, language | Roles: user, business, admin (D-27) |
| Establishment | `establishments` | Name, category, description, address, city, phone, position, owner account, visible on map, sample data or not | Several per business account (D-29). Hidden from the map by default. Category is free text, and the real list is not decided yet (D-32) |
| Request | `requests` | Establishment, type (opening or update), status, message, rejection reason, dates | Statuses in section 6. The database refuses a rejection without a reason |
| Audit | `audits` | Request, auditor, status, planned, start, end and confirmation times | One per request. For admins only |
| Audit message | `audit_messages` | Audit, author (auditor or chatbot), text, language, time | For admins only |
| Need, criterion, result | `needs`, `criteria`, `results` | The ontology (section 5) | Names are in `need_names`, `criterion_names` and `result_names`, one row per language. Arabic names need human review |
| Links | `criterion_needs`, `criterion_results` | Needs a criterion counts towards, and results it allows | Each link to a need says if it is confirmed or still proposed. No weights (D-31) |
| Evidence | `evidence` | Audit, criterion, result, note, extra details, source message | One per criterion and audit. No row means "not checked yet" |
| Score | `scores` | Audit, need (empty for overall), suggested value, confirmed value, reason | Out of 10. Keeps both values. The suggestion can be empty if the AI was unavailable |
| Review | `reviews` | Establishment, account, stars (1 to 5), comment, image name, date, hidden date | Saved only after the bad-word filter. Hidden reviews are seen by admins only (D-34) |
| Review report | `review_reports` | Review, account, reason, date, handled date | One per account and review. For admins only, and they do not see who sent it |
| Promo code | `promo_codes` | Establishment, code, description, validity dates | Displayed only (D-38) |
| Document chunk | `document_chunks` | Source, text, language, embedding, embedding model | For RAG. The embedding size is free until a model is chosen |

**Results of a criterion** (*Proposed*): `met`, `partly_met`, `not_met` and `not_applicable`, shown as "Suitable", "Partly suitable", "Not suitable" and "Not applicable". The same four apply to every criterion. Service dogs are noted in the details of the animal criterion.

**Need codes:** `mobility`, `vision` and `hearing`, the same as in `packages/ui`.

**Language codes:** `fr`, `ar`, `en`, and Derja as `aeb-Arab` (Arabic script) or `aeb-Latn` (Latin script). Derja codes are for chat messages only: the interface language is `fr`, `ar` or `en` (D-35).

**Main endpoints** (all start with `/api`)

| Area | Endpoints | Who |
| --- | --- | --- |
| Health | Check the API and the database | Public |
| Ontology | Needs, criteria and results, with their names | Public |
| Login | Sign up, log in, current account | Everyone |
| Map | Establishments in the visible area or near a position, establishment details | Public |
| Reviews | List, image; create, report | Public; logged-in users |
| User assistant | Send a message, get text, map actions and the places behind the answer | Public |
| Voice | Speech to text, text to speech | Public, with a request limit |
| Business | Own establishments, opening and update requests, report, reviews, promo codes | Business, own data only |
| Admin | Accounts, requests, plan a visit or reject, reported reviews, hide or keep a review | Admin |
| Audit | Start, messages, evidence, suggested scores, confirm | Admin |

- Chat messages have the same shape in both chats: `id`, `author`, `text`, `language`, `created_at`.
- Evidence can be recorded and scores confirmed by hand, so a visit can be finished when the AI is unavailable.

**Waiting for an answer**

| Subject | Question | What the schema does for now |
| --- | --- | --- |
| Further criteria | Q-05 | New criteria are rows in the ontology |
| Replies to reviews, contested scores | Q-09 | Nothing stored |
| Categories of establishment | D-32 (sample only) | Free text. Sample data uses `cafe`, `restaurant`, `shop` and `museum` |
| Audit photos | Q-13 | Nothing stored |
| Sending a rejected request again | Q-20 | Each request is separate, so either answer is possible |

**Choices made while building (*Proposed*)**

- An update request is refused with 409 while another request of the establishment is open (`pending`, visit planned or visited), with the same words at every stage. It is also refused for an establishment that was never published, so Q-20 stays open.
- An admin can reject a request that is pending, visit planned or visited. The business sees only the rejection and its reason.
- A visit can be planned only for a `pending` request. Any other status change answers 409.
- `distance_m` was added to the map places (empty without a near position). `min_score` applies to each chosen need, or to the overall score without a need.
- Login: an unknown email and a wrong password both answer 401 `invalid_credentials`. 5 failed attempts per email and address, or 30 per address, in 15 minutes give 429. Counts are kept in memory, so each process counts alone. The address is the one of the connection; behind a hosting proxy, `TRUSTED_PROXY_HOPS` says how much of `X-Forwarded-For` to believe (0 by default). Admins are created with `python -m app.create_admin`.

**Choices made while building the audit (*Proposed*)**

- The model is `gemini-3.8-flash`, a setting (Q-02). It is called through Google's Interactions API with `store=False`, so conversations are not kept there as interactions.
- The admin who starts a visit becomes its auditor, even if another one was planned.
- The conversation is open until the scores are asked for, which ends the visit. Evidence can still be corrected by hand until the confirmation.
- The AI must quote the auditor's words for each criterion it records. The code refuses a criterion whose quote is not in the message.
- Confirming needs the ten criteria (D-14, D-15). "Not applicable" counts as recorded. Until then, the suggestions name what was not checked.
- Criteria that are missing or not applicable are never sent to the AI for scoring, so they cannot change a score. A need without usable evidence gets no suggestion.
- Correcting evidence after the suggestions keeps the suggested values but removes the reasons it makes wrong.
- The confirmation accepts optional `reasons`, so the auditor can correct a text of the AI before the business reads it.
- Notes and reasons are written in the language of the business account (Arabic or French instead of Derja, until sentences are reviewed).
- Sentences of the AI that mention a date, a time, the auditor, an employee or what someone said are removed. Text typed by an auditor is never changed. *Idea, not built:* warn the auditor before confirming when their own text contains such a sentence.
- A message sent while the AI is unavailable is kept, and read with the next one.

**Choices made while building the bad-word filter (*Proposed*)**

- The module returns whether the comment is accepted and each refused part with its position in the original text, its category (insult, sexual, hate, threat) and the list that matched. The route answers 422 `bad_words` as in the contract, which has no field for positions: sending them needs a change of the contract, not made here.
- Lists: `app/moderation/words/`, one file per language (French, English, standard Arabic, Tunisian in Arabic letters, Tunisian in Latin letters). The Arabic and Tunisian lists are *Proposed* and **not reviewed by native speakers**; `words/REVIEW.md` says what to check.
- The filter ignores capitals, accents, Arabic diacritics and letter variants, repeated letters, separators between letters, digits and symbols used as letters, and arabizi spelling variants. It matches whole words and their real forms, so an innocent word that contains a bad word is accepted.
- A word that is also needed to talk about disability or service dogs (dog, blind, deaf, autistic, wheelchair...) is never refused alone. It is refused only after an insulting frame ("espèce de", "يا", "you stupid"). When a word is both ordinary and insulting, the lists accept it. Some strong profanity is refused even as a complaint ("this place is shit").
- A user quoting an insult they received is refused too: the filter reads words, not intent.
- Texts of real users from public corpora were used only to check the lists on a local computer. None is in the repository.

**Choices made while building the reviews (*Proposed*)**

- Reporting needs a user account, like posting. A business cannot report a review: it was not decided. One report per account and review, with a reason in free text.
- An admin hides a review or keeps it. Both close its reports. A hidden review can be shown again.
- Limits: 10 reviews in 24 hours per account, 30 attempts and 20 reports an hour. An account can post several reviews on the same place.
- A user cannot edit or delete a review yet. *To decide:* they should be able to remove their own text and image.
- The API has no field for a description of the image, so a screen reader only hears that there is a photo, without its content. *To decide:* ask the author for a short description (issue #26).
- Images: JPEG, PNG or WebP, 10 MB at most, saved as a JPEG of 1600 pixels at most. They are given by the API, not by the storage, so that hiding a review also hides its image.
- Online without image storage, posting an image answers 503 `images_unavailable` and reviews without an image still work. The storage service is not chosen (Q-02).
- The bad-word filter reads the comment only. The name shown beside a review is not filtered, and nothing looks at the content of an image: both rely on reports.

**Rules the backend enforces**

- A visit whose request was rejected cannot start or continue.
- Only the auditor's confirmation publishes. The AI returns text and has no tool.

- What a business receives about a request is identical before and after a visit is planned or done, until it is published or rejected (D-30). This includes dates, the order of lists and error messages.
- An establishment appears on the map only after its scores are confirmed.
- During an update request, the last confirmed scores stay visible until the new ones are confirmed.
- A business can only read and change its own data.
- Responses to businesses and users never include the auditor, the audit messages or the exact visit time. Tests check this in the contract. Notes and reasons are typed or generated text, so they must not mention them either.
- Image location and device details are removed on upload.
- Reviews and the public chat have a request limit, to prevent abuse and AI costs getting out of control.

### 8.9 User assistant and voice

Decided: what the assistant does, its four languages, and voice in both directions (D-25, D-26). The design below is *Proposed*.

**One request, step by step**

1. The user speaks or writes. Speech is turned into text, which the user can see and correct.
2. The assistant works out the need, the place type and the area. If something important is missing, it asks one short question.
3. It calls tools to get facts. It never answers about a place from memory.
4. It returns a short text and, when useful, actions for the map.
5. The app shows the text, moves the map, and reads the answer aloud if voice is on.

**Tools the assistant can call** (read-only, public data)

| Tool | Use |
| --- | --- |
| Search places | By need, minimum score, criterion, category and position |
| Place details | Scores, recorded criteria, reviews, active promo codes |
| Recommend | Ranked places with the facts behind each one |
| Search texts | RAG over published reports, reviews and guidance |

**Map actions it can return**

| Action | Effect |
| --- | --- |
| `show_places` | Highlight a list of places |
| `focus_place` | Move to a place and open its page |
| `move_map` | Go to a city or area |
| `set_filters` | Show only places matching a need or criterion |
| `clear` | Return to the normal map |

The backend checks every action before sending it, for example that the place exists and is published. The app only runs actions from this list. Every action can be undone, and the same information is available without the map.

**Recommendations:** the code filters and ranks places by the person's needs, their scores, the confirmed criteria and distance. The AI explains the result but does not invent the ranking. A serious barrier for the stated need is always mentioned.

**Needs and privacy:** the needs a person mentions are used for the conversation. Messages are kept for a year for the team's analysis, without the account, the address or the position, and with emails, numbers and the name given masked (section 4.2). The person can refuse. Position is used only with permission. The AI gets the governorate only, never the exact position.

**Languages:** the assistant answers in the language the person uses, French, Arabic, Derja or English, whatever the interface language. Derja appears only in the chats, never in the interface (D-35). For Derja, the assistant answers in the person's script: Arabic letters, or Arabizi (Latin letters with digits for some sounds, such as "3aslema"). The chat shows each message in its own direction (`textDirection` in `packages/i18n`).

**Voice**

| Layer | Role | Notes |
| --- | --- | --- |
| Speech to text | Turns a recording into text | The user presses a button to talk. Recordings are not kept |
| Text to speech | Reads answers aloud | Can be stopped, replayed and switched off. Text is always shown |

- Voice is optional: everything works by text, for people who cannot hear or speak.
- Our earlier project has a local voice service (FastAPI, faster-whisper, Piper) for French, English and Arabic that can serve as a starting point. It has no Tunisian voice.
- What we learned about Tunisian in the earlier project is in [docs/TUNISIAN.md](docs/TUNISIAN.md).
- Gemini listens and speaks, for the four languages (D-40). Tunisian is not in Google's list of supported languages: it works, but Google does not promise it. It still needs a test with real people on real phones.
- We give Gemini a list of words (accessibility, cities, names of the places), so that it writes them as we do. The list is in `backend/app/ai/guidance.py`.
- The sound of an answer is kept in a folder of the server, without its text, so that the same sentence plays at once. The last 500 are kept (*Proposed*).
- **Privacy:** on Google's free plan, Google can use what we send to improve its products. This is accepted for the demo only. Before real users, move to a paid plan or another tool: Google's terms forbid sending personal or sensitive information on the free plan, and require a paid plan for apps offered to users in the European Economic Area, Switzerland or the United Kingdom (read on 2026-12-12). The chat says that messages go to Groq or Google, and that the voice goes to Google.
- With the fake API, the app reads answers with the browser's voices and returns a fixed transcription.

## 9. Decisions

| ID | Decision | Date |
| --- | --- | --- |
| D-01 | The first version is a demo for a school / EY challenge | 2026-12-12 |
| D-02 | Launch area is Tunisia | 2026-12-12 |
| D-03 | Three roles: user (mobile app), admin, business | 2026-12-12 |
| D-04 | Scores are shown as one overall score plus one per need | 2026-12-12 |
| D-05 | Four needs are scored: mobility, autism / sensory, vision, hearing. **Replaced by D-52** | 2026-12-12 |
| D-06 | Auditors visit undercover. Confirmed with D-33: the associations visit undercover too | 2026-12-12 |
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
| D-19 | The team of five and their areas are set (section 8.1). **Replaced by D-21** | 2026-12-12 |
| D-20 | Stack: React, Tailwind CSS, a PWA for users, MapLibre, FastAPI, and PostgreSQL with PostGIS and pgvector (section 8.2) | 2026-12-12 |
| D-21 | Aziz builds the backend and database as well as the AI. Mariem Zitouna does not work on the backend. Other areas are unchanged | 2026-12-12 |
| D-22 | Mariem Zitouna builds the business interface. Hiba focuses on the charte graphique, shared components, accessibility and the demo (answers Q-17). **Replaced by D-23** | 2026-12-12 |
| D-23 | The work is split between four people: Aziz, Mariem Barhoumi, Fatma and Hiba. Mariem Zitouna is not part of the split, and Hiba builds the business interface | 2026-12-12 |
| D-24 | The AI uses the Gemini API. Since D-36, Gemini is the last of three models asked | 2026-12-12 |
| D-25 | The user assistant answers questions about the map, acts on it and recommends places, in French, Arabic, Derja and English (answers Q-01) | 2026-12-12 |
| D-26 | The project includes speech to text and text to speech | 2026-12-12 |
| D-27 | All admins have the same permissions. Any admin can carry out a visit, confirm scores and manage accounts (answers Q-03) | 2026-12-12 |
| D-28 | Request statuses are pending, visit planned, visited and published, plus rejected with a reason the business can read. The business sees both visit stages as "in progress" (answers Q-06). **The last sentence is replaced by D-30** | 2026-12-12 |
| D-29 | One business account can manage several establishments (answers Q-11) | 2026-12-12 |
| D-30 | A business gets no sign that a visit is coming. It sees its request as pending until it is published or rejected | 2026-12-12 |
| D-31 | Scores have no formula and no weights. The AI suggests each need score and the overall score from the recorded evidence, with reasons, and the auditor confirms all five (section 5.4, answers part of Q-05) | 2026-12-12 |
| D-32 | The demo sample covers Tunis, Ariana, Ben Arous and, since 2026-12-13, their northern and southern suburbs, with cafés, restaurants, shops and museums (answers Q-12 for the sample only). The cities and categories for the real launch are not decided yet | 2026-12-12 |
| D-33 | The associations are the people who carry out the visits for us, with our platform, and **undercover like any auditor**: D-06 and D-30 stay, so a business sees nothing about a visit. An admin reviews and publishes. For the demo, the association space runs on the fictional server; its backend is not built | 2026-12-12 |
| D-34 | A review appears at once if it passes the bad-word filter. Users can report it, and an admin can hide it (answers Q-08) | 2026-12-12 |
| D-35 | Tunisian Derja is used only by the chatbots, not in the interface, in both Arabic script and Latin script (Arabizi). The chatbot answers in the script the person uses. The interface languages are French, Arabic and English (answers Q-07) | 2026-12-12 |
| D-36 | Groq answers first (`openai/gpt-oss-120b`, then `qwen/qwen3.8-27b`), and Gemini is the backup. Free plans only for the demo: no budget | 2026-12-12 |
| D-37 | Voice: people can speak to the assistant (Whisper on Groq). Answers are read aloud by the voices of the device in French, English and Arabic. Tunisian answers are written only, until a good voice is found. **Replaced by D-40** | 2026-12-12 |
| D-38 | A promo code is a text that a business adds, and that users see when they open the place. Nothing checks or counts its use, and no admin approves it (answers Q-10) | 2026-12-12 |
| D-39 | A place is not published while a criterion is unchecked. The admin can ask for details | 2026-12-12 |
| D-40 | Gemini is the only voice tool: it turns speech into text (`gemini-transcribe-1`) and reads the answers aloud in the four languages. The microphone has no other tool behind it: when Gemini cannot answer, the person types. The sound of the answers is saved to be played again. We do not use several keys of one provider to get around its limit (answers Q-18) | 2026-12-12 |
| D-41 | A position that the person shares is kept in the page's memory and sent with each message, so the assistant does not ask for the city again. It is never saved. The button is disabled while the browser blocks the position. The microphone stops by itself when the person finishes speaking | 2026-12-12 |
| D-42 | When the person asks by voice, the answer is read aloud by itself. They still check the text and press send. It can be stopped, and starting the microphone stops it | 2026-12-12 |
| D-43 | An admin creates the account of each association member and gives them the password, shown once. The member sees only the visits given to them, carries them out with the audit assistant, and can never publish (section 4.4, answers most of Q-22) | 2026-12-12 |
| D-44 | Every review picture is checked by Gemini before it is saved: sexual, violent, hateful or insulting pictures and private documents are refused. If the check is unavailable, the picture is refused and the review still works without it | 2026-12-12 |
| D-45 | The assistant can search by meaning in the published texts: reports, visible reviews, and how the map works. It shows its sources. Private texts are never indexed, and the scores always decide which places are recommended | 2026-12-12 |
| D-46 | The sample data covers every app: 39 published places and 4 others, reviews, promo codes, an update request, a visit waiting for the admin, and accounts for each role (`backend/README.md`) | 2026-12-12 |
| D-47 | The three apps can be installed and open without a network. Only their own files are kept on the device, never an answer of the server. The icon is temporary (Q-16) | 2026-12-12 |
| D-48 | The demo is online under the temporary name "Incluvia": three sites on Cloudflare Pages, and the API on a computer of the team behind a tunnel ([docs/HOSTING.md](docs/HOSTING.md), option D). The hosting of a real launch stays open (Q-02), and so does the name (Q-16). | 2026-12-12 |
| D-49 | Everyone runs the same version with `python run.py`: the sample data is in the repo, and the AI keys are not. They are kept on Cloudflare, behind a relay with an access key given in private (`backend/scripts/online_ai.js`) | 2026-12-12 |
| D-50 | The landing page takes the main address, `incluvia.pages.dev`, and the map moves to `incluvia-map.pages.dev` at the next publication. It is made for visitors first, then businesses, under the temporary name "Incluvia" (Q-16 stays open) | 2026-12-12 |
| D-51 | Every app shows the name "Incluvia". The repository is called `incluvia` too. "Dauphine-Ey" stays the name of the packages, the database and the settings saved on devices: renaming those would log people out and lose their choices (answers part of Q-16) | 2026-12-13 |
| D-52 | Three needs are scored: mobility, vision and hearing. Autism is dropped: after some research, it is deeper than this project can cover honestly. Each place has four scores: the overall one and one for each need. The ambiance is still recorded on every visit, as general information that counts towards no need: it can change the overall score, and people can ask for a quiet place. The bad-word filter still refuses insults that use the word (replaces D-05) | 2026-12-13 |
| D-53 | The voice is a soft, young woman (Gemini voice "Leda"), the same in the four languages. When a Gemini key has no quota left, the next one (`dauph5`, `dauph6`) is asked for the same model and the same voice, never a cheaper model | 2026-12-13 |

## 10. Open questions

| ID | Question | Needed before |
| --- | --- | --- |
| Q-02 | Which Gemini model and hosting do we use? *Proposed:* `gemini-3.8-flash`, on a paid key: the current key is on the free tier, limited to 20 requests a day for this model (measured on 2026-12-12), which is about one or two visits, and Google may use free-tier data to improve its products. *Proposed* hosting: Render (API) with Neon (database), both free and in Frankfurt; other options in [docs/HOSTING.md](docs/HOSTING.md). Do we keep the Esri imagery (Satellite style) and OpenFreeMap (free, without guarantee of service)? Their terms must be checked before a public launch. | AI work and deployment |
| Q-05 | Which criteria do we add to the confirmed list (section 5.1)? Section 5.2 lists some to consider. The calculation is settled (D-31). | Sample audits |
| Q-09 | Can a business reply to reviews or contest its score? | Business space |
| Q-13 | Can auditors take photos, and are these shown in the report? | Audit chatbot |
| Q-14 | Is the service free for businesses? | Business space |
| Q-16 | Is "Incluvia", shown in every app since D-51, the final name? Which logo goes with it? | Branding |
| Q-19 | Do auditors also need voice during a visit? | Audit chat |
| Q-20 | After a rejection, can a business correct and resend its request, or must it create a new one? | Request logic |
| Q-22 | Part of D-33 still exists only in the demo of the admin app: an association that accepts or declines, the list of its regions and expertise, contradictions, unknown criteria, and a second audit after a refused report. Are they needed? Accounts and visits are built (D-43). | Later version |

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
| 2026-12-12 | Direct commit | Added the proposed work plan per person (sections 8.4 to 8.7) |
| 2026-12-12 | Direct commit | Moved the backend to Aziz (D-21) and added the backend outline (section 8.8) |
| 2026-12-12 | Direct commit | Assigned the business interface to Mariem Zitouna (D-22) |
| 2026-12-12 | Direct commit | Split the work between four people and returned the business interface to Hiba (D-23) |
| 2026-12-12 | Direct commit | Chose the Gemini API (D-24) and added the environment file example |
| 2026-12-12 | Direct commit | Added the user assistant, map actions and voice (D-25, D-26, section 8.9) |
| 2026-12-12 | Direct commit | Added the Tunisian language findings and a corpus download script |
| 2026-12-12 | ui/theme-and-components | Added `packages/ui`: theme, first shared components and a preview page (sections 8.4 and 8.6) |
| 2026-12-12 | ui/theme-and-components | Added comfort settings in `packages/ui`: calm mode, text size and text spacing, kept on the device only |
| 2026-12-12 | ui/theme-and-components | Adjusted the score colours after colour-blindness simulations, and added a colour-blindness simulator to the preview page |
| 2026-12-12 | Branch `user/map-react` (issue #2) | Set up npm workspaces and the user app project in `apps/user`, without the map yet (sections 4.1 and 8.6) |
| 2026-12-12 | Branch `user/map-react` (issue #2) | Moved the map to React in `apps/user`, removed `map/`, and proposed leaving out the satellite flight mode (section 4.1) |
| 2026-12-12 | Backend foundations (issue 1) | Added the database schema, ontology and API contract. One admin role, request statuses and several establishments per account are decided (D-27 to D-30). Added Q-20 |
| 2026-12-12 | Backend accounts and requests | Built login, roles, business and admin requests and the map search. Added the proposed choices in section 8.8. No decision changed |
| 2026-12-12 | Audit chatbot and report | Built the audit, suggested scores, confirmation and business report. Scores have no formula (D-31, section 5.4). Q-05 now covers only further criteria. Added the proposed choices in section 8.8 |
| 2026-12-12 | Bad-word filter (A9) | Built `backend/app/moderation`: filter, word lists in five languages (Arabic and Tunisian *Proposed*, not reviewed by native speakers) and tests. Not connected to the review route yet. No decision changed |
| 2026-12-12 | Backend sample data (A3) | Added `python -m app.sample.load`: fictional places in Tunis, Ariana and Ben Arous, in four categories (D-32). Q-12 answered for the sample only |
| 2026-12-12 | Fixes after review | Report sentences about hearing ("audition", "auditif") are no longer removed as if they named the auditor. The bad-word filter refuses more insults aimed at disabled people and accepts "ya kelb l mousa3da" (guide dog). No decision changed |
| 2026-12-12 | Automatic checks (A2) | Added checks on each pull request and on `main`: backend, frontend and committed secrets (section 8.8). No decision changed |
| 2026-12-12 | Hosting preparation (A2) | Added the API image, production settings, the trusted proxy setting and a comparison of hosting options. Hosting stays open (Q-02). No decision changed |
| 2026-12-12 | Branch `business/interface` | Added the business app in `apps/business` on fake API data: sign-up, login, opening request with a map position, dashboard, requests and update requests, visit report, reviews and promo codes, in French, Arabic and English (section 4.3). Large score badges now wrap on narrow screens in `packages/ui`. Then connected to the real backend (`VITE_API_URL`; without it, the fake data stays). Every app and the assistant now know the ten categories a business can choose. Promo codes go through the bad-word filter, and capital letters no longer make a second code (D-38). No decision changed |
| 2026-12-12 | Branch `admin/association-audits` | Built the admin app and the association audit workspace in `apps/admin`, with a fictional server for the demo and the tests. Proposed D-33 (associations instead of undercover visits), section 4.4, and Q-21 and Q-22. D-06 stays decided until the owner confirms. The proposed TanStack Table is not used: the lists are short, and a plain table does the job |
| 2026-12-12 | Branch `admin/association-audits` | Admin app run against the real backend. Planning a visit is now separate from opening it, the refusal form warns never to mention a visit (D-30), an expired session is explained, and categories are shown in French. No decision changed |
| 2026-12-12 | Reviews and images (#18) | Built reviews, images, reports and hiding in `backend/` (section 8.8). D-34 answers Q-08. No interface uses them yet |
| 2026-12-12 | Branch `admin/reported-reviews` | Added the reported reviews to the admin app: list, hide, keep, show again, and a count on the dashboard (D-34). No decision changed |
| 2026-12-12 | Branch `user/reviews` (issue #26) | Added login, sign-up and reviews to the user app: read, post with a photo, report. They needed a simple list of places and a first place page, to be completed in #19. French only until #20. No decision changed |
| 2026-12-12 | Branch `user/sample-places` (issue #2) | Showed 12 sample establishments with their scores on the map, and proposed the "Mon besoin" selector and the list view (section 4.1) |
| 2026-12-12 | Branch `user/place-page` (issue #2) | Added the establishment page with types generated from the API contract, and `tools/api-types` (sections 4.1 and 8.6) |
| 2026-12-12 | Branch `user/languages` (issue #2) | Derja is for the chatbots only and the interface is in French, Arabic and English (D-33, answers Q-07). Added `packages/i18n` and the user app in three languages with right-to-left Arabic (sections 4.1, 8, 8.6, 8.8, 8.9) |
| 2026-12-12 | Branch `user/reviews` (issue #2) | Added login, sign-up and the review form to the user app, with a fake API that follows the contract until the routes are built (section 4.1). Token in `sessionStorage` and a 5 MB image limit are *Proposed* |
| 2026-12-12 | Branch `user/reviews` (issue #2) | Accessibility fixes from the audit: refused review images are announced and the focus returns to the image button; heading levels of the error summary; a short visible "Déconnexion" on phones; no chat bubble on the login pages (section 4.1). Added Vitest, jsdom and Testing Library for component tests (section 8.4) |
| 2026-12-12 | Branch `user/reviews` (issue #2) | The fake API's average of stars is computed from their sum and number, and rounded only where it is shown |
| 2026-12-12 | Branch `user/reviews` (issue #2) | Kept the map or list view in the address, so going back from a place returns to the list (section 4.1, *Proposed*) |
| 2026-12-12 | Branch `user/reviews` (issue #2) | Grouped nearby markers so none covers another's score or focus outline (section 4.1, *Proposed*) |
| 2026-12-12 | Branch `user/reviews` (issue #2) | Kept the map credits ("© Esri…") always visible: written out instead of folded, and nothing over the map (card, list, panels, chat) covers them, in every width and language. Q-02 is still open: Esri's terms must still be checked before a public launch |
| 2026-12-12 | Branch `user/reviews` (issue #2) | Merged `main`. The decision on Derja (interface in French, Arabic and English; Derja for the chatbots only) is now D-32: it replaces the branch's former D-31, since `main` already uses D-31 for scores without a formula. Q-07 stays answered and out of section 10. Section 4.1 now says which API routes are built on `main` and which still answer 501 |
| 2026-12-12 | Branch `user/reviews` (issue #2) | Followed the updated API contract: regenerated the types, `invalid_credentials` for a wrong login, 403 `forbidden` when an account that is not a visitor posts a review, and `distance_m` (null) in the sample establishments (section 4.1) |
| 2026-12-12 | Branch `user/assistant` (issue #2) | Merged `main`, which now uses D-32 for the demo sample. The decision on Derja (interface in French, Arabic and English; Derja for the chatbots only, answers Q-07) is renumbered again, from D-32 to D-33, the next free number. Q-07 stays out of section 10 |
| 2026-12-12 | Branch `user/assistant` (issue #2) | Built the assistant's chat in the user app with a fake API that follows the contract: scripted answers from the sample places in the language and script of the message (D-33), map actions run in order (D-25), recommended places with their barriers, optional voice with the browser as a stand-in (D-26). Q-18 stays open (sections 4.1 and 8.9, *Proposed* choices marked) |
| 2026-12-12 | Branch `user/integrate-app` (issues #2, #19, #20, #26) | Merged `main` into `user/assistant` and connected the user app to the real backend: places, reviews, reports. Its screens replace the first, French-only version of #26. Added "Signaler", text kept after an expired session, categories in three languages, a message when places cannot be loaded, and a 10 MB image limit like the API's (section 4.1). The focus outline is blue on light pages, where yellow was too pale. The decision on Derja, D-33 in the rows of `user/languages` and `user/assistant` above, is now D-35: `main` uses D-33 and D-34 |
| 2026-12-12 | Branch `claude/demo-ai` (issues #17, #23, #25, #30, #35) | Groq first, then Gemini (D-36). Built the user assistant, speech to text (D-37) and promo codes (D-38), shown on the map card and higher on the page. The AI understands the request and writes the sentence, and our code chooses the places from the confirmed scores: a place under 5 out of 10 for a need is not recommended for it (*Proposed*). Settled D-33 (associations visit undercover) and D-39. Added 12 Tunisian messages written by Aziz as a test, and spellings of cities he checked ([docs/TUNISIAN.md](docs/TUNISIAN.md)) |
| 2026-12-12 | Branch `claude/gemini-voice` | Gemini replaces Whisper for speech to text, and reads the answers aloud in the four languages, with saved audio (D-40, answers Q-18). Corrected the privacy text of the chat, which now says that the voice goes to Google ([docs/TUNISIAN.md](docs/TUNISIAN.md)). After a test by Aziz: the microphone stops by itself, the position stays shared (D-41), and the assistant remembers the need, the city and the Tunisian of the conversation |
| 2026-12-12 | Branch `claude/voice-replies` | A spoken question gets a spoken answer (D-42) |
| 2026-12-12 | Branch `claude/finish-plan` (issues #28, #29, #31, #33, #34, #37) | Association accounts (D-43), picture check (D-44), search in published texts (D-45), sample data for every app (D-46), installable apps (D-47). Accessibility review: an automatic check of every page in French and Arabic, keyboard, and 320-pixel screens. Fixed the places hidden behind the banner on phones, the header on small screens, the focus on the business map, and scrolling in the chat. No screen reader and no person concerned has tested yet. Whole flow run with the real AI: a null character in an answer stopped a visit, now asked again. Added `gemini-lite` to the order of the AIs |
| 2026-12-12 | Branch `claude/finish-plan` | The demo is online on `incluvia.pages.dev`, with a health check and automatic restart (D-48) |
| 2026-12-12 | Branch `claude/short-logins` | `python run.py` sets up and starts the whole project, and the AI keys can be kept on Cloudflare (D-49). Short logins for the online demo. In the visit chat, Enter sends and short French with mistakes is no longer taken for Tunisian. Gemini Lite is now asked second: clearer Tunisian and a larger free limit than the second Groq model |
| 2026-12-12 | Branch `claude/visit-form-first` | Visit screen: the form with the ten criteria is now the main part, and the assistant is a side panel (a sheet on a phone). Its cards appear in the form, and the conversation links to them |
| 2026-12-12 | Branch `claude/landing-page` | Added the landing page (D-50, section 4.1) and the new address of the map. Its Arabic needs a native speaker's review ([packages/i18n/REVIEW.md](packages/i18n/REVIEW.md)) |
| 2026-12-13 | Branch `claude/honest-evidence` | Visit assistant: saying that a ramp, tables or toilets exist is no longer recorded as suitable, it asks whether they can be used. Notes and replies in the wrong language are refused, and "what next?" gets an answer. New Tunisian sentences in `guidance.py` need a native speaker's review |
| 2026-12-13 | Branch `claude/rename-incluvia` | Replaced the visible name "Dauphine-Ey" with "Incluvia" in the apps, their page titles and their installed names (D-51) |
| 2026-12-13 | Branch `claude/demo-suburbs` | Added 25 sample places in La Marsa, Gammarth, Sidi Bou Said, Hammam Lif, Ezzahra, Radès and Mégrine (D-32, D-46). The assistant knows these areas, looks in the areas around before another type of place, and reads "specialised equipment" without detail as a mobility need. `run.py` now adds new sample places to a database that already has some. The Tunisian spellings of the areas need a native speaker's check |
| 2026-12-13 | Branch `claude/more-groq-keys` | Up to three Groq keys (`Groq`, `Groq2`, `Groq3`): the next one is asked after a quota error or a refused key (D-36). The relay on Cloudflare holds them too (D-49) |
| 2026-12-13 | Branch `claude/remove-autism` | Removed the autism / sensory need from the database (migration `0004`), the API, the AI, the sample data and the four interfaces (D-52). Criteria without a need are shown under "Informations générales". After updating, run `python run.py --reset` once to replace the old sample texts. The changed Arabic needs a native speaker's check |
| 2026-12-13 | Branch `claude/softer-voice` | Softer and younger voice, and up to three Gemini keys for listening and reading aloud instead of a second voice model (D-53) |
| 2026-12-13 | Branch `user/accessibility-quick-fixes` | User app: map usable at 400 % zoom, comfort settings added, business text labelled, promo codes moved after the findings, "Mon besoin" renamed "Afficher les scores pour" (section 4.1). No decision changed |
| 2026-12-13 | Branch `user/accessibility-quick-fixes` | User app: map and places redesigned. Three map styles, search and filters, preview, a place opens in a panel over the map (summary, then full profile with the origin of each part), and the assistant answers about the open place (sections 4.1 and 8.9). `POST /assistant/messages` accepts an optional `establishment_id`. Scores and verification are unchanged |
| 2026-12-13 | Branch `user/accessibility-quick-fixes` | User app: preferences and first-visit questions, best matches with their reasons, pins with a verified tick, accessibility by dimension without an overall score or the sensory need, full-screen profile, comparison of places, account menu and link to the business app (sections 4.1 and 8.9). `GET /establishments/{id}` adds `verified_by`. 12 more sample places in 11 cities outside Greater Tunis (D-32, D-46). Scoring, verification and review rules are unchanged |
| 2026-12-13 | Branch `user/accessibility-quick-fixes` | Quality alerts for the admin (section 4.2): migration `0005`, routes under `/admin/alerts`, and sample reviews that show them. User app: assistant as a bar floating on the map, recommendations on the left, everyday questions answered without the AI, pastel purple, dark mode, "Voir plus" on places (section 4.1). Scores and verification are unchanged |
| 2026-12-13 | Branch `user/accessibility-quick-fixes` | Visitors' accessibility score for each need, problems reported in the comments on the profile (migration `0006`), and chat history kept on the device (section 4.1). The scores of the visits are unchanged |
| 2026-12-13 | Branch `user/accessibility-quick-fixes` | Messages to the assistant kept without their author and analysed for the admins (migration `0007`, `/admin/chats`, section 4.2). The assistant's bar is a sheet of frosted glass (section 4.1) |
| 2026-12-13 | Branch `claude/mariem-redesign` | Joined `user/accessibility-quick-fixes` with `main`: three needs everywhere (D-52), migrations renumbered `0005` to `0007`, and the ambiance back on the full profile under "Informations générales". No decision changed |
| 2026-12-13 | Branch `claude/relay-second-address` | The API tries the other addresses of the AI relay when one cuts the connection: a network did this to one address of Cloudflare, and the assistant stopped (D-49). No decision changed |
| 2026-12-13 | Branch `claude/trust-evidence` | Added the page `/trust` in the user app and the evidence in [docs/trust](docs/trust/README.md): AI uses, risks, personal data, standards used as references and what is missing. The chat now says that it is an AI and that messages go to Groq or Google, which was missing, and that messages are kept unless the person refuses. Updated for the redesign: three needs (D-52), messages kept for a year (section 4.2) and the new voice (D-53). The Arabic needs a native speaker's review. No decision changed |
| 2026-12-13 | Branch `claude/growing-message-box` | User app: the assistant's message field grows with its text, so that all of it can be checked before sending. The microphone is before the field, and the position is an icon after the send button. The map has no scale any more, and its credits fold into an "i" button after five seconds (they were always written out). They cannot be removed: the free map data asks for them. The installed apps open without a network on Cloudflare too (D-47): the kept page was refused there because of a redirect. The admin's tables are blocks on a tablet, where they were cut. No decision changed |
| 2026-12-13 | Branch `claude/rename-repo` | The GitHub repository is renamed from `Dauphine-Ey` to `incluvia` (D-51). The old address redirects to the new one |
