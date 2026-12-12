# What native speakers must review

All lists were written by an AI assistant for this project. **No native speaker has read them.**
Do not call the Arabic and Tunisian lists reliable before they are reviewed. The French and English lists
are a draft too, but are easier for the team to check.

## What to check, in each file of this folder

1. **Every word under `[insult]`, `[sexual]`, `[hate]` and `[threat]`.** Is it really an insult or a
   threat in Tunisia? Is it too strong a refusal for an ordinary complaint? Remove a word if in doubt:
   a review wrongly refused is worse than one wrongly accepted (D-10 asks the user to edit and resend).
2. **Every word under `[context:...]`.** These words are ordinary, or needed to talk about disability
   (blind, deaf, dog, autistic...), but can be insults. They are refused only after a frame
   (`[frames...]`). Check that the words and the frames are right, and add the ones that are missing.
3. **Words that are ordinary in some regions or contexts**, which the first reading flagged:
   - the Tunisian Latin-letter and Arabic-letter spellings of a word for "shit" that is also written
     like a word for "other" or "pride" (they are listed exact-only, so endings are not added);
   - two Tunisian words for a person who is a pimp or a leader (plural of "leader" in standard Arabic);
   - the standard Arabic word for a prostitute, which is also used in news and law;
   - the French words for a bastard (also a kind of bread and a breed of dog), "con", "taré" and "débile";
   - the sections `[context:disability]` and `[context:plain]` of each file, which hold the words that
     describe disabled people. The code never refuses them alone.
4. **Missing words.** Tunisian insults in both scripts, new spellings, and slurs against disabled people
   that Tunisians really use.
5. **The `[allow]` sections**: words that look like a bad word after the filter ignores accents, doubled
   letters and variants (a town, couscous, a verb "I was" in arabizi).

## Known limits

- The filter reads words. It cannot see an insult made without one of the listed words, irony, a
  quotation of an insult by someone reporting it, or a word cut in two with a space ("fu ck").
- A user who writes one letter per word ("f u c k") or separates letters with symbols is caught, a
  user who invents a spelling that is not close to the listed ones is not.
- Positions are counted in Python characters. A browser counts UTF-16 units: emoji and some rare characters
  count for two there, so convert before highlighting.
