"""The bad-word filter. `check_comment(text)` says if a comment is accepted and which parts are refused."""

from dataclasses import dataclass

from app.errors import ApiError
from app.moderation.lexicon import FRAME_LANGUAGES, Entry, Lexicon, get_lexicon
from app.moderation.text import MAX_KEY_LENGTH, PHRASE_GAP, Token, arabic_key, latin_keys, tokenize

MAX_REFUSALS = 20  # more are not listed: the comment has to be rewritten anyway
MAX_JOIN_PIECES = 8  # "f u c k": most pieces put back together
MAX_JOIN_ATTEMPTS = 30_000  # a limit on the work spent on very long or odd texts
MAX_MASK_ATTEMPTS = 300
MAX_PIECE = 5


@dataclass(frozen=True)
class Refusal:
    start: int  # position in the original text, counted in characters (Python), not UTF-16 units
    end: int  # one past the last character
    text: str  # the refused part, as the user typed it
    category: str  # insult, sexual, hate or threat
    language: str  # the list that matched: fr, en, ar, aeb-Arab or aeb-Latn


@dataclass(frozen=True)
class Verdict:
    accepted: bool
    refusals: tuple[Refusal, ...] = ()


def _adjacent(token: Token) -> bool:
    return all(char in PHRASE_GAP for char in token.gap)


def _word(lexicon: Lexicon, token: Token) -> Entry | None:
    if token.raw in lexicon.allow:
        return None
    entry = lexicon.exact.get(token.raw)
    if entry:
        return entry
    for key in token.keys:
        entry = lexicon.words.get(key)
        if entry:
            return entry
    return None


def _phrase(lexicon: Lexicon, tokens: list[Token], i: int) -> tuple[int, Entry] | None:
    for key in tokens[i].keys:
        for phrase in lexicon.phrases.get(key, ()):
            end = i + len(phrase.parts)
            if end > len(tokens):
                continue
            if all(_adjacent(tokens[j]) and any(k in phrase.parts[j - i] for k in tokens[j].keys) for j in range(i + 1, end)):
                return end, phrase.entry
    return None


def _is_working_dog(lexicon: Lexicon, tokens: list[Token], i: int) -> bool:
    """Is the animal at `i` followed by a word such as "assistance", maybe after an article?"""
    j = i + 1
    if j < len(tokens) and _adjacent(tokens[j]) and any(k in lexicon.fillers for k in tokens[j].keys):
        j += 1
    return j < len(tokens) and _adjacent(tokens[j]) and any(k in lexicon.helpers for k in tokens[j].keys)


def _insulting_frame(lexicon: Lexicon, tokens: list[Token], i: int) -> tuple[int, Entry] | None:
    """A frame such as "espèce de", maybe an article, then a context word. Returns the end and the word's entry."""
    for key in tokens[i].keys:
        for frame in lexicon.frames.get(key, ()):
            j = i + len(frame.parts)
            if j > len(tokens):
                continue
            if not all(_adjacent(tokens[n]) and frame.parts[n - i] in tokens[n].keys for n in range(i + 1, j)):
                continue
            if j < len(tokens) and _adjacent(tokens[j]) and any(k in lexicon.fillers for k in tokens[j].keys):
                j += 1
            if j >= len(tokens) or not _adjacent(tokens[j]) or tokens[j].raw in lexicon.allow:
                continue
            for k in tokens[j].keys:
                for entry in lexicon.context.get(k, ()):
                    if entry.group == "animal" and _is_working_dog(lexicon, tokens, j):
                        continue
                    if frame.scope in ("all", entry.group) and frame.language in FRAME_LANGUAGES[entry.language]:
                        return j + 1, entry
    return None


def _masked(lexicon: Lexicon, token: Token) -> Entry | None:
    """A word with hidden letters, such as "f*ck": same length, at least two letters visible."""
    word = token.raw
    if "*" not in word.strip("*") or len(word) > 30 or sum(c != "*" for c in word) < 2:
        return None
    for raw, entry in lexicon.latin_words.get(len(word), ()):
        if all(a == "*" or a == b for a, b in zip(word, raw)):
            return entry
    return None


def _joined(lexicon: Lexicon, tokens: list[Token], i: int, budget: list[int]) -> tuple[int, Entry] | None:
    """Pieces put back together: "f u c k", "pu-tain", "m.e.r.d.e"."""
    first = tokens[i]
    if len(first.raw) > MAX_PIECE:
        return None
    raw = first.raw
    for j in range(i + 1, min(i + MAX_JOIN_PIECES, len(tokens))):
        token = tokens[j]
        if len(token.raw) > MAX_PIECE or token.script != first.script or len(token.gap) > 2 or "\n" in token.gap or budget[0] <= 0:
            return None
        budget[0] -= 1
        raw += token.raw
        pieces = j - i + 1
        if pieces < 3 and token.gap.strip() == "":
            continue  # two parts separated by a space are two words
        joined = Token(raw, 0, 0, first.script, latin_keys(raw) if first.script == "lat" else (arabic_key(raw),), "")
        entry = _word(lexicon, joined)
        if entry:
            return j + 1, entry
    return None


def _merge_letter_runs(tokens: list[Token]) -> list[Token] | None:
    """"f u c k" or "ك ل ب": three or more single letters in a row become one token. None if there is none."""
    merged: list[Token] = []
    changed = False
    i = 0
    while i < len(tokens):
        j = i
        while (
            j + 1 < len(tokens)
            and len(tokens[j].raw) == 1
            and len(tokens[j + 1].raw) == 1
            and tokens[j + 1].script == tokens[i].script
            and len(tokens[j + 1].gap) <= 2
            and "\n" not in tokens[j + 1].gap
        ):
            j += 1
        if len(tokens[i].raw) == 1 and j - i >= 2 and j - i >= 40:
            merged.extend(tokens[i : j + 1])  # too long to be one word: the pieces are read one by one
            i = j + 1
        elif len(tokens[i].raw) == 1 and j - i >= 2:
            raw = "".join(token.raw for token in tokens[i : j + 1])
            keys = latin_keys(raw) if tokens[i].script == "lat" else (arabic_key(raw),)
            merged.append(Token(raw, tokens[i].start, tokens[j].end, tokens[i].script, keys, tokens[i].gap))
            changed = True
            i = j + 1
        else:
            merged.append(tokens[i])
            i += 1
    return merged if changed else None


def check_comment(text: str | None, lexicon: Lexicon | None = None) -> Verdict:
    """Accepts or refuses a comment. Refused parts come with their position in `text`."""
    if not text:
        return Verdict(True)
    lexicon = lexicon or get_lexicon()
    tokens = tokenize(text)
    found: list[tuple[int, int, Entry]] = []
    join_budget = [MAX_JOIN_ATTEMPTS]
    mask_budget = MAX_MASK_ATTEMPTS
    passes = [tokens]
    merged = _merge_letter_runs(tokens)
    if merged:
        passes.append(merged)
    for tokens in passes:
        scan(lexicon, tokens, found, join_budget, mask_budget)
        mask_budget = 0  # masked words are looked at once

    refusals: list[Refusal] = []
    last_end = -1
    for start, end, entry in sorted(found, key=lambda item: (item[0], -(item[1] - item[0]))):
        if start < last_end:
            continue
        refusals.append(Refusal(start, end, text[start:end], entry.category, entry.language))
        last_end = end
    return Verdict(not refusals, tuple(refusals[:MAX_REFUSALS]))


def scan(lexicon: Lexicon, tokens: list[Token], found: list[tuple[int, int, Entry]], join_budget: list[int], mask_budget: int) -> None:
    def add(first: int, last: int, entry: Entry) -> None:
        found.append((tokens[first].start, tokens[last].end, entry))

    for i, token in enumerate(tokens):
        if len(found) >= MAX_REFUSALS:
            break
        hit = _phrase(lexicon, tokens, i)
        if hit:
            add(i, hit[0] - 1, hit[1])
        hit = _insulting_frame(lexicon, tokens, i)
        if hit:
            add(i, hit[0] - 1, hit[1])
        entry = _word(lexicon, token)
        if entry:
            add(i, i, entry)
            continue
        if token.script == "lat" and "*" in token.raw.strip("*") and mask_budget > 0:
            mask_budget -= 1
            entry = _masked(lexicon, token)
            if entry:
                add(i, i, entry)
                continue
        hit = _joined(lexicon, tokens, i, join_budget)
        if hit:
            add(i, hit[0] - 1, hit[1])


BAD_WORDS_MESSAGE = "The comment contains words that are not allowed."


def ensure_comment_allowed(comment: str | None) -> None:
    """For the route that saves a review: raises the 422 `bad_words` error of the contract, or returns."""
    if not check_comment(comment).accepted:
        raise ApiError(
            422, "bad_words", BAD_WORDS_MESSAGE, [{"field": "comment", "message": "Contains words that are not allowed."}]
        )
