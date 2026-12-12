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


def settle(language: str, text: str) -> str:
    """The language named by the AI, corrected: the script is read from the text, not believed."""
    arabic, latin = len(re.findall(r"[\u0600-\u06ff]", text)), len(re.findall(r"[a-zA-ZÀ-ÿ]", text))
    if arabic > latin:
        return "aeb-Arab" if language.startswith("aeb") or is_tunisian(text) else "ar"
    if latin > 2 and language in ("ar", "aeb-Arab"):  # "ok" says nothing.
        return "aeb-Latn"
    return language
