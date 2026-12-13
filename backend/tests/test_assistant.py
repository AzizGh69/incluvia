"""What the code guarantees whatever the AI answers, and the routes of the assistant, of speech and of promo codes."""

import base64
import json
import uuid
from types import SimpleNamespace

import pytest
from pydantic import SecretStr

from app.ai import speech
from app.ai.assistant import REPLY_INSTRUCTIONS, WISH_INSTRUCTIONS, Place, Wish, answer
from app.ai.client import AiUnavailable, get_ai
from app.ai.languages import is_arabizi, is_tunisian, settle
from app.config import settings
from app.database import SessionLocal
from app.establishments.models import Establishment
from app.main import app
from app.sample.load import load_sample


HERE = (10.2189, 36.7533)  # Ben Arous


class TwoStepAi:
    """Answers first with a wish, then with a reply, after the same checks as a real provider."""

    def __init__(self, reply="Voici.", **wish):
        self.wish = {"language": "fr", "kind": "find_place", "needs": [], "criteria": [], "category": None, "city": None,
                     "near_me": False, "place": None, "other_condition": False} | wish
        self.reply = reply
        self.sent = []

    def generate(self, *, instructions, data, output, check=None):
        self.sent.append(data)
        result = output.model_validate(self.wish if output is Wish else {"reply": self.reply})
        try:
            check(result)
        except ValueError:
            raise AiUnavailable("invalid_answer") from None
        return result


def place(number, scores=None, city="Tunis", category="cafe", **criteria):
    return Place(
        str(number), f"Lieu {number}", category, city,
        {"overall": 5, "mobility": 5, "vision": 5, "hearing": 5} | (scores or {}),
        {code: (result, f"Note {code}.") for code, result in criteria.items()},
    )


def ask(listed, text="Je cherche un lieu", language=None, position=None, history=(), **turn):
    ai = TwoStepAi(**turn)
    return answer(ai, text=text, language=language, history=list(history), places=listed, position=position), ai


def chosen(result):
    return [item.place.id for item in result.recommendations]


def test_a_noisy_place_is_never_recommended_to_someone_who_wants_a_calm_one():
    noisy = place(1, {"overall": 9}, ambiance="not_met")
    result, ai = ask([noisy], criteria=["ambiance"])
    assert chosen(result) == [] and result.actions == []
    assert "No audited place suits" in ai.sent[1] and "Lieu 1" not in ai.sent[1]


def test_calm_is_a_criterion_next_to_a_need_and_is_explained():
    """The ambiance counts towards no need (D-52), and is still given when someone asks for it."""
    listed = [place(1, {"mobility": 9}, ambiance="not_met"), place(2, {"mobility": 6}, ambiance="met", braille_menu="met")]
    result, ai = ask(listed, needs=["mobility"], criteria=["ambiance"])
    (item,) = result.recommendations
    assert item.place.id == "2" and result.actions[0]["needs"] == ["mobility"]
    assert item.reasons[1:] == ["Ambiance (Adapté) : Note ambiance."]
    assert "Note ambiance." in ai.sent[1]


@pytest.mark.parametrize(
    "text",
    ["Je cherche un café calme à La Marsa", "a quiet café", "أبحث عن مقهى هادئ", "نحب قهوة هادية", "n7eb 9ahwa hedya",
     "un lieu avec peu de bruit"],
)
def test_calm_is_respected_even_when_the_ai_forgets_it(text):
    listed = [place(1, {"overall": 9}, ambiance="partly_met"), place(2, {"overall": 6}, ambiance="met")]
    assert chosen(ask(listed, text=text, language="fr")[0]) == ["2"]


def test_a_condition_the_map_does_not_check_is_said_and_never_becomes_a_need():
    result, ai = ask([place(1, ambiance="met")], other_condition=True)
    assert "does not check" in ai.sent[1] and result.actions[0]["needs"] == []
    assert "does not check" not in ask([place(1)])[1].sent[1]


def test_calm_is_not_added_when_nobody_asked():
    listed = [place(1, {"overall": 9}, ambiance="partly_met"), place(2, {"overall": 6}, ambiance="met")]
    assert chosen(ask(listed, text="هادي قهوة باهية في تونس؟", language="fr")[0]) == ["1", "2"]


def test_every_need_must_be_served_and_the_weakest_counts():
    listed = [place(1, {"mobility": 9, "hearing": 4}), place(2, {"mobility": 6, "hearing": 6}),
              place(3, {"mobility": 9, "hearing": 7})]
    result, _ = ask(listed, needs=["mobility", "hearing"])
    assert chosen(result) == ["3", "2"]


def test_criteria_category_and_city():
    listed = [place(1, wheelchair_ramps="partly_met"), place(2, wheelchair_ramps="met", city="Ariana"),
              place(3, wheelchair_ramps="met", category="shop"), place(4, wheelchair_ramps="met"), place(5)]
    result, _ = ask(listed, criteria=["wheelchair_ramps"], category="cafe", city="Tunis")
    assert chosen(result) == ["4"]


def test_a_place_that_accepts_only_guide_dogs_suits():
    listed = [place(1, animal_friendly="partly_met"), place(2, animal_friendly="not_met")]
    assert chosen(ask(listed, criteria=["animal_friendly"])[0]) == ["1"]


def test_at_most_three_places_the_nearest_first_with_a_position():
    listed = [place(n, {"overall": n}) for n in range(1, 6)]
    assert chosen(ask(listed)[0]) == ["5", "4", "3"]
    assert chosen(ask(listed, near_me=True, position=HERE)[0]) == ["1", "2", "3"]
    result, ai = ask(listed, near_me=True)
    assert chosen(result) == [] and "does not know where they are" in ai.sent[1]


def test_a_barrier_is_always_given_even_when_the_ai_does_not_say_it():
    listed = [place(1, {"vision": 6.5}, spacing="met", animal_friendly="not_met", sign_language="not_met")]
    result, ai = ask(listed, needs=["vision"], reply="Parfait pour vous.")
    (item,) = result.recommendations
    assert item.reasons == ["Cécité / malvoyance : 6,5 sur 10", "Espace de circulation (Adapté) : Note spacing."]
    assert item.barriers == ["Animaux acceptés (Non adapté) : Note animal_friendly."]
    assert "Note animal_friendly." in ai.sent[1] and "Note sign_language." not in ai.sent[1]


@pytest.mark.parametrize(
    "turn",
    [
        {"kind": "about_place", "place": 9},
        {"kind": "about_place", "place": 0},
        {"kind": "about_place"},
        {"kind": "greeting", "reply": "  "},
        {"kind": "greeting", "reply": "مرحبا، كيف يمكنني مساعدتك؟"},  # Arabic letters for a French message.
        {"kind": "greeting", "reply": "Lieu 2 est très bien."},  # Not chosen.
        {"kind": "greeting", "reply": "Ce café a ambiance=no."},
        {"kind": "greeting", "reply": "Le critère toilet_passage est bon."},
    ],
)
def test_unusable_answers_are_refused(turn):
    with pytest.raises(AiUnavailable):
        ask([place(1), place(2)], **turn)


def test_a_name_inside_a_longer_name_is_not_another_place():
    listed = [place(1), place(11, {"overall": 9}, city="Ariana")]
    result, _ = ask(listed, city="Ariana", reply="Je vous propose Lieu 11.")
    assert chosen(result) == ["11"]


def test_another_type_then_another_city_but_never_another_need():
    listed = [place(1, {"hearing": 3}), place(2, {"hearing": 8}, category="shop"),
              place(3, {"hearing": 9}, city="Ariana")]
    result, ai = ask(listed, needs=["hearing"], category="cafe", city="Tunis")
    assert chosen(result) == ["2"] and "Nothing suits exactly" in ai.sent[1]
    assert chosen(ask(listed[:1] + listed[2:], needs=["hearing"], category="cafe", city="Tunis")[0]) == ["3"]
    assert chosen(ask(listed[:1], needs=["hearing"], category="cafe", city="Tunis")[0]) == []


def test_an_area_is_searched_then_the_areas_around_it():
    listed = [place(1, city="Tunis"), place(2, city="Gammarth"), place(3, city="Radès"), place(4, city="Ben Arous")]
    assert chosen(ask(listed, city="Gammarth")[0]) == ["2"]
    assert chosen(ask(listed, city="Tunis")[0]) == ["1", "2"]
    assert chosen(ask(listed, city="Banlieue sud")[0]) == ["3", "4"]
    result, ai = ask([*listed, place(6, {"overall": 4}, city="La Marsa")], city="La Marsa")
    assert chosen(result) == ["6", "2"] and "close by" in ai.sent[1]  # The area asked for stays first.
    result, ai = ask([*listed, place(5, city="La Marsa", category="shop")], city="La Marsa", category="cafe")
    assert chosen(result) == ["2"] and "Nothing suits exactly" in ai.sent[1]
    moved, _ = ask([], kind="see_city", city="La Marsa")
    assert moved.actions[0]["label"] == "La Marsa"


def test_arabizi_has_no_arabic_letters():
    with pytest.raises(AiUnavailable):
        ask([], kind="greeting", language="aeb-Latn", reply="Aslema, chnowa t7eb تلقى el youm?")


def test_about_a_place_even_unsuitable():
    result, ai = ask([place(1, {"overall": 1}, ambiance="not_met")], text="شبيها البلاصة هذي", language="aeb-Arab",
                     kind="about_place", place=1, reply="Lieu 1 فيها برشا حس.")
    assert result.actions == [{"type": "focus_place", "establishment_id": "1"}]
    assert len(result.recommendations[0].barriers) == 1 and "Note ambiance." in ai.sent[1]


def test_the_open_place_is_the_subject_without_its_name():
    cafe = place(2, wheelchair_ramps="not_met", table_height="not_applicable")
    cafe.description = "Tout est accessible."
    ai = TwoStepAi(kind="about_place", needs=["mobility"])
    result = answer(ai, text="C'est adapté en fauteuil ?", language="fr", history=[], places=[place(1), cafe], open_place="2")
    assert json.loads(ai.sent[0])["open_place"] == 2
    assert chosen(result) == ["2"] and result.recommendations[0].barriers
    facts = json.loads(ai.sent[1])["facts"][0]
    # What the business says stays apart from what the visit found, and what was not recorded is named.
    assert facts["not_suitable"] == ["Note wheelchair_ramps."] and facts["business_says"] == "Tout est accessible."
    assert len(facts["not_checked"]) == 3 and "Tout est accessible." not in facts["suitable"]


def test_an_unknown_open_place_is_ignored():
    ai = TwoStepAi(kind="greeting")
    answer(ai, text="Bonjour", language="fr", history=[], places=[place(1)], open_place="9")
    assert "open_place" not in json.loads(ai.sent[0])
    with pytest.raises(AiUnavailable):
        answer(TwoStepAi(kind="about_place"), text="Et ici ?", language="fr", history=[], places=[place(1)], open_place="9")


def test_map_actions():
    moved, _ = ask([], kind="see_city", city="Sousse", language="aeb-Arab", reply="هاني نوريك سوسة.")
    assert moved.actions[0]["label"] == "سوسة" and moved.actions[0]["zoom"] == 12
    assert ask([], kind="reset_map")[0].actions == [{"type": "clear"}]
    assert ask([], kind="see_city")[0].actions == []


def test_the_instructions_do_not_contain_the_test_messages():
    assert "نوج على بلاصة" not in WISH_INSTRUCTIONS + REPLY_INSTRUCTIONS


# Routes


@pytest.fixture
def sample(client):
    with SessionLocal() as session:
        load_sample(session)
    yield client
    app.dependency_overrides.clear()


def talk_with(**turn):
    ai = TwoStepAi(**turn)
    app.dependency_overrides[get_ai] = lambda: ai
    return ai


def test_the_route_recommends_published_places_only(sample):
    ai = talk_with(needs=["mobility"])
    reply = sample.post("/api/assistant/messages", json={"text": "un lieu sans marches"})
    assert reply.status_code == 200, reply.text
    body = reply.json()
    assert body["places"][0]["establishment"]["id"] == body["actions"][1]["establishment_ids"][0]
    assert "Café Exemple Myrte" not in ai.sent[0] and len(json.loads(ai.sent[0])["places"]) == 51


def test_the_position_is_not_sent_to_the_ai(sample):
    ai = talk_with(near_me=True)
    position = {"longitude": 10.179123, "latitude": 36.799456}
    reply = sample.post("/api/assistant/messages", json={"text": "près de moi", "position": position})
    assert reply.json()["places"][0]["establishment"]["name"] == "Café Exemple Jasmin"
    assert reply.json()["places"][0]["establishment"]["distance_m"] < 100
    assert "10.179" not in "".join(ai.sent) and "36.799" not in "".join(ai.sent)


def test_the_assistant_knows_where_the_person_is():
    # Reported by Aziz: with a shared position, it kept asking for the city.
    result, ai = ask([place(1), place(2)], position=HERE)
    assert '"near_city": "Ben Arous"' in ai.sent[0]
    assert chosen(result) == ["1", "2"]  # The nearest first, without the words "near me".
    for kind in ("unclear", "greeting"):
        assert "Never ask where they are" in ask([place(1)], position=HERE, kind=kind)[1].sent[1]
        assert "in which city" in ask([place(1)], kind=kind)[1].sent[1]


@pytest.mark.parametrize(
    "promise",
    ["Ma fama hata moshkel kbir.", "Ma fama hata 7aja okhra t9alleb 3liha.", "ما فمة حتى مشكل.", "Il n'y a aucun autre obstacle.",
     "There are no other barriers."],
)
def test_a_reply_never_promises_that_a_place_has_no_problem(promise):
    arabic = "فمة" in promise
    first = "الدخلة ما فيهاش دروج." if arabic else "Entrée bla droj."
    result, _ = ask([place(1)], language="aeb-Arab" if arabic else "aeb-Latn", reply=f"{first} {promise}")
    assert result.text == first


def test_no_steps_is_still_said():
    assert ask([place(1)], language="aeb-Latn", reply="Ma famech droj.")[0].text == "Ma famech droj."


def test_one_french_word_does_not_end_a_conversation_in_tunisian():
    earlier = [{"author": "user", "text": "n7eb nemchi l blasa"}, {"author": "assistant", "text": "Behi."},
               {"author": "user", "text": "Ben Arous"}]
    assert ask([place(1)], text="café", history=earlier, reply="Behi.")[0].language == "aeb-Latn"
    assert ask([place(1)], text="café")[0].language == "fr"
    assert ask([place(1)], text="Je cherche plutôt un café", history=earlier)[0].language == "fr"


@pytest.mark.parametrize(
    ("text", "expected"),
    [
        ("ahaya win nosken", True),
        ("par exemple café au bien restaurant wla 7ata espace najem no5rej fih", True),
        ("Je cherche un café ouvert à 9h pour 3 personnes", False),
        ("la 3eme rue", False),
        ("Where can I go near the 5th street?", False),
    ],
)
def test_tunisian_in_latin_letters_is_recognised(text, expected):
    assert is_arabizi(text) is expected


def test_the_ai_is_unavailable_and_the_limit(sample):
    assert sample.post("/api/assistant/messages", json={"text": "bonjour"}).json()["code"] == "ai_unavailable"
    for _ in range(39):
        sample.post("/api/assistant/messages", json={"text": "bonjour"})
    assert sample.post("/api/assistant/messages", json={"text": "bonjour"}).status_code == 429


class Gemini:
    """Stands in for the Gemini library. Each call takes the next answer; an exception is raised."""

    def __init__(self, monkeypatch, *answers):
        self.answers, self.calls = list(answers), []
        self.interactions = SimpleNamespace(create=self.create)
        self.keys = []  # The key used for each call.
        monkeypatch.setattr(speech, "gemini_sdk", lambda account="gemini": self.keys.append(account) or self)

    def create(self, **arguments):
        self.calls.append(arguments)
        answer = self.answers.pop(0)
        if isinstance(answer, Exception):
            raise answer
        return answer


def heard(text, code=None):
    note = SimpleNamespace(language_code=code)
    return SimpleNamespace(
        output_text=text, steps=[SimpleNamespace(content=[SimpleNamespace(annotations=[note])])]
    )


def sound(data=b"mp3"):
    return SimpleNamespace(output_audio=SimpleNamespace(data=base64.b64encode(data).decode()) if data else None)


class Quota(Exception):
    status_code = 429


def record(client, data=b"sound", content_type="audio/webm;codecs=opus", **form):
    return client.post("/api/assistant/transcriptions", files={"audio": ("recording", data, content_type)}, data=form)


@pytest.mark.parametrize(
    ("text", "code", "expected"),
    [
        ("نحب قهوة هادية", "ar", "aeb-Arab"),
        ("أبحث عن مقهى هادئ", "ar", "ar"),
        ("Je cherche un café", "fr", "fr"),
        ("A quiet place", "en-US", "en"),
        ("Bonjour", None, "fr"),
    ],
)
def test_speech_to_text(client, monkeypatch, text, code, expected):
    gemini = Gemini(monkeypatch, heard(f" {text} ", code))
    assert record(client).json() == {"text": text, "language": expected}
    assert gemini.calls[0]["store"] is False  # Nothing stays in Google's history.
    assert gemini.calls[0]["input"][0]["mime_type"] == "audio/webm"


def test_gemini_gets_our_words_and_the_names_of_the_places(sample, monkeypatch):
    gemini = Gemini(monkeypatch, heard("القہوة فيها رمب", "ar"))
    assert record(sample).json()["text"] == "القهوة فيها رمب"  # The letter of Urdu is replaced.
    words = gemini.calls[0]["generation_config"]["transcription_config"]["custom_vocabulary"]
    assert {"رمب", "صفاقس", "Café Exemple Jasmin"} <= set(words)
    assert len(words) == len(set(words)) <= 1000


def test_recordings_that_are_refused(client, monkeypatch):
    Gemini(monkeypatch, heard(""))
    assert record(client).status_code == 422  # Silence.
    assert record(client, b"").status_code == 422
    assert record(client, content_type="text/html").status_code == 422
    assert record(client, b"0" * (speech.MAX_AUDIO_BYTES + 1)).status_code == 413


def test_the_microphone_has_no_backup(client, monkeypatch):
    gemini = Gemini(monkeypatch, Quota("what was said"))
    assert record(client).json()["code"] == "ai_unavailable"
    assert len(gemini.calls) == 1


def test_one_error_of_google_is_not_shown(client, monkeypatch):
    Gemini(monkeypatch, RuntimeError(), heard("Bonjour", "fr"))
    assert record(client).json()["text"] == "Bonjour"


def listen(client, text, language="aeb-Arab"):
    return client.post("/api/assistant/speech", json={"text": text, "language": language})


def test_a_sentence_already_read_is_not_asked_again(client, monkeypatch):
    gemini = Gemini(monkeypatch, sound(b"one"), sound(b"two"))
    first = listen(client, "باهي، قيّدت المنحدر.")
    assert (first.status_code, first.content, first.headers["content-type"]) == (200, b"one", "audio/mpeg")
    assert listen(client, " باهي،  قيّدت المنحدر.").content == b"one"
    assert listen(client, "باهي، قيّدت المنحدر.", "ar").content == b"two"  # Another way of speaking.
    assert len(gemini.calls) == 2
    assert all(call["store"] is False for call in gemini.calls)


def three_keys(monkeypatch):
    for name in ("gemini_api_key", "gemini_api_key_2", "gemini_api_key_3"):
        monkeypatch.setattr(settings, name, SecretStr(f"test-{name}"))


def test_the_next_key_reads_with_the_same_model_and_the_same_voice(client, monkeypatch, caplog):
    three_keys(monkeypatch)
    gemini = Gemini(monkeypatch, Quota("secret text"), Quota(), sound(b"third"), sound(b"again"))
    assert listen(client, "secret text", "en").content == b"third"
    assert gemini.keys == ["gemini", "dauph5", "dauph6"]
    assert {call["model"] for call in gemini.calls} == {"gemini-3.8-flash-tts"}
    assert {call["generation_config"]["speech_config"][0]["voice"] for call in gemini.calls} == {"Leda"}
    assert len({str(call["input"]) for call in gemini.calls}) == 1  # And the same way of speaking.
    # The keys without quota are not asked again for a while.
    assert listen(client, "another text", "en").content == b"again" and gemini.keys[3:] == ["dauph6"]
    assert "secret text" not in caplog.text and "test-gemini" not in caplog.text


def test_without_any_quota_left_the_voice_stops(client, monkeypatch):
    three_keys(monkeypatch)
    gemini = Gemini(monkeypatch, Quota(), Quota(), Quota())
    assert listen(client, "Bonjour", "fr").json()["code"] == "ai_unavailable"
    assert listen(client, "Bonjour", "fr").json()["code"] == "ai_unavailable" and len(gemini.calls) == 3


def test_listening_uses_the_next_key(client, monkeypatch):
    three_keys(monkeypatch)
    gemini = Gemini(monkeypatch, RuntimeError(), Quota(), heard("Bonjour", "fr"))
    assert record(client).json()["text"] == "Bonjour"
    assert gemini.keys == ["gemini", "gemini", "dauph5"]  # An error of Google is tried again with the same key.


def test_a_failed_reading_is_not_saved(client, monkeypatch):
    Gemini(monkeypatch, sound(b""), sound(b"later"))
    assert listen(client, "Réessayez", "fr").json()["code"] == "ai_unavailable"
    assert listen(client, "Réessayez", "fr").content == b"later"


def test_only_the_last_readings_are_kept(client, monkeypatch, tmp_path):
    monkeypatch.setattr(settings, "speech_folder", tmp_path)
    monkeypatch.setattr(settings, "speech_files_kept", 2)
    Gemini(monkeypatch, *[sound(bytes([65 + n])) for n in range(4)])
    for n in range(4):
        assert listen(client, f"Phrase {n}", "fr").status_code == 200
    assert len(list(tmp_path.iterdir())) == 2


def test_speech_without_a_key(client):
    assert record(client).json()["code"] == "ai_unavailable"
    assert listen(client, "Sans clé", "fr").json()["code"] == "ai_unavailable"


# Promo codes


def test_an_owner_adds_a_code_that_everyone_sees_on_the_map(sample, people):
    owner, account = people["business"]
    user, stranger = people["user"][0], people["other"][0]
    with SessionLocal() as session:
        cafe = session.query(Establishment).filter_by(name="Restaurant Exemple Olivier").one()
        cafe.owner_id = uuid.UUID(account["id"])
        cafe_id = str(cafe.id)
        session.commit()
    address = f"/api/business/establishments/{cafe_id}/promo-codes"
    code = {"code": "OLIVIER", "description": "Un dessert offert."}

    assert sample.post(address, json=code).status_code == 401
    assert sample.post(address, json=code, headers=user).status_code == 403
    assert sample.post(address, json=code, headers=stranger).status_code == 404
    assert sample.post(address, json=code, headers=owner).status_code == 201
    assert sample.post(address, json=code, headers=owner).status_code == 409
    assert sample.post(address, json=code | {"code": "olivier"}, headers=owner).status_code == 409
    rude = sample.post(address, json=code | {"code": "AUTRE", "description": "Offre pour les connards"}, headers=owner)
    assert (rude.status_code, rude.json()["code"], rude.json()["fields"][0]["field"]) == (422, "bad_words", "description")
    old = {"code": "ANCIEN", "description": "Fini.", "valid_until": "2020-01-01"}
    assert sample.post(address, json=old, headers=owner).status_code == 201
    assert [c["code"] for c in sample.get(address, headers=owner).json()] == ["ANCIEN", "OLIVIER"]

    on_map = {p["name"]: [c["code"] for c in p["promo_codes"]] for p in sample.get("/api/establishments").json()}
    assert on_map["Restaurant Exemple Olivier"] == ["OLIVIER"] and on_map["Café Exemple Jasmin"] == ["JASMIN10"]
    page = sample.get(f"/api/establishments/{cafe_id}").json()
    assert [c["code"] for c in page["promo_codes"]] == ["OLIVIER"]



# Tunisian and standard Arabic


@pytest.mark.parametrize(
    "text", ["نوج على بلاصة هادئة", "انا ما نسمعش", "المدخل مفيهوش منحدر", "شبيها البلاصة هذي", "وين فما قهوة", "ما فماش دروج"]
)
def test_tunisian_is_recognised(text):
    assert is_tunisian(text) and settle("ar", text) == "aeb-Arab" and settle("aeb-Latn", text) == "aeb-Arab"


@pytest.mark.parametrize(
    "text",
    ["أبحث عن مقهى هادئ في تونس", "هل يوجد مطعم بدون درج لأمي؟", "أريد مكانا غير مشوش", "مشمش مفروش ومنعش",
     "يوجد منحدر عند المدخل لكنه ضيق وشديد الانحدار", "هذه المدينة لي", "لا توجد قائمة طعام بطريقة برايل"],
)
def test_standard_arabic_is_not_called_tunisian(text):
    assert not is_tunisian(text) and settle("ar", text) == "ar"


def test_the_script_is_read_from_the_text():
    assert settle("aeb-Arab", "n7eb 9ahwa rayedha") == "aeb-Latn"
    assert settle("ar", "warrini soussa") == "aeb-Latn"
    assert settle("fr", "Café Exemple") == "fr" and settle("en", "?") == "en"


@pytest.mark.parametrize(("failures", "heard"), [(3, True), (4, False)])
def test_listening_survives_three_failures_in_a_row(failures, heard):
    from types import SimpleNamespace

    from app.ai import speech
    from app.ai.client import AiUnavailable

    class Outage(Exception):
        status_code = 500

    waits = []

    def create(**options):
        waits.append(options["timeout"])
        if len(waits) <= failures:
            raise Outage
        return SimpleNamespace(output_text="un café calme", steps=[])

    sdk = SimpleNamespace(interactions=SimpleNamespace(create=create))
    if heard:
        assert speech.transcribe(b"x", "audio/webm", None, sdk=sdk) == ("un café calme", "fr")
    else:
        with pytest.raises(AiUnavailable):
            speech.transcribe(b"x", "audio/webm", None, sdk=sdk)
    assert len(waits) == 4 and max(waits) <= 10
