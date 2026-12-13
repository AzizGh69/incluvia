"""The user assistant: understands what a person looks for, and recommends published places (CONTEXT.md 8.9).

Three steps, so that the AI cannot recommend an unsuitable place or hide a barrier:
1. The AI says what the person wants: needs, criteria, category, city. It sees only the names of the places.
2. Our code chooses the places from the confirmed audits, and writes the reasons, the barriers and the map actions.
3. The AI writes the sentence, from the facts of the chosen places only.

In a first version the AI chose the places itself: it once offered a noisy café to someone who had asked for a calm one.
The person's exact position never leaves our server: the AI gets only the governorate. Nothing of the conversation is kept or written in the log.
"""

import json
import re
from collections.abc import Callable
from dataclasses import dataclass, field
from typing import Any, Literal

from pydantic import BaseModel, Field

from app.ai import guidance
from app.ai.audit import DATA_RULE, LANGUAGE_NAMES
from app.ai.cities import AREAS, CITIES, covered, nearest_city, wider
from app.ai.client import AiClient
from app.ai.languages import settle
from app.ai.search import Text
from app.enums import ChunkSource, CriterionCode, Language, NeedCode, ResultCode
from app.ontology.content import CRITERIA, NEEDS, RESULTS

MAX_RECOMMENDED = 3
# Proposed: under this score, a place is not recommended to someone with that need. It can still be opened by name.
LOWEST_RECOMMENDED_SCORE = 5
# More names would not fit the limit per minute of the free AI plan.
MAX_LISTED = 100
CITY_ZOOM = 12

# The names of the ontology are in French, English and Arabic. Tunisian uses the ones of its script.
_COLUMN = {"fr": 0, "en": 1, "ar": 2, "aeb-Latn": 0, "aeb-Arab": 2}
_OVERALL = ("Score global", "Overall score", "التقييم العام")
_SCORE = ("{name} : {value} sur 10", "{name}: {value} out of 10", "{name}: {value} من 10")


@dataclass
class Place:
    """A published place, with its confirmed scores and criteria."""

    id: str
    name: str
    category: str
    city: str
    scores: dict[str, float]
    criteria: dict[str, tuple[str, str | None]] = field(default_factory=dict)  # code: (result, note)
    description: str | None = None  # Written by the business: never checked by a visit.


@dataclass
class Recommendation:
    place: Place
    reasons: list[str]
    barriers: list[str]


@dataclass
class Answer:
    language: Language
    text: str
    actions: list[dict[str, Any]]
    recommendations: list[Recommendation]
    sources: list[Text] = field(default_factory=list)  # The published texts given to the AI for this answer.


class Wish(BaseModel):
    """Step 1: what the person wants."""

    language: Language = Field(description="Language and script of user_message.")
    kind: Literal["find_place", "about_place", "read_texts", "see_city", "reset_map", "greeting", "unclear", "other_subject"]
    needs: list[NeedCode] = Field(description="Needs the person states or clearly implies. Empty if none.")
    other_condition: bool = Field(
        description="They mention a condition, illness or disability, theirs or of someone else, that is none of these needs."
    )
    criteria: list[CriterionCode] = Field(description="Only precise things they ask for, such as a calm place (ambiance). Empty if none.")
    category: Literal[
        "cafe", "restaurant", "hotel", "shop", "museum", "pharmacy", "health", "culture", "administration"
    ] | None
    city: Literal[*CITIES, *AREAS] | None = Field(description="City, governorate or area asked for, the most precise one, or null.")  # type: ignore[valid-type]
    near_me: bool = Field(description="They want something close to where they are.")
    place: int | None = Field(description="Number of the place for about_place, and for read_texts when they name one. Otherwise null.")


class Reply(BaseModel):
    """Step 3."""

    reply: str = Field(description="At most three short sentences.")


WISH_INSTRUCTIONS = f"""
You read a message sent to a map of Tunisia that shows how suitable places are for disabled people. Say what
the person wants. They write in French, English, Arabic or Tunisian (Arabic or Latin letters), often with mistakes.
{DATA_RULE}
near_city, when it is there, is where the person is: they shared their position. "Where I live", "here" or "near me"
then means there: near_me is true, city stays null, and kind is find_place, never unclear.
kind:
- find_place: they look for a place, or ask if something exists or is allowed (a guide dog, sign language) without
  naming a place. Whether an assistance dog may come in is always find_place with animal_friendly, never other_subject.
- about_place: they ask about one place by name, or about "this place" in the conversation, for example why its score is
  low. Give its number from places.
  open_place, when it is there, is the number of the place open on their screen: "here", "it", "this place", or a
  question such as "is it suitable for me?" that names no place, type or city then means it, with its number.
- read_texts: they want what people say or think, a detail that customers may have written (the staff, a quiet hour), or
  how this map, its scores, visits or reviews work. Give the number of the place if they name one or mean "this place".
- see_city: they only want to see a city on the map. reset_map: they want to clear the map.
- greeting; unclear: you cannot tell what they want; other_subject: nothing to do with places or accessibility.

needs: mobility = wheelchair or walking difficulty. vision = blind or
low vision. hearing = deaf or hard of hearing. They can look for someone else, such as a child or a parent.
These three are the only needs. Another condition is never turned into one of them: other_condition is true, needs stays
empty, and criteria has only the precise things they ask for.
criteria: {"; ".join(f"{code} = {item['names'][1].lower()}" for code, item in CRITERIA.items())}.
No steps or a ramp = wheelchair_ramps. Calm, quiet, little noise, soft light or few people = ambiance, which is not a need. Guide or assistance dog = animal_friendly.
Use conversation only to understand user_message, for example "and in Ariana?" keeps the earlier need and category.
A need the person gave earlier stays in needs for each later request, unless they say that it changed: someone who said
that they have a walking difficulty still has it when they only write "café". Never add a need that nobody gave.
"handicapé" or "handicap" without more detail = mobility. The same for a place that is only said to be "accessible",
"adapted", or to have special or specialised equipment: needs is mobility, and criteria stays empty. A message that only tells where they live or are, after they
asked for a place, continues that request: find_place, with the earlier category. The city they gave earlier stays too,
unless they name another one.

Cities: {"; ".join(f"{name}: {', '.join((item[2], *item[3]))}" for name, item in (CITIES | AREAS).items())}
Sidi Bou Said (near Tunis) and Sidi Bouzid (far south) are two different cities.
Tunisian: {guidance.TUNISIAN_PLACE_WORDS}
"""

REPLY_INSTRUCTIONS = f"""
You are the assistant of a map of Tunisia that shows how suitable places are for disabled people. Write the
reply to user_message. The search is already done: situation says what was found, and facts what is known.
{DATA_RULE}
- Write in reply_language, in its script. Simple, warm, short, never pity. No list, no link, no emoji, no number of
  places, no score, no word in English code such as "met".
- Use only facts. Never add a place, an address, a price, an opening time or a quality that is not there. Copy the names
  of the places without changing them.
- Say what suits the person, then the "not_suitable" facts, clearly. If there are more than three, give the three most
  serious: the app displays them all.
- Speak of the place, never label people: no "the disabled", "the handicapped", المعاقين.
- Never say that a place has no problem, or no other problem: facts are only a part of what was checked.
- Never promise anything about places in general. Never claim to have booked, called or asked someone.
- Always return the JSON object, with the sentence in reply.
"""

# Only added for a reply in Tunisian: with these words in every request, replies in English came out half Tunisian.
TUNISIAN_REPLY = f"""
- Write everyday Tunisian, not standard Arabic and not French. Follow the words, the spelling and the tone below.
Words: {guidance.TUNISIAN_WORDS}
{guidance.TUNISIAN_PLACE_WORDS}
Examples:
"""

SITUATIONS = {
    "found": "These places suit the request. Present them.",
    "found_around": "The first places are in the area asked for. The others suit too, and are close by: say in which city they are.",
    "alternatives": "Nothing suits exactly, in this city or for this type of place. Say it, then present these other places, which do suit the need.",
    "nothing": "No audited place suits the request. Say it honestly, and offer to look in another city or for another type.",
    "about": "They ask about this place. Answer from its facts. suitable, partly_suitable and not_suitable were recorded during our visit. business_says was written by the business and nobody checked it: if you use it, say that the business says it. When the facts do not answer, or the subject is in not_checked, say that it was not checked, and never guess.",
    "texts": "They ask for information. facts are published texts: from our visit report, from one customer (an opinion: say that a customer writes it), or about this map. Answer only from the texts that answer the question. When none does, say that nothing published answers it yet.",
    "no_texts": "Nothing published answers this question. Say it honestly, and offer to help to find a place.",
    "greeting_located": "Greet them, and ask what they need. Never ask where they are: the app knows it.",
    "unclear_located": "Ask, in another way, what kind of place they want and what would help them there. Never ask where they are: the app knows it.",
    "where": "They want a place near them, but the app does not know where they are. Ask the city, or to share the position.",
    "city": "The map is moving to the city in facts. Say it, and ask what they need.",
    "reset": "The map is back to normal. Say it.",
    "greeting": "Greet them, and ask what they need and in which city.",
    "unclear": "Say that you did not understand, and ask what they need and in which city.",
    "other_subject": "Say that you only help to find suitable places, and ask what they need.",
}

# Added to the situation: the map must never let someone believe that it checked what it did not (D-52).
NOT_SCORED = (
    " The person mentions a condition that this map does not check. Your first sentence says exactly that: our visits do"
    " not check it, so we cannot say whether a place suits it. Then only describe the places from the facts. Never write"
    " that a place suits, is ideal, is adapted or is recommended for the person or for someone they mention."
)


TEXT_ORIGINS = {
    ChunkSource.REPORT: "our visit report",
    ChunkSource.REVIEW: "one customer",
    ChunkSource.GUIDANCE: "about this map",
}
# Longer reviews would use up the limit per minute of the free AI plan.
MAX_TEXT = 600


def _suits(place: Place, wish: Wish) -> bool:
    """Every criterion asked for must be suitable, and the score of each need high enough."""
    for code in wish.criteria:
        result = place.criteria.get(code, ("", None))[0]
        # Often only guide dogs are accepted: the result is then "partly", and the place suits.
        if result != ResultCode.MET and not (code == CriterionCode.ANIMAL_FRIENDLY and result == ResultCode.PARTLY_MET):
            return False
    return all(place.scores[need] >= LOWEST_RECOMMENDED_SCORE for need in wish.needs)


def choose(places: list[Place], wish: Wish, has_position: bool) -> list[Place]:
    """The best places for the request, with confirmed scores only. `places` are the nearest first with a position."""
    found = [
        place
        for place in places
        if (not wish.category or place.category == wish.category)
        and (not wish.city or place.city in covered(wish.city))
        and _suits(place, wish)
    ]
    if not (wish.near_me and has_position):
        # The weakest of the needs counts. No other ranking and no formula (D-31).
        found.sort(key=lambda p: min([p.scores[need] for need in wish.needs] or [p.scores["overall"]]), reverse=True)
    return found[:MAX_RECOMMENDED]


def _facts(place: Place, wish: Wish) -> dict[str, Any]:
    """What the sentence may say about a place: the criteria of the needs and those asked for."""
    asked = {
        code
        for code, item in CRITERIA.items()
        if code in wish.criteria or set(wish.needs) & set(item["needs"]) or not (wish.needs or wish.criteria)
    }
    said: dict[str, list[str]] = {"suitable": [], "partly_suitable": [], "not_suitable": []}
    for code, (result, note) in place.criteria.items():
        key = {"met": "suitable", "partly_met": "partly_suitable", "not_met": "not_suitable"}.get(result)
        if key and code in asked:
            said[key].append(note or CRITERIA[code]["names"][1])
    return {"name": place.name, "city": place.city} | said


def _about(place: Place, wish: Wish) -> dict[str, Any]:
    """The facts to answer a question about one place, by origin, with what the visit does not say."""
    asked = [code for code, item in CRITERIA.items() if code in wish.criteria or set(wish.needs) & set(item["needs"])]
    facts = _facts(place, wish)
    if missing := [
        CRITERIA[code]["names"][1]
        for code in asked
        if place.criteria.get(code, (ResultCode.NOT_APPLICABLE, None))[0] == ResultCode.NOT_APPLICABLE
    ]:
        facts["not_checked"] = missing
    if place.description:
        facts["business_says"] = place.description[:MAX_TEXT]
    return facts


def _script(text: str) -> str | None:
    arabic, latin = len(re.findall(r"[؀-ۿ]", text)), len(re.findall(r"[a-zA-ZÀ-ÿ]", text))
    if arabic + latin < 8:
        return None  # Too short to be sure, for example "ok" or a city.
    return "arabic" if arabic > latin else "latin"


def _score_line(name: str, value: float, column: int) -> str:
    number = f"{value:g}"
    return _SCORE[column].format(name=name, value=number.replace(".", ",") if column == 0 else number)


def _recommend(place: Place, needs: list[str], asked: list[str], language: str) -> Recommendation:
    """The facts behind a recommendation. Every criterion found not suitable for the need is always given."""
    column = _COLUMN[language]
    relevant = {
        code: found
        for code, found in place.criteria.items()
        if not needs or code in asked or set(needs) & set(CRITERIA[code]["needs"])
    }

    def lines(result: str) -> list[str]:
        return [
            f"{CRITERIA[code]['names'][column]} ({RESULTS[result][column]})" + (f" : {note}" if note else "")
            for code, (found, note) in relevant.items()
            if found == result
        ]

    if needs:
        scores = [_score_line(NEEDS[need][column], place.scores[need], column) for need in needs]
    else:
        scores = [_score_line(_OVERALL[column], place.scores["overall"], column)]
    return Recommendation(place, scores + lines(ResultCode.MET), lines(ResultCode.NOT_MET))


# Asking for a calm place. The AI sometimes forgets it, then calls a noisy place calm: the code makes sure of it.
# Not هادي alone: many Tunisians write it for "this".
_CALM = re.compile(
    r"\b(?:calmes?|tranquilles?|silencieu(?:x|se)|quiet(?:er)?|calm(?:er)?|peaceful|h[ea]d[iy]y?a|rayedh?a?)\b"
    r"|\b(?:sans|peu de|moins de) bruit\b|\b(?:no|little|less|without) noise\b|هادئ|هادية|رايض",
    re.IGNORECASE,
)

# The audit covers ten criteria: nobody can say that a place has no other problem. The AI is told so, and still writes it.
_NO_PROBLEM = re.compile(
    r"\bma\s?f[ae]mm?a?(?:ch|mech|mch|ma)?\s+(?:(?:7at+a|hat+a|mouch|moch|ay)\s+)+(?:mo?u?[cs]h?k[ie]l|7aja|haja)"
    r"|ما\s?فم(?:ة|ا|ّة|ّا|اش|ّاش)\s+(?:حتى|أي)\s+(?:مشكل|حاجة|عائق)"
    r"|\b(?:aucun|pas d['’])\s?(?:autre\s+)?(?:problème|obstacle|souci)|\bno (?:other |major )?(?:problems?|obstacles?|barriers?|issues?)\b"
    r"|لا (?:توجد|يوجد) (?:أي )?(?:مشكلة|مشاكل|عوائق|عائق)",
    re.IGNORECASE,
)


def _without_promises(text: str) -> str:
    """The reply without the sentences that say a place has no problem, when something else is left."""
    kept = [part for part in re.split(r"(?<=[.!?؟])\s+", text) if not _NO_PROBLEM.search(part)]
    return " ".join(kept) or text


def _readable(text: str, places: list[Place]) -> str:
    """The text without the names of places, which are in French in every language."""
    for place in places:
        text = text.replace(place.name, "")
    return text


def answer(
    ai: AiClient,
    *,
    text: str,
    language: str | None,
    history: list[dict[str, str]],
    places: list[Place],
    position: tuple[float, float] | None = None,
    open_place: str | None = None,
    find_texts: Callable[[str, str | None], list[Text]] = lambda question, place_id: [],
) -> Answer:
    """`position` is (longitude, latitude). `places` are then the nearest first. `open_place` is the id of the place on the
    person's screen. `find_texts` searches the published texts."""
    has_position = position is not None
    listed = places[:MAX_LISTED]
    opened = next((number for number, place in enumerate(listed, 1) if place.id == open_place), None)

    def check_wish(wish: Wish) -> None:
        if wish.kind == "about_place" and wish.place is None:
            wish.place = opened
        known = wish.place is not None and 1 <= wish.place <= len(listed)
        if (wish.kind == "about_place" and not known) or (wish.kind == "read_texts" and wish.place is not None and not known):
            raise ValueError("Unknown place")

    wish = ai.generate(
        instructions=WISH_INSTRUCTIONS,
        data=json.dumps(
            {
                "places": [f"{number} {place.name}, {place.city}" for number, place in enumerate(listed, 1)],
                "conversation": history,
                "user_message": text,
            }
            | ({"near_city": nearest_city(*position)} if position else {})
            | ({"open_place": opened} if opened else {}),
            ensure_ascii=False,
        ),
        output=Wish,
        check=check_wish,
    )
    if wish.kind == "find_place" and CriterionCode.AMBIANCE not in wish.criteria and _CALM.search(text):
        wish.criteria.append(CriterionCode.AMBIANCE)
    spoken = language or settle(
        str(wish.language), text, [item["text"] for item in history if item["author"] == "user"]
    )
    # With a shared position and no city in the request, the nearest places come first.
    if has_position and wish.kind == "find_place" and not wish.city:
        wish.near_me = True
    needs = [str(need) for need in dict.fromkeys(wish.needs)]
    chosen: list[Place] = []
    actions: list[dict[str, Any]] = []
    facts: list[Any] = []
    sources: list[Text] = []
    situation = wish.kind
    if wish.kind == "about_place":
        situation, chosen = "about", [listed[wish.place - 1]]
        actions = [{"type": "focus_place", "establishment_id": chosen[0].id}]
    elif wish.kind == "read_texts":
        named = listed[wish.place - 1] if wish.place else None
        sources = find_texts(text, named.id if named else None)
        if named:
            chosen = [named]
            actions = [{"type": "focus_place", "establishment_id": named.id}]
        else:
            # A nice comment does not make a place suitable: the scores decide, as for a recommendation.
            by_id = {place.id: place for place in places if _suits(place, wish)}
            found = list(dict.fromkeys(str(item.place_id) for item in sources if str(item.place_id) in by_id))
            chosen = [by_id[identifier] for identifier in found[:MAX_RECOMMENDED]]
            if chosen:
                actions = [{"type": "show_places", "establishment_ids": [place.id for place in chosen]}]
        shown = {place.id for place in chosen}
        sources = [item for item in sources if item.place_id is None or str(item.place_id) in shown]
        situation = "texts" if sources else "about" if named else "no_texts"
        facts = [
            {"from": TEXT_ORIGINS[item.source], "place": item.place_name, "text": item.text[:MAX_TEXT]} for item in sources
        ]
    elif wish.kind == "find_place":
        if wish.near_me and not has_position and not wish.city:
            situation = "where"
        else:
            chosen = choose(places, wish, has_position)
            situation = "found" if chosen else "nothing"
            # A small area has few places: the ones that suit close by complete the answer.
            if chosen and len(chosen) < MAX_RECOMMENDED and wider(wish.city):
                around = choose(places, wish.model_copy(update={"city": wider(wish.city)}), has_position)
                if added := [place for place in around if place not in chosen]:
                    chosen, situation = [*chosen, *added][:MAX_RECOMMENDED], "found_around"
            # The areas around, another type of place, then another city. The needs and the criteria are never given up.
            nearby = [{"city": wider(wish.city)}] if wider(wish.city) else []
            for change in (*nearby, {"category": None}, {"city": None}, {"category": None, "city": None}):
                if not chosen and any(getattr(wish, name) for name in change):
                    chosen = choose(places, wish.model_copy(update=change), has_position)
                    situation = "alternatives" if chosen else "nothing"
            if chosen:
                actions = [
                    {"type": "set_filters", "needs": needs, "criteria": [], "min_score": None},
                    {"type": "show_places", "establishment_ids": [place.id for place in chosen]},
                ]
    elif wish.kind == "see_city":
        if wish.city:
            longitude, latitude, arabic, _ = (CITIES | AREAS)[wish.city]
            label = arabic if _COLUMN[spoken] == 2 else wish.city
            center = {"longitude": longitude, "latitude": latitude}
            situation, facts = "city", [label]
            actions = [{"type": "move_map", "label": label, "center": center, "zoom": CITY_ZOOM}]
        else:
            situation = "unclear"
    elif wish.kind == "reset_map":
        situation, actions = "reset", [{"type": "clear"}]

    if has_position and situation in ("greeting", "unclear"):
        situation += "_located"

    def check_reply(written: Reply) -> None:
        # One name can be part of another, so the chosen ones are taken out first.
        words = _readable(written.reply, chosen)
        if any(place.name in words for place in places if place not in chosen):
            raise ValueError("Another place is named")
        if not written.reply.strip() or re.search(r"[=_{}]|\w+_\w+", words):
            raise ValueError("Not a sentence")
        arabic = _COLUMN[spoken] == 2
        if spoken == "aeb-Latn" and re.search(r"[\u0600-\u06ff]", words):
            raise ValueError("Two scripts")
        if (_script(words) or ("arabic" if arabic else "latin")) != ("arabic" if arabic else "latin"):
            raise ValueError("Wrong script")

    written = ai.generate(
        instructions=REPLY_INSTRUCTIONS
        + (TUNISIAN_REPLY + guidance.TUNISIAN_REPLIES[spoken] if spoken in guidance.TUNISIAN_REPLIES else ""),
        data=json.dumps(
            {
                "reply_language": LANGUAGE_NAMES[spoken],
                "situation": SITUATIONS[situation] + (NOT_SCORED if wish.other_condition else ""),
                "facts": facts or [(_about if situation == "about" else _facts)(place, wish) for place in chosen],
                "user_message": text,
            },
            ensure_ascii=False,
        ),
        output=Reply,
        check=check_reply,
    )
    asked = [str(code) for code in wish.criteria]
    return Answer(
        Language(spoken), _without_promises(written.reply.strip()), actions, [_recommend(place, needs, asked, spoken) for place in chosen],
        sources,
    )
