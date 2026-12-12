"""Reads the word lists in `words/` and prepares them for fast lookups.

File format (one file per language, see the header of each file):

    [insult]              a category: insult, sexual, hate or threat. One word or phrase per line.
    =word                 a leading "=" means: only this exact spelling, no endings or variants.
    [context:GROUP]       ordinary words that are also insults. Refused only after a frame (see below).
                          Groups: insult (idiot...), animal (dog...), hate (an origin or a religion),
                          disability (slurs that are also words), plain (blind, deaf, handicapped...)
    [frames]              what makes a context word an insult: "espèce de", "يا"... for every group.
    [frames:GROUP]        the same, but only for the words of that group.
    [helpers]             words that follow "dog" to name a working dog ("ya kelb l mousa3da"): no insult then.
    [allow]               words that are never refused, when a spelling variant makes them look like a bad word.

Text after "#" is a comment. A line with several words is a phrase: its words must follow each other.
"""

from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path

from app.moderation.text import MAX_KEY_LENGTH, arabic_key, latin_skeleton, tokenize

WORDS_DIR = Path(__file__).parent / "words"
LANGUAGES = {"fr": "fr.txt", "en": "en.txt", "ar": "ar.txt", "aeb-Arab": "aeb-arab.txt", "aeb-Latn": "aeb-latn.txt"}
CATEGORIES = ("insult", "sexual", "hate", "threat")

# Endings and beginnings added to each Latin word of a list, so that real word forms are found.
LATIN_AFFIXES = {
    "fr": (("",), ("", "s", "e", "es")),
    "en": (("",), ("", "s", "es", "ed", "d", "ing", "in", "er", "ers")),
    "aeb-Latn": (("", "el", "l", "ya"), ("", "s", "k", "ek", "ik", "ak", "ha", "ou", "h", "ni", "na", "kom", "hom", "a", "in")),
}
_AR_START = [a + b + c for a in ("", "و", "ف") for b in ("", "ب", "ك", "ل", "س") for c in ("", "ال")]
ARABIC_PREFIXES = tuple(dict.fromkeys(_AR_START + [a + "لل" for a in ("", "و", "ف")]))
ARABIC_SUFFIXES = ("", "ه", "ها", "هم", "هن", "ك", "كم", "كن", "ي", "ني", "نا", "ات", "ين", "ون", "ان")
# Words that may sit between a frame and the word it insults: "espèce de * débile", "you stupid * idiot".
FILLERS = frozenset({"un", "une", "le", "la", "les", "l", "a", "an", "the", "el", "al", "ce", "cette", "this", "that", "des"})


@dataclass(frozen=True)
class Entry:
    text: str
    category: str
    language: str
    group: str = ""  # for context words: "insult" or "hate"


@dataclass(frozen=True)
class Phrase:
    parts: tuple[frozenset[str], ...]
    entry: Entry


@dataclass(frozen=True)
class Frame:
    parts: tuple[str, ...]
    scope: str  # "all", or the group of context words it applies to
    language: str


# A context word is insulting after a frame of its own language. Tunisian speakers mix languages, so a word of
# the Latin-letter Tunisian list also accepts French and English frames. "ya" (French texting) must not
# make a French word insulting, so the other way round does not apply.
FRAME_LANGUAGES = {
    "fr": {"fr"},
    "en": {"en"},
    "ar": {"ar", "aeb-Arab"},
    "aeb-Arab": {"ar", "aeb-Arab"},
    "aeb-Latn": {"aeb-Latn", "fr", "en"},
}


class Lexicon:
    def __init__(self) -> None:
        self.words: dict[str, Entry] = {}  # key of a word form -> entry
        self.exact: dict[str, Entry] = {}  # folded spelling -> entry
        self.allow: set[str] = set()
        self.helpers: set[str] = set()  # keys of the words that make "dog" a working dog
        self.phrases: dict[str, list[Phrase]] = {}  # key of a form of the first word -> phrases
        self.context: dict[str, list[Entry]] = {}  # the same word can be in several languages
        self.frames: dict[str, list[Frame]] = {}  # key of the first word -> frames
        self.latin_words: dict[int, list[tuple[str, Entry]]] = {}  # folded spelling length -> entries, for masked words
        self.fillers = frozenset(latin_skeleton(w) for w in FILLERS)
        self.sizes: dict[str, int] = {}

    # -- building --

    def forms(self, raw: str, script: str, language: str, bare: bool = False) -> set[str]:
        if script == "ar":
            word = arabic_key(raw)
            if bare or len(word) < 3:
                return {word}
            return {p + word + s for p in ARABIC_PREFIXES for s in ARABIC_SUFFIXES} | {word}
        prefixes, suffixes = LATIN_AFFIXES.get(language, LATIN_AFFIXES["fr"])
        if bare or len(latin_skeleton(raw)) < 3:
            return {latin_skeleton(raw)}
        return {latin_skeleton(p + raw + s) for p in prefixes for s in suffixes}

    def add_line(self, line: str, section: str, language: str) -> None:
        exact = line.startswith("=")
        tokens = tokenize(line.lstrip("="))
        if not tokens:
            return
        name, _, kind = section.partition(":")
        if name == "allow":
            self.allow.update(token.raw for token in tokens)
        elif name == "helpers":
            self.helpers.update(token.keys[0] for token in tokens if token.keys)
        elif name == "frames":
            frame = Frame(tuple(token.keys[0] for token in tokens if token.keys), kind or "all", language)
            if frame.parts:
                self.frames.setdefault(frame.parts[0], []).append(frame)
        elif name == "context":
            token = tokens[0]
            group = kind or "insult"
            entry = Entry(line.lstrip("="), "hate" if group in ("hate", "disability", "plain") else "insult", language, group)
            for form in self.forms(token.raw, token.script, language, exact):
                self.context.setdefault(form, []).append(entry)
        elif name in CATEGORIES:
            entry = Entry(line.lstrip("="), name, language)
            if len(tokens) > 1:
                parts = tuple(frozenset(self.forms(t.raw, t.script, language, exact)) for t in tokens)
                phrase = Phrase(parts, entry)
                for form in parts[0]:
                    self.phrases.setdefault(form, []).append(phrase)
                return
            token = tokens[0]
            if exact or (len(token.keys[0] if token.keys else "") < 3):
                self.exact.setdefault(token.raw, entry)
                return
            for form in self.forms(token.raw, token.script, language):
                self.words.setdefault(form, entry)
            if token.script == "lat":
                self.latin_words.setdefault(len(token.raw), []).append((token.raw, entry))
        else:
            raise ValueError(f"Unknown section [{section}] in the {language} list")

    def load(self, language: str, path: Path) -> None:
        section = ""
        count = 0
        for number, line in enumerate(path.read_text(encoding="utf-8").splitlines(), 1):
            line = line.split("#", 1)[0].strip()
            if not line:
                continue
            if line.startswith("[") and line.endswith("]"):
                section = line[1:-1].strip()
                continue
            if not section:
                raise ValueError(f"{path.name}:{number}: a word before any [section]")
            self.add_line(line, section, language)
            count += 1
        self.sizes[language] = count


@lru_cache(maxsize=1)
def get_lexicon() -> Lexicon:
    lexicon = Lexicon()
    for language, filename in LANGUAGES.items():
        lexicon.load(language, WORDS_DIR / filename)
    return lexicon


__all__ = ["Entry", "Lexicon", "get_lexicon", "LANGUAGES", "CATEGORIES", "MAX_KEY_LENGTH"]
