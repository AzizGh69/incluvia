"""What a message to the assistant is about: the need, the type of place, the region, the subject. Word lists, no AI
service, so that it works for every message, even when the AI does not answer. The same words as the app
(apps/user/src/assistant/localAnswer.ts). Also removes what could identify the person.
"""

import re
import unicodedata
from dataclasses import dataclass

from app.ai.cities import AREAS, CITIES
from app.enums import ChatTopic, VisitorNeed

_NEEDS = {
    VisitorNeed.MOBILITY: r"fauteuil|wheelchair|mobilit|handicap moteur|bequille|deambulateur|poussette|walker|crutches|stroller|korsi"
    r"|step.?free|sans marche|plain.?pied|\brampes?\b|\bramps?\b|toilet|\bwc\b|ascenseur|elevator|كرسي|الحركة|متنقل|درج|منحدر|مرحاض",
    VisitorNeed.VISION: r"aveugle|malvoyant|chien guide|guide dog|\bblind|low vision|visuel|\bvue\b|braille|\ba3ma\b|كفيف|مكفوف|البصر|اعمى|برايل",
    VisitorNeed.HEARING: r"\bsourd|malentendant|\bdeaf|hearing|audit(?:if|ion)|langue des signes|sign language|\ba?trach\b|اصم|الصم|السمع|اطرش|لغة الاشارة",
}
_CATEGORIES = {
    "restaurant": r"restaurant|\bresto|manger|dejeuner|diner|\beat\b|lunch|dinner|مطعم|مطاعم|ماكلة|mat3am",
    "cafe": r"\bcafes?\b|coffee|مقه[ىيا]|مقاه|قهوة|قهاوي|[9qk]ah[wo]u?a",
    "hotel": r"hotel|dormir|hebergement|\bstay\b|\bsleep|\boutil\b|فندق|فنادق|نزل|اوتيل",
    "shop": r"boutique|magasin|\bshops?\b|shopping|\bstores?\b|7anout|متجر|متاجر|محل|حانوت",
    "museum": r"musee|museum|متحف|متاحف", "pharmacy": r"pharmac|صيدلية|فرمسيان",
}
# The first that matches. Anything that names a place, a region or a need and is none of these is a search.
_TOPICS = [
    (ChatTopic.REVIEW, r"\bavis\b|commentaire|\breviews?\b|راي|اراء|تقييم|تعليق"),
    (ChatTopic.PRACTICAL, r"horaire|\bouvert|\bouvre|ferme\b|opening|\bhours?\b|\bopen\b|\bprix\b|\bcher\b|tarif|\bprices?\b|telephone|quel (?:est le )?numero|\bphone|adresse|\baddress|\bou est|\bwhere is|اوقات|سعر|هاتف|عنوان|وين|قداش"),
    (ChatTopic.COMPARE, r"compar|\bvs\b|versus|قارن|مقارنة"),
    (ChatTopic.APP, r"verifi|compte|connexion|mot de passe|account|log ?in|password|preference|confidential|privacy|incluvia|comment (ca|tu|faire)|how (do|does|to)|\baide\b|\bhelp\b|موثق|حساب|مساعدة|كيفاش"),
]
_GREETING = re.compile(r"^\W*(salut|bonjour|bonsoir|coucou|hello|hi|hey|merci|thanks?|thank you|salem|aslema|3aslema|السلام|سلام|مرحبا|عسلامة|اهلا|شكرا|يعيشك)\b")

_PRIVATE = [
    (re.compile(r"[\w.+-]+@[\w-]+(?:\.[\w-]+)+"), "[email]"),
    (re.compile(r"https?://\S+|www\.\S+", re.IGNORECASE), "[lien]"),
    (re.compile(r"(?<!\w)\+?\d(?:[\s().-]?\d){6,}(?!\w)"), "[numéro]"),
    # "My name is ...": the two words after it.
    (re.compile(r"(\b(?:je m['’]appelle|mon nom est|my name is|esmi|ismi)\s+|(?<!\w)(?:اسمي|إسمي)\s+)\w[\w'’-]*(?:\s+(?!et\b|and\b|je\b|i\b|و)[^\W\d_][\w'’-]*)?", re.IGNORECASE), r"\1[nom]"),
]


def without_identity(text: str) -> str:
    """Without emails, numbers, links, and the name a person gives. Not perfect: an admin must still read with care."""
    for pattern, replacement in _PRIVATE:
        text = pattern.sub(replacement, text)
    return text.replace("\x00", "").strip()


def _plain(text: str) -> str:
    text = "".join(c for c in unicodedata.normalize("NFD", text.lower()) if not unicodedata.combining(c))
    return re.sub(r"[’'\-]", " ", text)


_REGIONS = [
    (name, re.compile("|".join(rf"(?<!\w)[وبفل]?{re.escape(_plain(word))}(?!\w)" for word in (name, arabic, *others))))
    for name, (_, _, arabic, others) in {**AREAS, **CITIES}.items()
]


@dataclass(frozen=True)
class About:
    needs: list[str]
    category: str | None
    city: str | None
    topic: ChatTopic


def read_message(text: str) -> About:
    words = _plain(text)
    needs = [need.value for need, pattern in _NEEDS.items() if re.search(pattern, words)]
    category = next((name for name, pattern in _CATEGORIES.items() if re.search(pattern, words)), None)
    city = next((name for name, pattern in _REGIONS if pattern.search(words)), None)
    topic = next((topic for topic, pattern in _TOPICS if re.search(pattern, words)), None)
    if topic is None:
        topic = (
            ChatTopic.SEARCH if needs or category or city
            else ChatTopic.GREETING if _GREETING.search(words) else ChatTopic.OTHER
        )
    return About(needs, category, city, topic)
