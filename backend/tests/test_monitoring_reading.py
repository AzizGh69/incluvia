"""What the monitoring understands in a review. Nothing here needs the database."""

import pytest

from app.enums import IssueCode as I
from app.monitoring.reading import read_review

PROBLEMS = [
    ("La rampe est en panne depuis un mois.", {I.ENTRANCE}),
    ("Pas de rampe, trois marches à l'entrée.", {I.ENTRANCE}),
    ("Toilettes fermées à clé.", {I.TOILETS}),
    ("Les toilettes ne sont pas accessibles.", {I.TOILETS}),
    ("L'ascenseur ne marche pas.", {I.EQUIPMENT}),
    ("Personne ne signe, pas d'interprète.", {I.COMMUNICATION}),
    ("The toilets were locked and the aisle is too narrow.", {I.TOILETS, I.CIRCULATION}),
    ("No ramp at all", {I.ENTRANCE}),
    ("The lift doesn't work", {I.EQUIPMENT}),
    ("المصعد معطل", {I.EQUIPMENT}),
    ("لا يوجد منحدر", {I.ENTRANCE}),
    ("المرحاض مغلق", {I.TOILETS}),
    ("المدخل فيه درج", {I.ENTRANCE}),
    ("el sansour mkasser", {I.EQUIPMENT}),
    ("mafamech rampe w el twalet msakra", {I.ENTRANCE, I.TOILETS}),
    ("Je suis tombée à l'entrée, le sol était glissant.", {I.INJURY}),
    ("Je suis tombée sur la rampe", {I.INJURY}),
    ("I fell on the ramp and went to hospital", {I.INJURY}),
    ("طحت قدام الباب", {I.INJURY}),
    ("Ils ont refusé mon chien guide.", {I.REFUSED_ENTRY}),
    ("They refused my guide dog", {I.REFUSED_ENTRY}),
    ("Bloquée dans l'ascenseur vingt minutes", {I.TRAPPED}),
    ("Le serveur s'est moqué de mon fils, humiliant", {I.DISCRIMINATION}),
]
FINE = [
    "Entrée de plain-pied, sans marche.", "Accueil patient et entrée facile en fauteuil.", "Pas de problème avec la rampe.",
    "Je suis tombé sur ce café par hasard, superbe.", "No steps, no problem, great toilets.", "Toilettes accessibles et propres.",
    "ما فماش درج", "El 7lou bnin barcha", "Blasa behia barcha", "el musique 3alia w el blasa dima m3obbia", "Best pastries in the area, and very friendly staff. Expect loud music.", "Aucun accident, personnel attentif.", "",
]


@pytest.mark.parametrize("comment,issues", PROBLEMS)
def test_names_the_problem(comment, issues):
    found = {finding.issue for finding in read_review(comment, 2)}
    assert issues <= found, found


@pytest.mark.parametrize("comment", FINE)
def test_leaves_the_others_alone(comment):
    assert read_review(comment, 3) == []


def test_quotes_the_sentence_that_says_it():
    [finding] = read_review("Très bonne cuisine. Les toilettes étaient fermées, dommage.", 3)
    assert finding.excerpt == "Les toilettes étaient fermées"
