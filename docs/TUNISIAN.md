# Tunisian language: what we already know

Findings from our earlier hackathon project (Afifa and Afif, repo `wahiidd/hackathon-afi-gca`, `main` at 2026-11-29), and what they mean for Dauphine-Ey. Read on 2026-12-12.

## Main lesson

The local model (Qwen3 14B) **understood Tunisian well**. Alone, it did not write it well. **Guided by Tunisian sentences written by the team, it wrote usable arabizi.**

What was added around the model:

1. Tunisian is detected with a word list, in Arabic letters and in Latin letters (arabizi).
2. The model understands the request and chooses the tools.
3. The model writes the reply using the team's Tunisian sentences as a guide, in the visitor's script. Some replies are written directly by code.

| Measure | Model alone | With the word list and sentences |
| --- | --- | --- |
| Tunisian questions answered in Tunisian | 2 of 9 | 9 of 9 |
| Tunisian conversation turns answered in Tunisian | 6 of 20 | 20 of 20 |

In the final 300-turn campaign, all 52 Tunisian turns passed (45 in arabizi). The model wrote 39 of them.

**Limits:** these are the project's own automatic checks, on industrial land questions. Replies close to the prepared sentences read well. When the model had to write freely, some passing replies were still not real Tunisian, for example "El ar9am tajidhom fi tableau 3ala 3la". A native speaker must review the results.

The model was not trained on the corpora below. They were used to check that the words in the list are really used by Tunisians.

## Local models tested

30 questions in several languages, on a Mac M4 Pro with 24 GB.

| Model | Right tool | Full conversation test | Typical time |
| --- | --- | --- | --- |
| `qwen3:14b` | 100 % | 97 % | 8.1 s |
| `qwen3:8b` | 100 % | 87 % | 3.8 s |
| `qwen3:4b-instruct` | 97 % | 87 % | 2.3 s |

Dauphine-Ey uses Groq, then Gemini (D-36). A local model remains a possible backup.

## Speech

Dauphine-Ey uses Gemini for both directions (D-40, results below). This table is about the earlier project.

| Item | Status |
| --- | --- |
| `faster-whisper-small` | Used for speech to text. Word errors: French 3.8 %, English 2.1 %, standard Arabic 2.4 %. Measured on synthetic voices, so real voices will give more errors |
| `whisper-tn-ct2` | Chosen for Tunisian, but **never installed or measured**. Its source and licence still need checking |
| `linto-asr-ar-tn` | Alternative for Tunisian speech to text, not tested |
| `Whisperv3-tunisian-codeswitch` | Rejected: no declared licence |
| Piper `ar_JO-kareem` | Arabic voice also used for Tunisian. Its licence does not clearly allow commercial use |
| `silma-tts-derja` | Possible Tunisian voice, not tested |
| `tunisian-xtts-v1` | Rejected: licence |

## Datasets and models

Download the texts with `python backend/scripts/fetch_tunisian_corpus.py download`. They stay out of Git because they are real public comments.

| Resource | Content | Licence | Use for us |
| --- | --- | --- | --- |
| [TUNIZI](https://github.com/chaymafourati/TUNIZI-Sentiment-Analysis-Tunisian-Arabizi-Dataset) | 3,000 arabizi comments, positive or negative | None declared by the authors. A third-party copy says CC-BY-4.0 | Testing arabizi detection. Local tests only until the licence is clear |
| [TSAC](https://github.com/fbougares/TSAC) | About 17,000 comments, positive or negative, roughly half in Latin letters | LGPL-3.0 | Arabizi and Arabic script, review tone |
| [LinTO text](https://huggingface.co/datasets/linagora/linto-dataset-text-ar-tn) | 991,371 lines, nearly all in Arabic letters. We download 9,000 lines plus T-HSAB | Apache-2.0 | Checking vocabulary in Arabic letters |
| T-HSAB, inside LinTO | 6,024 comments from a hate and abusive speech dataset, without their labels | None declared by the original authors | Finding words for the bad-word filter |
| [TunBERT](https://github.com/instadeepai/tunbert) | Model that classifies text. It does not write or chat. Trained on Arabic letters, not arabizi | MIT | Optional: positive or negative reviews in Arabic letters. Not needed for the assistant |

The TunBERT project is archived, and the three original download links we tried no longer work. A converted copy exists at `tunis-ai/TunBERT` on Hugging Face (not tested).

**Accessibility vocabulary.** We counted words in the three largest Tunisian text subsets of LinTO (841,892 lines, 9.4 million words):

| Word | Times found |
| --- | --- |
| برشا (control word) | 22,070 |
| قهوة | 3,515 |
| كرسي | 560 |
| معاق | 83 |
| توحد / التوحد | 15 |
| كفيف | 12 |
| ascenseur | 8 |
| كرسي متحرك or plural (lines) | 7 |
| مصعد, rampe, autisme, handicap | 0 |

There is not enough to learn the subject from. We must write this vocabulary ourselves, in both scripts.

## Results in Dauphine-Ey

Measured on 2026-12-12 with `openai/gpt-oss-120b` on Groq. Script: `backend/scripts/evaluate_tunisian.py`.

**Written or checked by Aziz, a Tunisian speaker:** 12 test messages in Arabic letters (kept as typed, mistakes included, and never given to the AI), the spellings of the 24 governorates (`backend/app/ai/cities.py`), and the sentence "Samahni, ma najjemch na3tik ijeba tawa. 3awed jarreb ba3d chwaya."

**Not checked yet:** the other Tunisian words and sentences in `backend/app/ai/guidance.py`. They are in [TUNISIAN_REVIEW.md](TUNISIAN_REVIEW.md), ready to be corrected.

| Run | As expected | What was wrong |
| --- | --- | --- |
| First | 11 of 12 | One check was too loose: the right count was 10. Asked for a city instead of helping, promised that dogs are accepted everywhere, said "noted" when nothing was recorded |
| After new instructions | 10 of 12 | **Offered a noisy café as calm to someone who needed a calm one** |
| Code chooses the places | 11 of 12 | One answer came in the wrong format |
| Final design, full run | 12 of 12 | The answer about the guide dog was vague, and visit replies were in standard Arabic |

After that run, one rule was added for each of these two points. The results check the places, the criteria and the actions. They do not say whether a sentence sounds Tunisian.

**What we saw in the replies:** Tunisian in Arabic letters is mostly natural. In a visit, replies often fall back to standard Arabic ("تم تسجيل"). Arabizi is the weakest: understandable, sometimes odd ("Map t7arrak l'Sousse").

## Tunisian speech (2026-12-12)

Four Tunisian sentences were read by Gemini's voice, then written down by each tool. Aziz, a Tunisian speaker, listened to the voice and approved it.

| Tool | Result |
| --- | --- |
| `whisper-large-v3` on Groq | Wrong words in 3 of 4 sentences: القاوة for القهوة, التوليد for toilettes, هكتو for هكا توا |
| `gemini-transcribe-1` | Wrong words in 2 of 4: رومبل for rampe, and once على السلامة for عسلامة |
| The same, with our list of words | No wrong word. Small differences of spelling remain, such as شنية for شنوة |

The words must be given in Arabic letters. "rampe" and "toilettes" in Latin letters did not help.

**Limits of this test:** a clean computer voice, made by Gemini itself, and sentences also used to choose the words. Real people, on a phone, with noise, were not tested.

## Plan for Dauphine-Ey (*Proposed*)

We do not plan to train a model. The earlier results came from guiding one, and Gemini can be guided the same way.

1. Write a test of about 30 Tunisian questions on our subject, in both scripts.
2. Run it on Gemini, and compare with `qwen3:14b` if a suitable machine is available.
3. Write an accessibility word list in Tunisian, with respectful terms, reviewed by native speakers and people concerned.
4. Give Gemini reviewed Tunisian example sentences, and measure before and after.
5. Record real Tunisian speech, with consent, and test Gemini on it.

## Reuse

The earlier repo is a team project. Ask the team before copying its code or word lists here. This document contains only findings, and the download script was rewritten for this project.
