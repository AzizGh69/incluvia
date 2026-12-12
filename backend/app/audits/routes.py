import uuid
from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app import examples
from app.accounts.models import Account
from app.ai import audit as audit_ai
from app.ai.client import AiClient, get_ai
from app.audits import service
from app.audits.models import Audit, AuditMessage as AuditMessageRow, Score
from app.audits.schemas import (
    AuditDetails,
    AuditMessage,
    AuditReply,
    BusinessReport,
    Evidence,
    EvidenceChange,
    NewAuditMessage,
    OwnVisit,
    ReportScore,
    ScoreConfirmation,
    StartAudit,
    SuggestedScore,
)
from app.database import get_session
from app.enums import AuditMessageAuthor, AuditStatus, CriterionCode, RequestStatus
from app.errors import documented
from app.establishments.models import Establishment
from app.establishments.scores import AREAS, criterion_findings, criterion_needs, last_confirmed_audits
from app.requests.models import Request
from app.schemas import EstablishmentName
from app.security import admin_only, association_only, business_only, current_account

admin_router = APIRouter(prefix="/admin/audits", tags=["Admin: audit"], dependencies=[admin_only])
business_router = APIRouter(prefix="/business", tags=["Business: report"], dependencies=[business_only])

Db = Annotated[Session, Depends(get_session)]
Current = Annotated[Account, Depends(current_account)]


def _check_own_visit(audit_id: uuid.UUID, account: Current, session: Db) -> None:
    """The same answer for a visit given to someone else and one that does not exist."""
    audit = session.get(Audit, audit_id)
    if audit is None or audit.auditor_id != account.id:
        raise service.not_found()


association_router = APIRouter(prefix="/association/audits", tags=["Association: visits"], dependencies=[association_only])
own_visit_router = APIRouter(
    prefix="/association/audits/{audit_id}",
    tags=["Association: visits"],
    dependencies=[association_only, Depends(_check_own_visit)],
)
Ai = Annotated[AiClient, Depends(get_ai)]

# Only the end of a long conversation is sent to the AI. What was recorded is always sent.
CONVERSATION_LENGTH = 12


def _place_and_report_language(session: Session, request: Request) -> tuple[Establishment, str]:
    place, language = session.execute(
        select(Establishment, Account.language)
        .join(Account, Account.id == Establishment.owner_id)
        .where(Establishment.id == request.establishment_id)
    ).one()
    return place, audit_ai.report_language(language)


@admin_router.post("", responses=documented(examples.AUDIT_DETAILS, 401, 403, 404, 409, built=True))
def start_audit(body: StartAudit, admin: Current, session: Db) -> AuditDetails:
    """Starts the visit planned for a request. Calling it again returns the same audit.

    Any admin can carry out the visit: the one who starts it becomes its auditor. Answers 409 when no visit
    is planned, or when the request was rejected.
    """
    request = service.lock_request(session, body.request_id)
    if request is None:
        raise service.not_found()
    audit = session.scalar(select(Audit).where(Audit.request_id == request.id))
    if request.status == RequestStatus.REJECTED:
        raise service.conflict("The request was rejected, so its visit cannot start.")
    if audit is None:
        raise service.conflict("Plan the visit before starting it.")
    if audit.status == AuditStatus.PLANNED:
        audit.status = AuditStatus.IN_PROGRESS
        audit.started_at = func.clock_timestamp()
        audit.auditor_id = admin.id
    session.commit()
    return service.audit_details(session, audit.id)


@association_router.get("", responses=documented([examples.OWN_VISIT], 401, 403, built=True))
def list_own_visits(account: Current, session: Db) -> list[OwnVisit]:
    """The visits given to this member, latest first. Nothing about the owner of the place."""
    rows = session.execute(
        select(Audit, Request, Establishment)
        .join(Request, Request.id == Audit.request_id)
        .join(Establishment, Establishment.id == Request.establishment_id)
        .where(Audit.auditor_id == account.id, Request.status != RequestStatus.REJECTED)
        .order_by(Audit.created_at.desc(), Audit.id)
    )
    return [
        OwnVisit(
            id=audit.id,
            status=audit.status,
            planned_for=audit.planned_for,
            finished_at=audit.finished_at,
            request_type=request.type,
            business_message=request.message,
            address=place.address,
            establishment=EstablishmentName.model_validate(place, from_attributes=True),
        )
        for audit, request, place in rows
    ]


@own_visit_router.post("/start", responses=documented(examples.AUDIT_DETAILS, 401, 403, 404, 409, built=True))
def start_own_visit(audit_id: uuid.UUID, session: Db) -> AuditDetails:
    """Starts the visit, on site. Calling it again returns the same audit."""
    audit, _ = service.lock_audit(session, audit_id, *AuditStatus)
    if audit.status == AuditStatus.PLANNED:
        audit.status = AuditStatus.IN_PROGRESS
        audit.started_at = func.clock_timestamp()
    session.commit()
    return service.audit_details(session, audit_id)


@admin_router.get("/{audit_id}", responses=documented(examples.AUDIT_DETAILS, 401, 403, 404, built=True))
@own_visit_router.get(
    "", name="get_audit_as_association", responses=documented(examples.AUDIT_DETAILS, 401, 403, 404, built=True)
)
def get_audit(audit_id: uuid.UUID, session: Db) -> AuditDetails:
    """The audit with its recorded evidence, what is missing, and its scores."""
    return service.audit_details(session, audit_id)


def _messages(session: Session, audit_id: uuid.UUID) -> list[AuditMessageRow]:
    return list(
        session.scalars(
            select(AuditMessageRow)
            .where(AuditMessageRow.audit_id == audit_id)
            .order_by(AuditMessageRow.created_at, AuditMessageRow.id)
        )
    )


@admin_router.get(
    "/{audit_id}/messages",
    responses=documented([examples.AUDITOR_MESSAGE, examples.CHATBOT_MESSAGE], 401, 403, 404, built=True),
)
@own_visit_router.get(
    "/messages", name="list_audit_messages_as_association", responses=documented([examples.AUDITOR_MESSAGE, examples.CHATBOT_MESSAGE], 401, 403, 404, built=True)
)
def list_audit_messages(audit_id: uuid.UUID, session: Db) -> list[AuditMessage]:
    """The whole conversation, oldest first."""
    if session.get(Audit, audit_id) is None:
        raise service.not_found()
    return [service.message_out(row) for row in _messages(session, audit_id)]


@admin_router.post(
    "/{audit_id}/messages", responses=documented(examples.AUDIT_REPLY, 401, 403, 404, 409, 503, built=True)
)
@own_visit_router.post(
    "/messages", name="send_audit_message_as_association", responses=documented(examples.AUDIT_REPLY, 401, 403, 404, 409, 503, built=True)
)
def send_audit_message(audit_id: uuid.UUID, body: NewAuditMessage, session: Db, ai: Ai) -> AuditReply:
    """Sends a message to the audit chatbot, and returns its answer with what it recorded.

    Only while the visit is in progress. If the AI is unavailable (503), the message is kept and is read again
    with the next one. Send the same text again to get its answer, or record the criteria by hand.
    """
    audit, request = service.lock_audit(session, audit_id, AuditStatus.IN_PROGRESS)
    conversation = _messages(session, audit_id)
    last = conversation[-1] if conversation else None
    if last and last.author == AuditMessageAuthor.AUDITOR and last.text == body.text:
        question = conversation.pop()  # The same message again, after a 503.
    else:
        question = AuditMessageRow(
            audit_id=audit.id, author=AuditMessageAuthor.AUDITOR, text=body.text, language=body.language
        )
        session.add(question)
    # Earlier messages left without an answer by a 503 are read again with this one, so nothing is lost.
    unanswered = [body.text]
    while conversation and conversation[-1].author == AuditMessageAuthor.AUDITOR:
        unanswered.insert(0, conversation.pop().text)
    place, note_language = _place_and_report_language(session, request)
    recorded = service.recorded(service.evidence_rows(session, audit_id))
    # Nothing stays locked while the AI answers.
    session.commit()

    outcome = audit_ai.read_message(
        ai,
        category=place.category,
        recorded=recorded,
        conversation=[{"author": m.author, "text": m.text} for m in conversation[-CONVERSATION_LENGTH:]],
        message="\n".join(unanswered),
        language=body.language,
        note_language=note_language,
    )

    # The visit may have been ended, or the request rejected, in the meantime.
    audit, _ = service.lock_audit(session, audit_id, AuditStatus.IN_PROGRESS)
    question.language = outcome.language
    answer = AuditMessageRow(
        audit_id=audit.id, author=AuditMessageAuthor.CHATBOT, text=outcome.reply, language=outcome.language
    )
    session.add(answer)
    changed = [service.save_finding(session, audit, finding, question.id) for finding in outcome.findings]
    needs = criterion_needs(session)
    reply = AuditReply(
        auditor_message=service.message_out(question),
        chatbot_message=service.message_out(answer),
        recorded_evidence=[service.evidence_out(row, needs) for row in changed if row],
        missing_criteria=service.missing_criteria(service.evidence_rows(session, audit_id)),
        suggested_questions=outcome.questions,
    )
    session.commit()
    return reply


@admin_router.put(
    "/{audit_id}/evidence/{criterion}",
    responses=documented(examples.ANIMAL_EVIDENCE, 401, 403, 404, 409, built=True),
)
@own_visit_router.put(
    "/evidence/{criterion}", name="save_evidence_as_association", responses=documented(examples.ANIMAL_EVIDENCE, 401, 403, 404, 409, built=True)
)
def save_evidence(audit_id: uuid.UUID, criterion: CriterionCode, body: EvidenceChange, session: Db) -> Evidence:
    """Records or corrects a criterion by hand, without the AI.

    Possible from the start of the visit until the scores are confirmed. Changing a criterion after
    scores were suggested removes the reasons it makes wrong: ask for suggestions again, or write the reasons
    when confirming.
    """
    audit, _ = service.lock_audit(
        session, audit_id, AuditStatus.IN_PROGRESS, AuditStatus.AWAITING_CONFIRMATION
    )
    finding = audit_ai.Recorded(str(criterion), str(body.result), body.note, body.details)
    service.save_finding(session, audit, finding, None)
    session.commit()
    row = next(row for row in service.evidence_rows(session, audit_id) if row.criterion_code == criterion)
    return service.evidence_out(row, criterion_needs(session))


@admin_router.post(
    "/{audit_id}/suggested-scores",
    responses=documented(examples.SUGGESTED_SCORES, 401, 403, 404, 409, 503, built=True),
)
@own_visit_router.post(
    "/suggested-scores", name="suggest_scores_as_association", responses=documented(examples.SUGGESTED_SCORES, 401, 403, 404, 409, 503, built=True)
)
def suggest_scores(audit_id: uuid.UUID, session: Db, ai: Ai) -> list[SuggestedScore]:
    """Ends the visit and asks the AI for scores with reasons, from the recorded evidence only (D-31).

    Criteria not recorded are named in the reasons. A need without any usable evidence gets no value. If the AI
    is unavailable (503), the visit still ends and the auditor can confirm scores chosen by hand. Can be called
    again until the scores are confirmed.
    """
    audit, request = service.lock_audit(
        session, audit_id, AuditStatus.IN_PROGRESS, AuditStatus.AWAITING_CONFIRMATION
    )
    if audit.status == AuditStatus.IN_PROGRESS:
        audit.status = AuditStatus.AWAITING_CONFIRMATION
        audit.finished_at = func.clock_timestamp()
        request.status = RequestStatus.VISITED
    _, language = _place_and_report_language(session, request)
    recorded = service.recorded(service.evidence_rows(session, audit_id))
    session.commit()

    suggestions = audit_ai.suggest_scores(ai, recorded, language)

    audit, _ = service.lock_audit(session, audit_id, AuditStatus.AWAITING_CONFIRMATION)
    rows = service.evidence_rows(session, audit_id)
    if service.recorded(rows) != recorded:
        raise service.conflict("The evidence changed in the meantime. Ask for the scores again.")
    service.save_suggestions(session, audit, suggestions)
    session.commit()
    return service.scores_out(session, audit_id, rows)


@admin_router.post(
    "/{audit_id}/confirm", responses=documented(examples.CONFIRMED_AUDIT, 401, 403, 404, 409, built=True)
)
def confirm_scores(audit_id: uuid.UUID, body: ScoreConfirmation, session: Db) -> AuditDetails:
    """Publishes the confirmed scores: the place appears on the map and the business gets its report.

    Answers 409 before the end of the visit, or while one of the ten criteria is not recorded.
    """
    audit, request = service.lock_audit(session, audit_id, AuditStatus.AWAITING_CONFIRMATION)
    service.publish(session, audit, request, body)
    session.commit()
    return service.audit_details(session, audit_id)


@business_router.get(
    "/establishments/{establishment_id}/report", responses=documented(examples.REPORT, 401, 403, 404, built=True)
)
def get_report(establishment_id: uuid.UUID, account: Current, session: Db) -> BusinessReport:
    """The latest published report. Answers 404 before the first publication."""
    latest = last_confirmed_audits()
    found = session.execute(
        select(Establishment, Request, latest.c.audit_id)
        .join(latest, latest.c.establishment_id == Establishment.id)
        .join(Audit, Audit.id == latest.c.audit_id)
        .join(Request, Request.id == Audit.request_id)
        .where(Establishment.id == establishment_id, Establishment.owner_id == account.id)
    ).first()
    if found is None:
        raise service.not_found()
    place, request, audit_id = found
    scores = {row.need_code or "overall": row for row in session.scalars(select(Score).where(Score.audit_id == audit_id))}
    return BusinessReport(
        request_id=request.id,
        request_type=request.type,
        establishment=EstablishmentName.model_validate(place, from_attributes=True),
        published_on=request.published_at.date(),
        scores=[ReportScore(area=area, value=scores[area].confirmed_value, reason=scores[area].reason) for area in AREAS],
        criteria=criterion_findings(session, audit_id),
    )
