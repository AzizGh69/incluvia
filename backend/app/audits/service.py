"""The steps of a visit and their rules. Nothing here may change what a business or the public sees,
except `publish` (D-30)."""

import uuid
from typing import Any

from sqlalchemy import delete, func, select, update
from sqlalchemy.orm import Session

from app.accounts.models import Account
from app.ai.audit import Recorded, Suggestion
from app.audits import schemas
from app.audits.models import Audit, AuditMessage, Evidence, Score
from app.enums import AuditStatus, CriterionCode, RequestStatus, ResultCode
from app.errors import ApiError
from app.establishments.models import Establishment
from app.establishments.scores import AREAS, criterion_needs
from app.requests.models import Request
from app.schemas import EstablishmentName


def not_found() -> ApiError:
    return ApiError(404, "not_found", "No such item.")


def conflict(message: str) -> ApiError:
    return ApiError(409, "conflict", message)


def lock_request(session: Session, request_id: uuid.UUID) -> Request | None:
    """Every change of a visit, and every rejection, locks the request first: they happen one after the other."""
    return session.scalar(
        select(Request)
        .where(Request.id == request_id)
        .with_for_update()
        .execution_options(populate_existing=True)
    )


def lock_audit(session: Session, audit_id: uuid.UUID, *allowed: AuditStatus) -> tuple[Audit, Request]:
    """The audit, if its request was not rejected and its status is one of `allowed`. Otherwise 404 or 409."""
    request_id = session.scalar(select(Audit.request_id).where(Audit.id == audit_id))
    request = lock_request(session, request_id) if request_id else None
    if request is None:
        raise not_found()
    audit = session.scalar(
        select(Audit).where(Audit.id == audit_id).execution_options(populate_existing=True)
    )
    if request.status == RequestStatus.REJECTED:
        raise conflict("The request was rejected, so its visit cannot continue.")
    if audit.status not in allowed:
        raise conflict(f"This is not possible while the audit is {audit.status}.")
    return audit, request


def evidence_rows(session: Session, audit_id: uuid.UUID) -> list[Evidence]:
    rows = session.scalars(
        select(Evidence).where(Evidence.audit_id == audit_id).execution_options(populate_existing=True)
    )
    order = list(CriterionCode)
    return sorted(rows, key=lambda row: order.index(row.criterion_code))


def recorded(rows: list[Evidence]) -> list[Recorded]:
    return [Recorded(row.criterion_code, row.result_code, row.note, dict(row.details)) for row in rows]


def missing_criteria(rows: list[Evidence]) -> list[CriterionCode]:
    known = {row.criterion_code for row in rows}
    return [code for code in CriterionCode if code not in known]


def save_finding(
    session: Session, audit: Audit, finding: Recorded, source_message_id: uuid.UUID | None
) -> Evidence | None:
    """Adds or changes one criterion. Returns nothing when the same thing was already recorded.

    When scores were already suggested, their values stay, but the reasons of the areas this criterion counts
    towards are removed: shown in the report, they would describe the old evidence.
    """
    row = session.scalar(
        select(Evidence).where(Evidence.audit_id == audit.id, Evidence.criterion_code == finding.criterion)
    )
    if row and (row.result_code, row.note, row.details) == (finding.result, finding.note, finding.details):
        if source_message_id is None:
            row.source_message_id = None  # A person confirmed what the AI had understood.
            session.flush()
        return None
    if row is None:
        row = Evidence(audit_id=audit.id, criterion_code=finding.criterion)
        session.add(row)
    row.result_code = finding.result
    row.note = finding.note
    row.details = finding.details
    row.source_message_id = source_message_id
    areas = criterion_needs(session).get(finding.criterion, [])
    session.execute(
        update(Score)
        .where(Score.audit_id == audit.id, Score.need_code.is_(None) | Score.need_code.in_(areas))
        .values(reason=None)
    )
    session.flush()
    return row


def save_suggestions(session: Session, audit: Audit, suggestions: list[Suggestion]) -> None:
    session.execute(delete(Score).where(Score.audit_id == audit.id))
    for item in suggestions:
        session.add(
            Score(
                audit_id=audit.id,
                need_code=None if item.area == "overall" else item.area,
                suggested_value=item.value,
                reason=item.reason,
            )
        )
    session.flush()


def publish(session: Session, audit: Audit, request: Request, body: schemas.ScoreConfirmation) -> None:
    """The only place where something becomes visible to the business and the public. The caller commits."""
    missing = missing_criteria(evidence_rows(session, audit.id))
    if missing:
        raise conflict(f"Record every criterion before confirming (D-14, D-15). Missing: {', '.join(missing)}.")
    rows = {row.need_code or "overall": row for row in session.scalars(select(Score).where(Score.audit_id == audit.id))}
    for area in AREAS:
        row = rows.get(area)
        if row is None:
            row = Score(audit_id=audit.id, need_code=None if area == "overall" else area)
            session.add(row)
        row.confirmed_value = getattr(body.scores, area)
        if body.reasons and area in body.reasons.model_fields_set:
            row.reason = getattr(body.reasons, area) or None
    now = func.clock_timestamp()
    audit.status = AuditStatus.CONFIRMED
    audit.confirmed_at = now
    request.status = RequestStatus.PUBLISHED
    request.published_at = now
    session.get(Establishment, request.establishment_id).visible_on_map = True


# Answers for admins


def evidence_out(row: Evidence, needs: dict[str, list[str]]) -> schemas.Evidence:
    return schemas.Evidence(
        id=row.id,
        criterion=row.criterion_code,
        needs=needs.get(row.criterion_code, []),
        result=row.result_code,
        note=row.note,
        details=row.details,
        source_message_id=row.source_message_id,
        updated_at=row.updated_at,
    )


def message_out(row: AuditMessage) -> schemas.AuditMessage:
    return schemas.AuditMessage.model_validate(row, from_attributes=True)


def scores_out(session: Session, audit_id: uuid.UUID, rows: list[Evidence]) -> list[schemas.SuggestedScore]:
    needs = criterion_needs(session)
    usable = [row.criterion_code for row in rows if row.result_code != ResultCode.NOT_APPLICABLE]
    scores = session.scalars(
        select(Score).where(Score.audit_id == audit_id).execution_options(populate_existing=True)
    )
    by_area: dict[str, Any] = {score.need_code or "overall": score for score in scores}
    return [
        schemas.SuggestedScore(
            area=area,
            suggested_value=by_area[area].suggested_value,
            confirmed_value=by_area[area].confirmed_value,
            reason=by_area[area].reason,
            criteria=[code for code in usable if area == "overall" or area in needs.get(code, [])],
        )
        for area in AREAS
        if area in by_area
    ]


def audit_details(session: Session, audit_id: uuid.UUID) -> schemas.AuditDetails:
    found = session.execute(
        select(Audit, Account.display_name, Establishment)
        .join(Account, Account.id == Audit.auditor_id)
        .join(Request, Request.id == Audit.request_id)
        .join(Establishment, Establishment.id == Request.establishment_id)
        .where(Audit.id == audit_id)
        .execution_options(populate_existing=True)
    ).first()
    if found is None:
        raise not_found()
    audit, auditor_name, place = found
    needs = criterion_needs(session)
    rows = evidence_rows(session, audit.id)
    return schemas.AuditDetails(
        id=audit.id,
        request_id=audit.request_id,
        status=audit.status,
        auditor=schemas.Auditor(id=audit.auditor_id, display_name=auditor_name),
        planned_for=audit.planned_for,
        started_at=audit.started_at,
        finished_at=audit.finished_at,
        confirmed_at=audit.confirmed_at,
        establishment=EstablishmentName.model_validate(place, from_attributes=True),
        evidence=[evidence_out(row, needs) for row in rows],
        missing_criteria=missing_criteria(rows),
        scores=scores_out(session, audit.id, rows),
    )
