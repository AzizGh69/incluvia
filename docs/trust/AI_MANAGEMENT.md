# How we manage AI

***Proposed*** on 2026-12-12: the team has not adopted it yet. Inspired by the public description of ISO/IEC 42001. It covers the AI used in Incluvia, and is not a certified management system.

## Our rules

1. The AI suggests. A person decides what is published.
2. No score or fact about a place without recorded evidence.
3. We ask for the least data possible. An account never asks for a disability, and preferences stay on the device.
4. People know when they use an AI, what it can get wrong, and where their data goes.
5. Everything essential works without AI.
6. We write what we have not tested, and never claim a certification we do not have.

## Who does what

From [CONTEXT.md](../../CONTEXT.md), section 8.1.

| Subject | Person |
| --- | --- |
| Models, instructions, data sent, provider keys, security | Aziz |
| Score confirmation and audit screens | Fatma |
| Notices in the user app, in three languages | Mariem Barhoumi |
| Accessibility, what is said at the demo | Hiba |
| Final decision on a new AI use | *To be decided by the team* |

## Before changing an AI use

1. Write the change in [AI_TRANSPARENCY.md](AI_TRANSPARENCY.md) and [AI_RISKS.md](AI_RISKS.md).
2. If other data is sent, update [PRIVACY.md](PRIVACY.md), the note in the chat and the page `/trust`.
3. Run the tests and the Tunisian evaluation (`backend/scripts/evaluate_tunisian.py`).
4. Have the PR reviewed by another person.

## If something goes wrong

Turn the AI off by removing the providers' keys: the routes of the AI answer 503 and the rest works. An admin can hide a review. *Missing:* a contact address for the public, and a person on duty.

## What exists and what is missing

| Subject | State |
| --- | --- |
| List of AI uses, risks, limits | Written here for the first time |
| Decisions and their reasons | Exists: CONTEXT.md, section 9 |
| Automatic tests on each PR | Exists: `.github/workflows/checks.yml` |
| Rules adopted by the team, goals with figures | Missing |
| Contracts with AI providers | Missing: free plans |
| Follow-up of errors and of corrected scores | Missing |
| Training of auditors | Missing |
| Internal audit, then management review | Missing |

## Later, for a real certificate

1. Create the organisation that would hold it: a certificate belongs to an organisation.
2. Adopt the rules, buy the standard, and treat the missing points above.
3. Work this way for several months and keep the records.
4. Do an internal audit, then call an accredited body.
