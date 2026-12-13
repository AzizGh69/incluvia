"""Reads one review: which accessibility problems and which incidents it speaks of, and the words that say so.

Rules and word lists, no AI service: it works without a key, costs nothing, sends no review to anyone, and an admin can
always see why a review was picked. It only sorts reviews for a person to read.
"""

import re
from dataclasses import dataclass
from functools import lru_cache

from app.enums import IssueCode
from app.moderation.text import Token, arabic_key, tokenize
from app.monitoring import lexicon

INCIDENTS = frozenset(lexicon.INCIDENTS)

# A new idea starts here: "the ramp is fine, but the toilets were closed".
_CLAUSES = re.compile(r"[.!?;,\n؟،؛]+|\b(?:mais|but|however|cependant|ama|amma|lakin)\b|(?:^|\s)(?:لكن|ولكن|اما|أما)(?=\s)", re.IGNORECASE)
_ARABIC_PREFIXES = ("وال", "بال", "فال", "لل", "ال", "و", "ب", "ف", "ل")
MAX_EXCERPT = 280


@dataclass(frozen=True)
class Finding:
    issue: IssueCode
    excerpt: str


type Phrase = tuple[frozenset[str], ...]


def _forms(token: Token) -> frozenset[str]:
    if token.script != "ar":
        return frozenset({token.raw, *(f"~{key}" for key in token.keys)})
    forms = {token.raw, *token.keys}
    for prefix in _ARABIC_PREFIXES:
        if token.raw.startswith(prefix) and len(token.raw) - len(prefix) >= 2:
            forms.add(arabic_key(token.raw[len(prefix):]))
    return frozenset(forms)


@lru_cache(maxsize=None)
def _phrases(words: str) -> dict[str, tuple[Phrase, ...]]:
    """By the forms of their first word, so that a long list is not read for every word of a review."""
    found: dict[str, list[Phrase]] = {}
    for entry in words.split("|"):
        by_sound = entry.startswith("~")
        phrase = tuple(
            frozenset({t.raw, *t.keys} if t.script == "ar" else {f"~{key}" for key in t.keys} if by_sound else {t.raw})
            for t in tokenize(entry.removeprefix("~"))
        )
        for form in phrase[0] if phrase else ():
            found.setdefault(form, []).append(phrase)
    return {form: tuple(phrases) for form, phrases in found.items()}


def _find(words: str, forms: list[frozenset[str]]) -> list[tuple[int, int]]:
    """Where the phrases are: the first word, and one past the last."""
    phrases = _phrases(words)
    spans = []
    for i, form in enumerate(forms):
        longest = 0
        for key in form:
            for phrase in phrases.get(key, ()):
                if i + len(phrase) <= len(forms) and all(part & forms[i + n] for n, part in enumerate(phrase)):
                    longest = max(longest, len(phrase))
        if longest:
            spans.append((i, i + longest))
    return spans


def _clause_findings(text: str) -> list[IssueCode]:
    forms = [_forms(token) for token in tokenize(text)]
    for start, end in _find(lexicon.REASSURING, forms):
        forms[start:end] = [frozenset()] * (end - start)
    negations = _find(lexicon.NEGATIONS, forms)
    broken = _find(lexicon.BROKEN, forms)
    works = _find(lexicon.WORKS, forms)

    def denied(start: int, reach: int = 3) -> bool:
        """A "no" shortly before. "Not a single step", "pas de rampe"."""
        return any(0 <= start - end < reach for _, end in negations)

    found = []
    for issue, words in lexicon.INCIDENTS.items():
        if any(not denied(start, 2) or "refus" in words for start, _ in _find(words, forms)):
            found.append(issue)
    for issue, words in lexicon.STAFF.items():
        if _find(words, forms):
            found.append(issue)
    for issue, words in lexicon.FACILITIES.items():
        places = _find(words, forms)
        missing = any(denied(start, 2) for start, _ in places)
        out_of_order = any(not denied(start, 2) for start, _ in broken)
        not_working = any(denied(start) for start, _ in works) or any(0 <= start - end < 2 for _, end in works for start, _ in negations)
        if places and (missing or out_of_order or not_working):
            found.append(issue)
    for issue, words in lexicon.BARRIERS.items():
        if any(not denied(start) for start, _ in _find(words, forms)) and issue not in found:
            found.append(issue)
    return found


def read_review(comment: str | None, stars: int) -> list[Finding]:
    """One finding for each problem, with the sentence that names it."""
    if not comment:
        return []
    found: dict[IssueCode, str] = {}
    start = 0
    for end, following in [*((m.start(), m.end()) for m in _CLAUSES.finditer(comment)), (len(comment), len(comment))]:
        clause = comment[start:end].strip()
        start = following
        for issue in _clause_findings(clause):
            # Someone who is delighted and mentions steps describes the place: it is not a complaint.
            if stars >= 4 and issue in lexicon.BARRIERS and not _find(lexicon.BROKEN, [_forms(t) for t in tokenize(clause)]):
                continue
            found.setdefault(issue, clause[:MAX_EXCERPT])
    return [Finding(issue, excerpt) for issue, excerpt in found.items()]


__all__ = ["INCIDENTS", "Finding", "read_review"]
