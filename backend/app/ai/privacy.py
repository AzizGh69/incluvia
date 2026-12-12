"""Removes from AI-written text what could reveal the visit: dates, times, the auditor, what a person said.

The prompts already forbid it. This is the second protection, because a model does not always obey. It works on
whole sentences and prefers removing too much: losing a note is better than exposing an auditor.

It is never applied to text typed by an auditor.
"""

import re

_WORDS = [
    # Times and dates. Measures such as "1.20 m" or "80-90 cm" must pass.
    r"\d{1,2}\s?[:h]\s?\d{2}", r"\d{1,2}\s?(?:h|am|pm|heures?|o'clock)",
    r"\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4}", r"\d{4}-\d{2}-\d{2}", r"\d{2}/\d{2}", r"20[2-9]\d",
    r"janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre",
    r"january|february|april|june|july|august|september|october|november|december",
    r"(?:\d{1,2}(?:st|nd|rd|th)?(?:\s+of)?|in|on)\s+(?:march|may)|(?:march|may)\s+\d{1,2}",
    r"lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|week-?end",
    r"(?:mon|tues|wednes|thurs|fri|satur|sun)days?",
    r"aujourd['’]hui|hier|demain|matin(?:ée)?|après-midi|midi|soir(?:ée)?|nuit",
    r"today|yesterday|tomorrow|tonight|morning|afternoon|evening|noon|midday|lunchtime|night",
    r"(?:el|l|e)?youm|l?yo[uo]m|(?:el|l)?bere7|(?:el|es|s)?sbe7|3chiya|la3chiya",
    r"(?:lethnin|etnin|thleth|tleth|lerb3a|erb3a|lekhmis|khmis|ejjem3a|jem3a|essebt|sebt|la7ad)",
    r"(?:و|ب|ف)?(?:ال)?(?:يوم|بارح|بارحة|أمس|غدوة|غدا|صباح|مساء|ظهر|عشية|ليل|ليلة|آن)",
    r"(?:و|ب|ف)?(?:ال)(?:اثنين|إثنين|ثلاثاء|أربعاء|خميس|جمعة|سبت|أحد)",
    r"جانفي|فيفري|مارس|أفريل|ماي|جوان|جويلية|أوت|سبتمبر|أكتوبر|نوفمبر|ديسمبر|يناير|فبراير|أبريل|مايو|يونيو|يوليو|أغسطس",
    # The auditor and the visit.
    # Not "audit" followed by anything: "audition" and "auditif" are about hearing, one of the four needs.
    r"audits?|audit(?:eurs?|rices?|ors?|ed|ing|ée?s?|er)|inspect\w*|undercover|incognito|visite|visited?|visit|visité\w*|enquêt\w+",
    r"(?:و|ب|ل|ف)?(?:ال)?(?:مدقق|مفتش|زيارة|تدقيق|تفتيش)\w*|زرت|زرنا|(?:ez|e)?zy?iyara|zyara",
    r"j['’]\w+|je|m['’]a|nous|i['’](?:m|ve|d|ll)|my|we",
    # One person, or what someone said. "The staff" in general is fine.
    r"serveu(?:r|se)|caissi(?:er|ère)|gérante?|patronn?e?|employée?|propriétaire|vendeu(?:r|se)",
    r"waiter|waitress|cashier|manager|owner|employee|barista",
    r"(?:ال)?(?:نادل|نادلة|مدير|مديرة|موظف|موظفة|قابض)|(?:es|el)?serveur|(?:el)?patron",
    r"(?:a|ont|avait|est|sont) (?:dit|répondu|indiqué|affirmé|confirmé|précisé|expliqué)\w*|selon|d['’]après",
    r"said|says|told|replied|answered|confirmed|according to|claimed",
    r"قال\w*|قلي|أخبر\w*|أجاب\w*|أكد\w*|صرح\w*|حسب|9al\w*|9oll?i|gal(?:li|ou|et)?",
]
_REVEALING = re.compile(rf"(?<!\w)(?:{'|'.join(_WORDS)})(?!\w)", re.IGNORECASE)
# "I" only as a capital letter alone.
_FIRST_PERSON = re.compile(r"(?<![\w'’])I(?![\w.])")
_SENTENCES = re.compile(r"(?<=[.!?؟;])\s+|\n+")

# A question to staff must sound like any customer's.
_SUSPICIOUS_QUESTION = re.compile(
    r"\b(?:audits?|audit(?:eurs?|rices?|ors?|ed|ing|ée?s?|er))\b|inspect|undercover|incognito|rapport|\breport\b|\bscores?\b|critère|criteri|évalu|evaluat|certifi"
    r"|enquêt|\bnorm|conform|dauphine|تدقيق|مدقق|تفتيش|تقييم|تقرير|معايير|taqyim",
    re.IGNORECASE,
)


def is_revealing(text: str) -> bool:
    return bool(_REVEALING.search(text) or _FIRST_PERSON.search(text))


def without_revealing_sentences(text: str | None) -> str | None:
    kept = [part.strip() for part in _SENTENCES.split(text or "") if part.strip() and not is_revealing(part)]
    return " ".join(kept) or None


def sounds_like_a_customer(question: str) -> bool:
    return bool(question.strip()) and not _SUSPICIOUS_QUESTION.search(question)
