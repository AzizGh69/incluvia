# Personal data

Read from the code on 2026-12-12, updated on 2026-12-13. **Not legal advice, and not a claim of compliance.** The demo uses fictional places, but anyone can create an account online.

## Which law?

- **Tunisian law 2004-63** comes first, because the project covers Tunisia. According to [a guide for companies](https://www.dpo-consulting.com/blog/tunisia-data-protection-lsaw): a declaration to the INPDP before processing (article 7), an authorisation to send data abroad (article 52), and stricter rules for sensitive data. We read this guide, not the law itself. A reform is discussed, and the sources we found disagree on its status.
- **GDPR** can also apply if we offer the service to people who are in the EU ([article 3](https://www.privacy-regulation.eu/en/article-3-territorial-scope-GDPR.htm)).

## What we process

| Data | Why | Where | Kept | Sent to |
| --- | --- | --- | --- | --- |
| Account: email, name shown, language, hashed password (Argon2id) | Reviews, business and admin spaces | Our database | No limit set | Nobody. The name is public beside a review |
| Review: stars, comment, picture | Share an experience | Our database, our files | No limit set | Everyone. Google: a small copy of the picture, and the text once published |
| Report of a review | Moderation | Our database | No limit set | Admins, without the name of the author |
| Chat message and its answer, possibly a need or a disability: **sensitive** | Answer | On the device, with an account: the last 60 | Until erased there | Groq or Google |
| Copy of the messages and answers, without account, address or position, emails and numbers masked: **can still be sensitive** | Know what people need | Our database, unless the person refuses. **On by default** | One year. Older ones are deleted when a new one arrives | Admins |
| In a review, whether the place was accessible for mobility, vision and hearing | Visitors' score | Our database | No limit set | Everyone, only as a total from 3 people |
| Recording of the voice | Turn it into text | Not saved by us | The time of the answer | Google |
| Sound of an answer | Read it aloud | A folder of our server, without its text or a link to a person | The last 500 | Google makes it |
| Position, if the person agrees | Places nearby | Not saved by us | The time of the answer | Our server. The AI gets the governorate only |
| Preferences (needs, types of places, region), language, comfort settings | Adapt the app | The device only | Until erased there | Nobody |
| Messages of a visit | Evidence behind a score | Our database | No limit set | Groq or Google. Admins and the member who visits |
| IP address | Limit attempts | Memory of the server | Counted for one hour at most, erased at a restart at the latest | Cloudflare, which carries the traffic |

**AI providers**
- **Groq:** [by default](https://console.groq.com/docs/your-data), it does not keep the content. It can keep it up to 30 days to investigate errors or abuse. Its storage is in the United States.
- **Google, free plan:** [its terms](https://ai.google.dev/gemini-api/terms) let it use the content to improve its products, and people can read it. They also say **not to send sensitive, confidential or personal information**, and that **only paid plans may be used for apps offered to users in the European Economic Area, Switzerland or the United Kingdom**.

The free plan is therefore only for a demo with invented data. The public address should not be shared widely, and above all not with users in Europe, before moving to a paid plan.

## What already protects people

| Protection | Proof |
| --- | --- |
| No question about a disability | `apps/user/src/auth/SignUpPage.tsx` |
| The conversation is never written in the logs | `test_logs_name_the_provider_and_the_error_but_never_a_key_or_the_conversation` |
| The exact position does not reach the AI | `test_the_position_is_not_sent_to_the_ai` |
| Place and device removed from pictures | `test_nothing_private_is_left_in_an_image` |
| Private texts never found by the search | `test_private_texts_are_never_indexed` |
| Each role sees only its own data | `test_every_protected_route_checks_the_role` |
| Limited login attempts, expiring tokens | `test_repeated_failed_logins_are_limited`, `test_a_token_expires` |
| No key or `.env` file in the repo | `.github/scripts/check_secrets.py` |

## Rights of people

| Right | Today |
| --- | --- |
| Be informed | `/trust` in three languages, notes in the chat and at sign-up. *Missing:* who is responsible, a contact address, how long accounts and reviews are kept |
| See or download their data | **Not possible in the app** |
| Correct or delete an account or a review | **Not possible in the app** |
| Refuse that messages are kept | Yes, in the chat. What was kept before cannot be found again, because it has no name |
| Refuse the AI | The map and the list work without it |

## Before opening to real people

1. Move to paid AI plans and sign their data processing agreements. Until then, invented data only.
2. Name who is responsible and publish a contact address.
3. Build: download my data, delete my account, delete my review.
4. Ask for clear consent before a message about a need goes to an AI, and before a copy is kept: today it is kept unless the person refuses.
5. Decide how long each data is kept, and delete it automatically.
6. Ask the INPDP, or a lawyer, about the declaration, sensitive data and sending data abroad.
7. Write a data protection impact assessment, because disability data is involved.
8. Replace the demo passwords that anyone can guess, and move the API off a team computer.
9. Write what to do if data leaks.
