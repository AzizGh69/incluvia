"""Which language a short message is in, before the AI answers it."""

import pytest

from app.ai.languages import clear_language, settle


@pytest.mark.parametrize(
    ("text", "expected"),
    [
        ("i ya un ramp", "fr"),
        ("oui il ya un", "fr"),
        ("il y a une rampe", "fr"),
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
