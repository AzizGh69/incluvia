"""The confirmed scores of an establishment: those of its last confirmed audit.

An audit that is not confirmed is never read here, so during an update request the previous scores
stay in place until the new ones are confirmed.
"""

from sqlalchemy import case, func, select
from sqlalchemy.dialects.postgresql import distinct_on

from app.audits.models import Audit, Evidence, Score
from app.enums import AuditStatus, CriterionCode, NeedCode
from app.ontology.models import CriterionNeed
from app.requests.models import Request
from app.schemas import CriterionFinding

AREAS = ("overall", *NeedCode)


def last_confirmed_audits():
    return (
        select(Request.establishment_id.label("establishment_id"), Audit.id.label("audit_id"))
        .ext(distinct_on(Request.establishment_id))
        .join(Audit, Audit.request_id == Request.id)
        .where(Audit.status == AuditStatus.CONFIRMED, Audit.confirmed_at.is_not(None))
        .order_by(Request.establishment_id, Audit.confirmed_at.desc(), Audit.id)
        .subquery("last_confirmed_audit")
    )


def confirmed_scores(audits):
    """One row per establishment with the five confirmed values. A partly confirmed audit gives no row."""
    values = {
        area: func.max(
            case((Score.need_code.is_(None) if area == "overall" else Score.need_code == area, Score.confirmed_value))
        ).label(area)
        for area in AREAS
    }
    return (
        select(audits.c.establishment_id, audits.c.audit_id, *values.values())
        .join(Score, Score.audit_id == audits.c.audit_id)
        .group_by(audits.c.establishment_id, audits.c.audit_id)
        .having(func.count(Score.confirmed_value) == len(AREAS))
        .subquery("confirmed_scores")
    )


def has_criterion_met(scores, criterion: str):
    return (
        select(1)
        .where(
            Evidence.audit_id == scores.c.audit_id,
            Evidence.criterion_code == criterion,
            Evidence.result_code == "met",
        )
        .exists()
    )


def score_set(row) -> dict[str, float]:
    return {area: float(getattr(row, area)) for area in AREAS}


def criterion_needs(session) -> dict[str, list[str]]:
    needs: dict[str, list[str]] = {}
    for link in session.scalars(select(CriterionNeed).order_by(CriterionNeed.need_code)):
        needs.setdefault(link.criterion_code, []).append(link.need_code)
    return needs


def criterion_findings(session, audit_id) -> list[CriterionFinding]:
    """What was found, as shown to the public and to the business."""
    needs = criterion_needs(session)
    evidence = session.scalars(select(Evidence).where(Evidence.audit_id == audit_id)).all()
    order = list(CriterionCode)
    return [
        CriterionFinding(
            criterion=item.criterion_code,
            needs=needs.get(item.criterion_code, []),
            result=item.result_code,
            note=item.note,
            details=item.details,
        )
        for item in sorted(evidence, key=lambda item: order.index(item.criterion_code))
    ]
