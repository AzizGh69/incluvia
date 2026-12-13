# AI risks and effects on people

*Proposed* on 2026-12-12. The levels are our judgement, not a measurement, and the team must review them. Approach inspired by the public descriptions of ISO/IEC 23894, ISO/IEC 42005 and ISO/IEC TR 24368.

The owner is the person in charge of that area in [CONTEXT.md](../../CONTEXT.md), section 8.1.

## Risks

| # | Risk | Likelihood | Harm | What limits it today | What remains | Owner |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | A score is too high, and a person travels to a place they cannot enter | Medium | High | Quotes from the auditor, ten criteria, a person confirms, low needs spelled out | Scores not compared between auditors. No page date says how old a visit is | Aziz |
| 2 | The auditor accepts the AI's score without thinking | Medium | High | Reasons and evidence shown, every score editable, both values kept (`audits/models.py`) | We do not measure how often scores are corrected | Fatma |
| 3 | A person mentions their disability in the chat, and it reaches Groq or Google | High | High | Not saved by us, not in our logs, position reduced to the governorate, a note in the chat | **Free plans. Google's terms forbid sensitive data there.** To solve before real users | Aziz |
| 4 | The assistant invents something about a place | Medium | High | Our code chooses the places, answers are checked, barriers always shown, sources given | A sentence can still be vague or wrong | Aziz |
| 5 | Tunisian is misunderstood | Medium | Medium | Word list, text shown before sending, tests in both scripts | Few tests, no review by several native speakers, Arabizi is weaker | Aziz |
| 6 | The average hides a barrier for one group | Medium | High | The five scores together, weak needs spelled out (`ScoresSection.tsx`) | Not tested with people concerned | Hiba |
| 7 | The report reveals the auditor or the visit | Low | High | Filter on AI texts, answers checked by tests (`test_the_report_and_public_page_reveal_nothing`) | Text typed by the auditor is never changed | Aziz |
| 8 | Staff are described in a report | Medium | Medium | AI sentences about employees or what someone said are removed | Same limit for text typed by the auditor | Fatma |
| 9 | A harmful or private picture is published | Low | High | Checked before saving, an unchecked picture is refused, metadata removed, reports | The checking model has not been measured | Aziz |
| 10 | The picture or word filter refuses a legitimate review | Medium | Medium | Words about disability are accepted (`test_moderation.py`), the text stays in the form | No way to contest a refusal | Aziz |
| 11 | An AI provider stops or has no quota left | High on free plans | Low | Four models in order, visits can be finished by hand, map and list without AI | The voice has no backup | Aziz |
| 12 | Someone hides instructions in a message to mislead the AI | Medium | Medium | No tools, strict answer format, checked actions, public data only | No dedicated attack test | Aziz |

**First to treat:** 3, 1 and 2.

## Ethical questions

| Question | Where we are |
| --- | --- |
| Were people with disabilities involved? | **Not yet.** The criteria come from the team. This is the main weakness of the project |
| Can people refuse the AI? | Yes: the map, the list and the places work without it, and voice is optional |
| Are some people served less well? | Probably: Arabizi, unusual voices, and needs outside our four groups. Not measured |
| Is an undercover visit fair? | The business asks for it and knows that a visit will follow, but not when or by whom. Staff do not know. Reports should describe the place, never a person |
| Can a business contest its score? | It can ask for a new visit after changes. A way to contest is an open question (Q-09) |
| Could a bad score push a place to refuse disabled customers? | Possible. The report should explain how to improve, not only give a number |
| What does the AI cost the environment? | Not measured. Audio already made is played again instead of being made twice |

Review this file after each change of model, criterion or data sent, and before any real launch.
