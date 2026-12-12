from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app import examples
from app.database import get_session
from app.errors import documented
from app.ontology import models, schemas

router = APIRouter(prefix="/ontology", tags=["Ontology"])


def _names(item: models.Need | models.Criterion | models.Result) -> dict[str, schemas.Name]:
    return {name.language: schemas.Name(text=name.name, needs_review=name.needs_review) for name in item.names}


@router.get("", responses=documented(examples.ONTOLOGY, built=True))
def get_ontology(session: Session = Depends(get_session)) -> schemas.Ontology:
    """Needs, criteria and possible results, with their names. Use it for labels and filters."""

    def items(model, *related):
        loading = [selectinload(relation) for relation in (model.names, *related)]
        return session.scalars(select(model).order_by(model.position).options(*loading)).all()

    needs = items(models.Need)
    criteria = items(models.Criterion, models.Criterion.needs, models.Criterion.results)
    results = items(models.Result)
    need_order = [need.code for need in needs]
    result_order = [result.code for result in results]

    return schemas.Ontology(
        needs=[schemas.Need(code=need.code, names=_names(need)) for need in needs],
        criteria=[
            schemas.Criterion(
                code=criterion.code,
                names=_names(criterion),
                needs=sorted((link.need_code for link in criterion.needs), key=need_order.index),
                results=sorted((link.result_code for link in criterion.results), key=result_order.index),
            )
            for criterion in criteria
        ],
        results=[schemas.Result(code=result.code, names=_names(result)) for result in results],
    )
