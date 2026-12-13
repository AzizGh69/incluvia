"""Loads the ontology into the database. Can be run again safely: python -m app.ontology.load"""

from sqlalchemy.orm import Session

from app.database import SessionLocal
from app.enums import Language
from app.ontology.content import CRITERIA, NEEDS, RESULTS
from app.ontology.models import (
    Criterion,
    CriterionName,
    CriterionNeed,
    CriterionResult,
    Need,
    NeedName,
    Result,
    ResultName,
)

LANGUAGES = (Language.FRENCH, Language.ENGLISH, Language.ARABIC)


def load_ontology(session: Session) -> None:
    """Adds or updates every item. It does not remove items deleted from content.py: that takes a migration, such as 0004."""

    def save_names(model, names, **key) -> None:
        for language, name in zip(LANGUAGES, names, strict=True):
            session.merge(
                model(language=language, name=name, needs_review=language == Language.ARABIC, **key)
            )

    for position, code in enumerate(NEEDS, start=1):
        session.merge(Need(code=code, position=position))
    for position, code in enumerate(RESULTS, start=1):
        session.merge(Result(code=code, position=position))
    for position, (code, criterion) in enumerate(CRITERIA.items(), start=1):
        session.merge(Criterion(code=code, position=position, auditor_note=criterion["auditor_note"]))
    session.flush()

    for code, names in NEEDS.items():
        save_names(NeedName, names, need_code=code)
    for code, names in RESULTS.items():
        save_names(ResultName, names, result_code=code)
    for code, criterion in CRITERIA.items():
        save_names(CriterionName, criterion["names"], criterion_code=code)
        for need_code, is_confirmed in criterion["needs"].items():
            session.merge(CriterionNeed(criterion_code=code, need_code=need_code, is_confirmed=is_confirmed))
        for result_code in RESULTS:
            session.merge(CriterionResult(criterion_code=code, result_code=result_code))
    session.commit()


if __name__ == "__main__":
    with SessionLocal() as session:
        load_ontology(session)
    print(f"Ontology loaded: {len(NEEDS)} needs, {len(CRITERIA)} criteria, {len(RESULTS)} results.")
