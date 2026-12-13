"""Tells Tunisian from standard Arabic, which the AI and the speech tool often confuse."""

import re

# Words and forms that standard Arabic does not use, seen in messages by Tunisian speakers.
_TUNISIAN = re.compile(
    r"(?<!\w)(?:[وف]?(?:نحب|نلوج|نوج|فما|فمة|ثمة|برشا|شنوة|شنو|وين|(?:ال)?بلاصة|(?:ال)?بلايص|متاع\w*|اللي|باهي|توا|موش"
    r"|كيفاش|اناهي|أناهي|شبيها|منيش|مانيش|نجم|تنجم|ينجمو?|هاذي|شنية|قداش|شوية|الضو|حتى حد)|ما\s?\w+ش|مفيه\w*ش)(?!\w)"
)


def is_tunisian(text: str) -> bool:
    """For a text in Arabic letters."""
    return bool(_TUNISIAN.search(text))


# Tunisian in Latin letters: words that French and English do not have, or a digit used as a letter, as in "n7eb".
_ARABIZI = re.compile(
    r"\b(?:n[7h]eb|nheb|najj?em|nosken|noskon|wla|wala|chnowa|chnia|barcha|famma|fama|blasa|mta3|mte3|elli|bech|bch"
    r"|tawa|aslema|behi|kifech|[a-z]*[a-z][3579][a-z]+|[3579](?!eme|km|min|pm|am|rd|th)[a-z]{2,})\b",
    re.IGNORECASE,
)


def is_arabizi(text: str) -> bool:
    """One word can be a typing mistake or a name: two are needed, unless the message is short."""
    found = len(_ARABIZI.findall(text))
    return found >= 2 or (found == 1 and len(text.split()) <= 3)


# Small words that Tunisian in Latin letters does not use. "i ya un ramp" is French, with mistakes.
_FRENCH = re.compile(
    r"\b(?:une?|le|la|les|des|du|de|il|elle|ya|est|sont|et|avec|sans|pas|pour|dans|sur|oui|non|je|on|trop|très|tres|c'est"
    r"|petite?s?|grande?s?|[ée]troite?s?|bruyante?s?|marches?|entr[ée]e)\b", re.I
)
_ENGLISH = re.compile(r"\b(?:the|there|is|are|an|and|with|without|not|no|yes|it|has|have|very|to)\b", re.I)
_TUNISIAN_NEGATION = re.compile(r"\bma[a-z0-9]+(?:ch|sh)\b|\b(?:mouch|mch|mech|moch|mush)\b", re.I)


def clear_language(text: str) -> str | None:
    """The language of a text in Latin letters, when its words leave no doubt. Otherwise the AI decides."""
    if len(re.findall(r"[\u0600-\u06ff]", text)) or not re.search(r"[a-zA-Z]", text):
        return None
    if is_arabizi(text):
        return "aeb-Latn"
    if _ARABIZI.search(text) or _TUNISIAN_NEGATION.search(text):
        return None
    words, french, english = len(text.split()), len(_FRENCH.findall(text)), len(_ENGLISH.findall(text))
    if max(french, english) * 4 < words or french == english:
        return None
    return "fr" if french > english else "en"


def wrong_language(text: str, expected: str) -> bool:
    """Whether a text written by the AI is clearly not in the language asked for. A doubt is not an error."""
    arabic, latin = len(re.findall(r"[\u0600-\u06ff]", text)), len(re.findall(r"[a-zA-ZÀ-ÿ]", text))
    if arabic + latin and (arabic > latin) != (expected in ("ar", "aeb-Arab")):
        return True
    return clear_language(text) not in (None, expected)


def settle(language: str, text: str, earlier: list[str] | None = None) -> str:
    """The language named by the AI, corrected: the script is read from the text, not believed.

    `earlier` are the last messages of the person. "café" alone does not mean that they changed to French.
    """
    if language == "aeb-Latn" and clear_language(text) in ("fr", "en"):
        return clear_language(text)
    if language in ("fr", "en"):
        if is_arabizi(text):
            return "aeb-Latn"
        if len(text.split()) <= 2 and any(is_arabizi(said) or is_tunisian(said) for said in (earlier or [])[-3:]):
            return "aeb-Latn"
    arabic, latin = len(re.findall(r"[\u0600-\u06ff]", text)), len(re.findall(r"[a-zA-ZÀ-ÿ]", text))
    if arabic > latin:
        return "aeb-Arab" if language.startswith("aeb") or is_tunisian(text) else "ar"
    if latin > 2 and language in ("ar", "aeb-Arab"):  # "ok" says nothing.
        return "aeb-Latn"
    return language
