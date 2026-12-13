# AI transparency sheet

Read from the code on 2026-12-12, updated on 2026-12-13. Inspired by the subject of ISO/IEC 12792 and by article 50 of the EU AI Act. Update it when a model, a use or the data sent changes.

## What the AI does

| Use | Model (`backend/app/config.py`) | It receives | It returns | Who decides |
| --- | --- | --- | --- | --- |
| Assistant of the user app | Groq `openai/gpt-oss-120b`, then Gemini `3.5-flash-lite`, Groq `qwen3.8-27b`, Gemini `3.8-flash` | The message, up to 6 previous ones, the nearest governorate if the position is shared, facts about places | What the person wants, then a sentence | Our code chooses the places |
| Visit assistant | Same order | The auditor's messages, criteria and evidence | Observations, questions, four suggested scores with reasons | The auditor corrects, an admin publishes |
| Speech to text | Gemini `gemini-transcribe-1` | The recording, our word list, names of places | Text | The person corrects it, then sends it |
| Reading aloud | Gemini `3.8-flash-tts`, always the same voice | The text of the answer | Sound | The person starts or stops it |
| Review pictures | Gemini `3.5-flash-lite`, then `3.1-flash-lite` | A small copy without metadata | Accepted, or a reason to refuse | Automatic. Reported reviews go to an admin |
| Search in published texts | Gemini `gemini-embedding-2` | The question and texts already public | Numbers used to compare texts | Our code |

We train no model. The bad-word filter, the quality alerts and the analysis of saved messages use word lists and rules, not AI.

## Limits built into the system

| Rule | Proof |
| --- | --- |
| The AI has no tool and cannot change the database | `backend/app/ai/client.py`, `test_groq_is_asked_for_a_strict_answer_without_tools` |
| An observation needs the auditor's own words | `test_nothing_is_recorded_without_the_auditors_own_words` |
| Missing evidence is stated, never scored | `test_missing_evidence_is_stated_never_scored` |
| A place is published only when every criterion is checked | `test_confirmation_needs_the_end_of_the_visit_and_every_criterion` |
| A noisy place is not recommended to someone who wants a calm one | `test_a_noisy_place_is_never_recommended_to_someone_who_wants_a_calm_one` |
| A known barrier is always shown, even if the AI does not mention it | `test_a_barrier_is_always_given_even_when_the_ai_does_not_say_it` |
| The assistant shows the texts it used | `test_the_answer_gives_its_sources` |
| Everything else works when the AI is down | `test_the_rest_works_when_the_ai_breaks`, `test_a_visit_can_be_finished_by_hand_without_a_key` |

The tests are in `backend/tests`. They use a fake AI: they prove the rules of our code, not the quality of a model.

## What was measured

| Test | Result | Limit |
| --- | --- | --- |
| 12 Tunisian messages in Arabic letters ([TUNISIAN.md](../TUNISIAN.md)) | 12 of 12 in the last full run, after changes made from the same messages | Very small. It checks places, criteria and actions, not the quality of the language. Run before Gemini Lite became the second model |
| 4 Tunisian sentences, speech to text | No wrong word with our word list | Computer voice, sentences also used to choose the words |
| 8 questions, search in texts | Right text first in 8 of 8 | Very small |

**Not measured:** the accuracy of the suggested scores against human auditors, differences between languages or between the three needs, and real voices, including people with speech difficulties.

## What people are told

- In the chat: it is an AI, it can be wrong, where messages go, that they are kept unless the person refuses, and what not to write.
- On each place page: an AI helps to suggest the scores, and a person checks them.
- On `/trust`: all the uses, the data, and what is missing.
- *Not done:* the report read by a business does not yet say that an AI helped.

## Our reading of the EU AI Act (not legal advice)

- **Does it apply?** The launch area is Tunisia. It could apply if the service is offered in the EU, or if what the AI produces is used there.
- **Level:** the AI helps to score places. It does not evaluate people or decide about their rights, so we do not see it as high-risk. To be checked by a lawyer.
- **[Article 50](https://artificialintelligenceact.eu/article/50/):** people must know they are talking to an AI. Done. Generated sound and text must also be marked so that a machine can detect it, with exceptions. **We have not checked whether our voice files are marked.**
