"""Turns a comment into tokens that ignore the usual tricks, and remembers where each one was.

Folded away: capitals, accents, Arabic diacritics and tatweel, letter variants (alef, yeh, teh marbuta...),
invisible characters, repeated letters, digits and symbols used as letters.
Every token keeps its position in the original text.
"""

import re
import unicodedata
from dataclasses import dataclass
from functools import lru_cache

# Arabic letter variants folded to one form. Hamza is dropped, tatweel too.
ARABIC_FOLD = str.maketrans(
    {
        "أ": "ا", "إ": "ا", "آ": "ا", "ٱ": "ا",
        "ى": "ي", "ئ": "ي", "ی": "ي", "ې": "ي",
        "ؤ": "و", "ة": "ه", "ۀ": "ه", "ہ": "ه", "ھ": "ه",
        "ک": "ك", "گ": "ك", "ڭ": "ك",
        "ڨ": "ق", "ڤ": "ف", "ڥ": "ف", "پ": "ب", "چ": "ش",
        "ء": "", "ـ": "",
    }
)
LATIN_EXTRA = str.maketrans({"œ": "oe", "æ": "ae", "ø": "o", "đ": "d", "ł": "l", "ı": "i"})
# Symbols that can stand for a letter inside a word. "*" hides a letter.
SOFT = "@$!€*"
MAX_KEY_LENGTH = 40  # no word of the lists is longer, so longer tokens are not looked up
# Between the parts of a phrase: spaces, hyphens and apostrophes only. A comma or a full stop ends it.
PHRASE_GAP = frozenset(" \t -'’`")

_REPEATS = re.compile(r"(.)\1+")


@lru_cache(maxsize=None)
def _fold(char: str) -> str:
    if char.isascii():
        return char.lower()
    digit = unicodedata.digit(char, None)
    if digit is not None:
        return str(digit)
    kept = [c for c in unicodedata.normalize("NFKD", char.casefold()) if unicodedata.category(c) not in ("Mn", "Me", "Cf")]
    return "".join(kept).translate(ARABIC_FOLD).translate(LATIN_EXTRA)


def normalize(text: str) -> list[tuple[str, int]]:
    """Folded characters, each with the index of the original character it comes from."""
    return [(folded, index) for index, char in enumerate(text) for folded in _fold(char)]


def _is_arabic(char: str) -> bool:
    return "؀" <= char <= "ࣿ"


def _kind(char: str) -> str:
    """A: Arabic letter, L: other letter, D: digit, S: symbol that may be a letter, space: anything else."""
    if char.isalpha():
        return "A" if _is_arabic(char) else "L"
    if "0" <= char <= "9":
        return "D"
    return "S" if char in SOFT else " "


# Digits and symbols read as letters (leetspeak). 2 5 7 8 9 are left out: Tunisians use them as letters.
LEET = str.maketrans("0134@$!€", "oieaasie")
# Same, without the digits that Tunisians use as letters (arabizi): those are handled by the skeleton.
ARABIZI = str.maketrans("014@$!€", "oiaasie")

_SKELETON_STEPS = (
    ("x", "ks"), ("kh", "X"), ("gh", "G"), ("ch", "S"), ("sh", "S"), ("ph", "f"),
    ("ck", "K"), ("c", "K"), ("k", "K"), ("q", "Q"),
    ("ou", "u"), ("oo", "u"), ("o", "u"), ("w", "u"), ("e", "a"), ("y", "i"),
    ("5", "X"), ("8", "G"), ("9", "Q"), ("7", "h"), ("3", "E"), ("2", ""),
)


def collapse(word: str) -> str:
    return _REPEATS.sub(r"\1", word)


def latin_skeleton(word: str) -> str:
    """One spelling for the usual variants: k/c, ou/u, e/a, y/i, kh/5, gh/8, q/9, 7/h, doubled letters."""
    word = word.replace("'", "").replace("’", "")
    for old, new in _SKELETON_STEPS:
        word = word.replace(old, new)
    return collapse(word)


def latin_keys(raw: str) -> tuple[str, ...]:
    """The spellings a Latin token can have: as arabizi, and as leetspeak when digits are in it."""
    word = raw.strip("*")
    if not word or "*" in word:
        return ()
    keys = [latin_skeleton(word.translate(ARABIZI))]
    if any(c in word for c in "0134@$!€"):
        keys.append(latin_skeleton(word.translate(LEET)))
    return tuple(key for key in dict.fromkeys(keys) if 0 < len(key) <= MAX_KEY_LENGTH)


def arabic_key(raw: str) -> str:
    return collapse(raw)


@dataclass(frozen=True)
class Token:
    raw: str  # folded text of the token, with its digits and symbols
    start: int  # position in the original text
    end: int  # one past the last character
    script: str  # "ar" or "lat"
    keys: tuple[str, ...]  # what the lists are compared with
    gap: str  # original text between the previous token and this one


def make_token(raw: str, start: int, end: int, gap: str) -> Token | None:
    letters = [c for c in raw if _kind(c) in "AL"]
    if not letters:
        return None
    if any(_is_arabic(c) for c in letters):
        raw = "".join(c for c in raw if _is_arabic(c) and c.isalpha())
        key = arabic_key(raw)
        return Token(raw, start, end, "ar", (key,) if 0 < len(key) <= MAX_KEY_LENGTH else (), gap)
    return Token(raw, start, end, "lat", latin_keys(raw), gap)


def tokenize(text: str) -> list[Token]:
    chars = normalize(text)
    kinds = [_kind(c) for c, _ in chars]
    count = len(chars)
    tokens: list[Token] = []
    previous_end = 0
    i = 0
    while i < count:
        if kinds[i] == " ":
            i += 1
            continue
        # A token is a run of letters and digits. Symbols that may stand for a letter join it when they
        # touch a letter or a digit ("!" and "*" only between two of them).
        start = i
        while i < count:
            if kinds[i] in "ALD":
                i += 1
                continue
            if kinds[i] != "S":
                break
            run_end = i
            while run_end < count and kinds[run_end] == "S":
                run_end += 1
            inside = i > start and run_end < count and kinds[run_end] in "ALD"
            leading = i == start and run_end < count and kinds[run_end] in "ALD" and "!" not in {c for c, _ in chars[i:run_end]}
            if not (inside or leading):
                if i == start:
                    i = run_end  # a run of symbols that is not part of a word: skip it whole
                    start = i
                    continue
                break
            i = run_end
        if i == start:  # a lone symbol: nothing to read
            i += 1
            continue
        raw = "".join(c for c, _ in chars[start:i])
        begin, end = chars[start][1], chars[i - 1][1] + 1
        token = make_token(raw, begin, end, text[previous_end:begin])
        if token:
            tokens.append(token)
            previous_end = end
    return tokens
