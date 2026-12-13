"""What the code guarantees whatever the AI answers."""

import pytest

from app.ai import guidance
from app.ai.audit import CHAT_INSTRUCTIONS, Recorded, read_message, suggest_scores
from app.ai.privacy import is_revealing, sounds_like_a_customer, without_revealing_sentences
from app.enums import Language
from app.ontology.content import CRITERIA
from tests.helpers import FakeAi, chat_turn, score_sheet


def read(turn, message="Il y a une rampe large à l'entrée.", recorded=(), language=None):
    ai = FakeAi(turn)
    outcome = read_message(
        ai, category="cafe", recorded=list(recorded), conversation=[], message=message, language=language, note_language="fr"
    )
    return outcome, ai


def test_nothing_is_recorded_without_the_auditors_own_words():
    outcome, _ = read(
        chat_turn(
            ("wheelchair_ramps", "une rampe large", "met", "Rampe large à l'entrée."),
            ("table_height", "les tables sont basses", "met", "Tables basses."),
            reply="C'est noté pour la rampe et les tables.",
        )
    )
    assert [f.criterion for f in outcome.findings] == ["wheelchair_ramps"]
    # The reply claimed more than what was kept, so it is replaced.
    assert "Hauteur des tables" in outcome.reply and "noté pour" not in outcome.reply


@pytest.mark.parametrize("quote", ["", "  ", "...", "؟"])
def test_an_empty_quote_proves_nothing(quote):
    outcome, _ = read(chat_turn(("wheelchair_ramps", quote, "met", "Rampe.")))
    assert outcome.findings == []


def test_quotes_ignore_case_accents_and_punctuation():
    outcome, _ = read(chat_turn(("wheelchair_ramps", "Une rampe large, a l’entree", "met", "Rampe large.")))
    assert len(outcome.findings) == 1
    outcome, _ = read(
        chat_turn(("wheelchair_ramps", "فمة منحدر", "met", "Rampe."), language="aeb-Arab"), message="فمّة مُنحدر واسع في الباب"
    )
    assert len(outcome.findings) == 1


def test_an_unclear_criterion_is_asked_about_not_recorded():
    outcome, _ = read(
        chat_turn(
            ("ambiance", "ça va", "partly_met", "Correct."), unclear=["ambiance"], reply="Il y a du bruit ?"
        ),
        message="L'ambiance, ça va",
    )
    assert outcome.findings == [] and outcome.reply == "Il y a du bruit ?"


@pytest.mark.parametrize("language", list(Language))
def test_the_service_dog_question_is_proposed_until_it_is_answered(language):
    question = guidance.SERVICE_DOG_QUESTION[language]
    message = {"ar": "يوجد منحدر عند المدخل", "aeb-Arab": "فمة منحدر في الباب", "aeb-Latn": "famma rampe fel beb",
               "en": "There is a wide ramp at the entrance."}.get(
        language, "Il y a une rampe large à l'entrée."
    )
    outcome, _ = read(chat_turn(language=language), message)
    assert outcome.questions == [question]
    pets_only = Recorded("animal_friendly", "met", "Animaux acceptés.", {})
    assert read(chat_turn(language=language), message, recorded=[pets_only])[0].questions == [question]
    answered = Recorded("animal_friendly", "met", None, {"service_dogs_accepted": False})
    assert read(chat_turn(language=language), message, recorded=[answered])[0].questions == []


def test_service_dogs_are_kept_when_the_result_changes():
    known = Recorded("animal_friendly", "met", None, {"service_dogs_accepted": True})
    outcome, _ = read(
        chat_turn(("animal_friendly", "pas les chats", "partly_met", "Chiens d'assistance seulement.")),
        message="En fait, pas les chats",
        recorded=[known],
    )
    assert outcome.findings[0].details == {"service_dogs_accepted": True}


def test_questions_never_reveal_the_visit():
    outcome, _ = read(
        chat_turn(questions=["C'est pour un audit, avez-vous une rampe ?", "Vous avez un menu en braille ?"])
    )
    assert outcome.questions[0] == "Vous avez un menu en braille ?" and len(outcome.questions) == 2
    assert not sounds_like_a_customer("Quel est votre score d'accessibilité ?")
    assert not sounds_like_a_customer("Are you ready for the audit?")
    assert sounds_like_a_customer("Avez-vous une boucle auditive ?")
    assert all(sounds_like_a_customer(q) and not is_revealing(q.replace("je peux", "")) for q in [guidance.SERVICE_DOG_QUESTION["fr"]])


REVEALING = [
    "Très calme ce matin.", "Bruyant à midi.", "Vu le 12/12/2026.", "À 10h30, la salle est pleine.", "Calme le mardi.",
    "L'auditeur a vu une rampe.", "Pendant la visite, la rampe était fermée.", "Le serveur accepte les chiens.",
    "Le personnel a dit que les chiens sont acceptés.", "J'ai vu une rampe.", "The waiter said dogs are fine.",
    "I saw a ramp.", "Quiet in the morning.", "Crowded on 12 March.", "Busy at 5 pm.", "The manager signs.",
    "Audit terminé.", "Place audited.", "The auditors saw a ramp.", "Lieu audité.", "L'auditrice a vu une rampe.",
    "قال النادل إن الكلاب مقبولة.", "المكان هادئ اليوم.", "هادئ في الصباح.", "لاحظ المدقق وجود منحدر.", "مزدحم يوم الجمعة.",
]
HARMLESS = [
    "Rampe large à l'entrée.", "Passage de 1.20 m, porte de 80-90 cm.", "Deux marches sans rampe.", "2/3 des tables sont basses.",
    "Le personnel répond par écrit.", "Aucun employeur.", "Staff may write on paper.", "Visitors can sit at low tables.",
    "Service dogs are accepted.", "Le menu est affiché, mais pas en braille.", "منحدر واسع عند المدخل.",
    "Bonne accessibilité pour l'audition.", "Le handicap auditif est pris en compte.", "Une boucle auditive est installée.",
    "Good support for auditory needs.", "Clear hearing support in the auditorium.",
    "لا توجد قائمة بطريقة برايل.", "يقبل المكان كلاب المساعدة.", "Musique forte et lumière vive.", "ممر ضيق بين الطاولات.",
]


@pytest.mark.parametrize("text", REVEALING)
def test_revealing_sentences_are_removed(text):
    assert without_revealing_sentences(f"Rampe large. {text}") == "Rampe large."


@pytest.mark.parametrize("text", HARMLESS)
def test_harmless_sentences_are_kept(text):
    assert without_revealing_sentences(text) == text


def test_notes_are_protected_but_the_result_is_kept():
    outcome, _ = read(chat_turn(("wheelchair_ramps", "rampe", "met", "Le serveur a dit qu'il y a une rampe.")))
    assert outcome.findings[0].note is None and outcome.findings[0].result == "met"


# Scores

ALL = [Recorded(code, "met", "Adapté.") for code in CRITERIA]


def by_area(suggestions):
    return {item.area: item for item in suggestions}


def test_four_scores_rounded_to_half_points():
    scores = by_area(suggest_scores(FakeAi(score_sheet(mobility=8.3)), ALL, "fr"))
    assert list(scores) == ["overall", "mobility", "vision", "hearing"]
    assert scores["mobility"].value == 8.5 and scores["mobility"].reason == "Rampe large."


def test_not_applicable_is_never_shown_to_the_ai():
    recorded = [Recorded("wheelchair_ramps", "met", "Rampe."), Recorded("table_height", "not_applicable", "Debout.")]
    ai = FakeAi(score_sheet())
    suggest_scores(ai, recorded, "fr")
    assert [item["criterion"] for item in ai.calls[0]["data"]["evidence"]] == ["wheelchair_ramps"]


def test_missing_evidence_is_stated_never_scored():
    recorded = [Recorded("wheelchair_ramps", "met", "Rampe.")]
    # The AI invents scores for needs without evidence: they are ignored.
    scores = by_area(suggest_scores(FakeAi(score_sheet()), recorded, "fr"))
    assert scores["mobility"].value == 8
    assert scores["mobility"].reason == "Rampe large. Non vérifié : Hauteur des tables, Espace de circulation, Accès aux toilettes."
    assert scores["hearing"].value is None
    assert scores["hearing"].reason == "Non vérifié : Langue des signes, Communication écrite, Alertes visuelles."
    assert "Menu en braille" in scores["overall"].reason


def test_the_ambiance_counts_only_towards_the_overall_score():
    """It belongs to no need (D-52)."""
    ai = FakeAi(score_sheet(mobility=None, vision=None, hearing=None))
    scores = by_area(suggest_scores(ai, [Recorded("ambiance", "met", "Calme.")], "fr"))
    assert ai.calls[0]["data"]["evidence"][0]["needs"] == []
    assert scores["overall"].value == 7 and all(scores[need].value is None for need in ("mobility", "vision", "hearing"))
    assert all("Ambiance" not in scores[need].reason for need in ("mobility", "vision", "hearing"))


def test_a_need_where_nothing_applies_has_no_score():
    recorded = [Recorded(code, "not_applicable" if "hearing" in CRITERIA[code]["needs"] else "met") for code in CRITERIA]
    scores = by_area(suggest_scores(FakeAi(score_sheet(hearing=None)), recorded, "en"))
    assert scores["hearing"].value is None and "No recorded criterion applies" in scores["hearing"].reason


def test_without_any_evidence_the_ai_is_not_called():
    ai = FakeAi()
    assert all(item.value is None and item.reason for item in suggest_scores(ai, [], "ar"))
    assert ai.calls == []


def test_a_missing_score_is_refused():
    with pytest.raises(ValueError):
        suggest_scores(FakeAi(score_sheet(vision=None)), ALL, "fr")


def test_reasons_are_protected():
    sheet = score_sheet(reason="Rampe large. Le serveur a dit que c'était calme ce matin.")
    assert {item.reason for item in suggest_scores(FakeAi(sheet), ALL, "fr")} == {"Rampe large."}


def test_guidance_covers_everything():
    assert set(guidance.RESULTS) == set(CRITERIA)
    assert set(guidance.SCORE_LEVELS) == {"overall", "mobility", "vision", "hearing"}
    for texts in (guidance.REPLY_EXAMPLES, guidance.SERVICE_DOG_QUESTION, guidance.SAY_AGAIN, guidance.NOTED,
                  guidance.LOOK_AT, guidance.NOTHING_LEFT, *guidance.IS_IT_USABLE.values()):
        assert set(texts) == set(Language)
    assert all(code in CHAT_INSTRUCTIONS for code in CRITERIA)


@pytest.mark.parametrize(
    ("reply", "language"),
    [("C'est noté pour le menu.", "fr"), ("Noted.", "en"), ("تم تسجيل سؤالكم.", "ar"), ("باهي، قيّدت المنيو.", "aeb-Arab"),
     ("Behi, 9ayyadt el menu.", "aeb-Latn")],
)
def test_a_reply_cannot_claim_a_record_when_nothing_is_recorded(reply, language):
    outcome, _ = read(chat_turn(reply=reply, language=language, unclear=["braille_menu"]), message="menu ?")
    assert outcome.reply != reply and outcome.findings == []
    kept, _ = read(chat_turn(reply="Regardez l'entrée.", unclear=[]), message="bonjour")
    assert kept.reply == "Regardez l'entrée."


# The mistakes seen with real answers on 2026-12-13


@pytest.mark.parametrize(
    ("message", "language", "criterion"),
    [
        ("i ya un ramp", "fr", "wheelchair_ramps"),
        ("Il y a une rampe à l'entrée.", "fr", "wheelchair_ramps"),
        ("oui il y a une rampe", "fr", "wheelchair_ramps"),
        ("there is a ramp", "en", "wheelchair_ramps"),
        ("fama rampe", "aeb-Latn", "wheelchair_ramps"),
        ("فمّة منحدر", "aeb-Arab", "wheelchair_ramps"),
        ("يوجد منحدر عند المدخل", "ar", "wheelchair_ramps"),
        ("il y a des tables", "fr", "table_height"),
        ("il y a des toilettes", "fr", "toilet_passage"),
    ],
)
def test_a_thing_that_exists_is_not_yet_suitable(message, language, criterion):
    outcome, _ = read(chat_turn((criterion, message, "met", "Présent."), language=language), message=message)
    assert outcome.findings == [] and outcome.reply == guidance.IS_IT_USABLE[criterion][language]


@pytest.mark.parametrize(
    ("message", "result"),
    [("la rampe est large", "met"), ("il n'y a pas de rampe", "not_met"), ("rampe trop raide", "partly_met"),
     ("pas de marches", "met"), ("oui, la rampe", "met"), ("famma rampe wes3a", "met"), ("no ramp", "not_met")],
)
def test_what_says_more_than_existing_is_recorded(message, result):
    outcome, _ = read(chat_turn(("wheelchair_ramps", message, result, "Rampe.")), message=message)
    assert [item.result for item in outcome.findings] == [result]


def test_a_braille_menu_only_has_to_exist():
    outcome, _ = read(chat_turn(("braille_menu", "un menu en braille", "met", "Menu en braille.")), "Il y a un menu en braille")
    assert len(outcome.findings) == 1


def test_a_note_in_another_language_is_dropped_but_the_result_is_kept():
    outcome, _ = read(
        chat_turn(("toilet_passage", "toilettes trop petites", "partly_met", "The toilets are small."), reply="Noted for the toilets."),
        message="Les toilettes trop petites pour un fauteuil",
    )
    assert outcome.findings[0].result == "partly_met" and outcome.findings[0].note is None
    assert outcome.reply.startswith("C'est noté : Accès aux toilettes. Vous pouvez regarder maintenant : Rampes")


@pytest.mark.parametrize(
    ("message", "language"),
    [("w mba3d , chnowa nchouf", "aeb-Latn"), ("Et ensuite ?", "fr"), ("what should I check", "en"), ("شنوة نشوف توا", "aeb-Arab")],
)
def test_a_question_gets_an_answer_even_when_the_ai_records_something(message, language):
    turn = chat_turn(("wheelchair_ramps", "il y a une rampe", "met", "Rampe."), language=language)
    outcome, _ = read(turn, message=message, recorded=[Recorded("table_height", "met")])
    assert outcome.findings == []
    assert outcome.reply.startswith(guidance.LOOK_AT[language].split("{")[0])


def test_our_own_reply_says_when_nothing_is_left():
    outcome, _ = read(chat_turn(reply=""), message="Et ensuite ?", recorded=ALL)
    assert outcome.reply == guidance.NOTHING_LEFT["fr"]


def test_our_own_reply_stays_on_what_the_auditor_spoke_about():
    outcome, _ = read(chat_turn(reply="What about the tables and the toilets?"), message="les toilettes sont petites")
    assert outcome.reply == guidance.IS_IT_USABLE["toilet_passage"]["fr"]
