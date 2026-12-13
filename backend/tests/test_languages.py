"""Which language a short message is in, before the AI answers it."""

import pytest

from app.ai.languages import clear_language, settle, wrong_language


@pytest.mark.parametrize(
    ("text", "expected"),
    [
        ("i ya un ramp", "fr"),
        ("oui il ya un", "fr"),
        ("il y a une rampe", "fr"),
        ("toilette petit", "fr"),
        ("the ramp is wide", "en"),
        ("kfiech naaref chnowa lezemni nchouf twewel cv mch twel barcha", "aeb-Latn"),
        ("fama rampe ama dhay9a barcha", "aeb-Latn"),
        # Tunisian with French words: never taken for French.
        ("mafihch une rampe", None),
        ("el menu mouch en braille", None),
        ("rampe", None),
        ("فما رامب", None),
    ],
)
def test_clear_language(text, expected):
    assert clear_language(text) == expected


def test_french_with_mistakes_is_not_tunisian():
    assert settle("aeb-Latn", "i ya un ramp") == "fr"
    assert settle("aeb-Latn", "mafihch rampe") == "aeb-Latn"


@pytest.mark.parametrize(
    ("text", "expected", "wrong"),
    [
        ("The toilets are small.", "fr", True),
        ("Les toilettes sont petites.", "fr", False),
        ("المراحيض ضيقة.", "fr", True),
        ("Les toilettes sont petites.", "ar", True),
        ("Behi, 9ayyadt er-rampe.", "fr", True),
        ("Behi, 9ayyadt er-rampe.", "aeb-Latn", False),
        # Too little to tell.
        ("Rampe.", "en", False),
        ("", "fr", False),
    ],
)
def test_a_text_clearly_in_another_language(text, expected, wrong):
    assert wrong_language(text, expected) is wrong
