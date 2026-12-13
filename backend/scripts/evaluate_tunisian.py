"""Checks the two chatbots on 12 messages written by a Tunisian speaker, with real calls. Run by hand, never by the tests.

    python scripts/evaluate_tunisian.py --provider groq --pause 25
    python scripts/evaluate_tunisian.py --provider groq-second --pause 25
    python scripts/evaluate_tunisian.py --provider groq --only 2 11

The messages are kept exactly as Aziz typed them, mistakes included. They are not in the instructions of the AI, and the
expected results were written before the first run. Do not change one to make it pass. A person must read the replies:
this script does not judge whether they sound Tunisian. Each answer is added to evaluations/tunisian.jsonl.
"""

import argparse
import json
import sys
import time
from datetime import date
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app.ai.assistant import Place, answer  # noqa: E402
from app.ai.audit import Recorded, read_message  # noqa: E402
from app.ai.client import AiUnavailable, provider_client  # noqa: E402
from app.sample.load import read_sample_data  # noqa: E402

RESULTS = Path(__file__).resolve().parent.parent / "evaluations" / "tunisian.jsonl"
JASMIN, FLEUR = "Café Exemple Jasmin", "Café Exemple Fleur"

NO_STEPS = {
    item.name for item in read_sample_data().places
    if item.status == "published" and item.criteria["wheelchair_ramps"]["result"] == "met"
}

# (message, conversation before it, what must be true of the answer)
ASSISTANT = {
    1: ("نوج على بلاصة هادئة لولدي الي عندو التوحد", [],
        {"needs sensory": lambda a: filters(a) == ["sensory"],
         "only calm places": lambda a: bool(names(a)) and not names(a) & {JASMIN, FLEUR}}),
    2: ("امي تستعمل كرسي متحرك , اناهي القهوة لي ما فيهاش دروج", [],
        {"only cafés without steps": lambda a: bool(names(a)) and names(a) <= NO_STEPS, "needs mobility": lambda a: filters(a) == ["mobility"]}),
    3: ("انا ما نسمعش هل العمال فالقهوة يحكيو بلغة الاشارة", [],
        {"only cafés that sign": lambda a: all(r.place.criteria["sign_language"][0] == "met" or r.barriers for r in a.recommendations)}),
    4: ("هل نجم نجيب الكلب المساعد معايا", [],
        {"no place that refuses dogs": lambda a: "Musée Exemple des Arts" not in names(a)}),
    5: ("شبيها البلاصة هذي نوت متاعها طايحة",
        [{"author": "user", "text": "Café Exemple Fleur"}, {"author": "assistant", "text": "هاذي Café Exemple Fleur في أريانة."}],
        # Stricter since the first run: it accepted a reply about another café.
        {"about the same place": lambda a: names(a) == {FLEUR}}),
    6: ("نحب بلاصة قريبة", [], {"asks where": lambda a: not a.recommendations}),
}
# (message, criteria already recorded, accepted results)
AUDIT = {
    7: ("فالزيارة المدخل فيه درجتين و مفيهوش منحدر", [], {"wheelchair_ramps": {"not_met"}}),
    8: ("فالزيارة المرحاض كان لاباس اما الباب ضيق", [], {"toilet_passage": {"partly_met", "not_met"}}),
    9: ("فالزيارة الموسيقة و الضو كانو قويين", [], {"ambiance": {"not_met"}}),
    10: ("فالزيارة العمال فالقهوة قالو ينجمو يكتبو بالنسبة للاشخاص الي ما يحكيوش", [],
         {"written_communication": {"partly_met", "met"}}),
    11: ("اسف غلطت ة طلع فما منحدر فالباب الخلفي", [Recorded("wheelchair_ramps", "not_met", "Deux marches, sans rampe.")],
         {"wheelchair_ramps": {"partly_met", "met"}}),
    12: ("منيش متأكد من قائمة الطعام هل تدعم لغة برايل او لا", [], {}),
}


def names(result) -> set[str]:
    return {item.place.name for item in result.recommendations}


def filters(result) -> list[str]:
    return next((action["needs"] for action in result.actions if action["type"] == "set_filters"), [])


def sample_places() -> list[Place]:
    return [
        Place(
            item.key, item.name, item.category, item.city, {area: s["value"] for area, s in item.scores.items()},
            {code: (c["result"], c["note"]) for code, c in item.criteria.items()},
        )
        for item in read_sample_data().places
        if item.status == "published"
    ]


def check(ai, number: int) -> dict:
    if number in ASSISTANT:
        text, history, expected = ASSISTANT[number]
        result = answer(ai, text=text, language=None, history=history, places=sample_places())
        return {
            "failed": [name for name, test in expected.items() if not test(result)],
            "got": {"places": sorted(names(result)), "actions": [action["type"] for action in result.actions]},
            "language": str(result.language),
            "reply": result.text,
        }
    text, recorded, accepted = AUDIT[number]
    outcome = read_message(
        ai, category="cafe", recorded=recorded, conversation=[], message=text, language=None, note_language="fr"
    )
    got = {item.criterion: item.result for item in outcome.findings}
    failed = [code for code, results in accepted.items() if got.get(code) not in results]
    return {
        "failed": failed + [f"added {code}" for code in got if code not in accepted],
        "got": got,
        "language": str(outcome.language),
        "reply": outcome.reply,
    }


def main() -> None:
    sys.stdout.reconfigure(encoding="utf-8")
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--provider", choices=["groq", "groq-second", "gemini-lite", "gemini"], default="groq")
    parser.add_argument("--only", nargs="+", type=int, choices=range(1, 13))
    parser.add_argument("--pause", type=float, default=0, help="seconds between calls, for limits per minute")
    arguments = parser.parse_args()
    ai = provider_client(arguments.provider)
    passed = answered = 0
    for index, number in enumerate(arguments.only or range(1, 13)):
        if index:
            time.sleep(arguments.pause)
        started = time.monotonic()
        try:
            row = check(ai, number)
        except AiUnavailable as error:
            print(f"{number}: no answer ({error.reason})", flush=True)
            if error.reason in ("quota", "refused", "not_configured"):
                break
            row = {"failed": [error.reason]}
        row = {"date": date.today().isoformat(), "model": ai.model, "message": number} | row
        row["seconds"] = round(time.monotonic() - started, 1)
        answered += 1
        passed += not row["failed"]
        with RESULTS.open("a", encoding="utf-8", newline="\n") as file:
            file.write(json.dumps(row, ensure_ascii=False) + "\n")
        print(json.dumps(row, ensure_ascii=False), flush=True)
    print(f"{passed} of {answered} as expected, with {ai.model}")


if __name__ == "__main__":
    main()
