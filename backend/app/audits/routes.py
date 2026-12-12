import uuid

from fastapi import APIRouter

from app import examples
from app.audits.schemas import (
    AuditDetails,
    AuditMessage,
    AuditReply,
    BusinessReport,
    Evidence,
    EvidenceChange,
    NewAuditMessage,
    ScoreConfirmation,
    StartAudit,
    SuggestedScore,
)
from app.enums import CriterionCode
from app.errors import documented, not_built
from app.security import admin_only, business_only

admin_router = APIRouter(prefix="/admin/audits", tags=["Admin: audit"], dependencies=[admin_only])
business_router = APIRouter(prefix="/business", tags=["Business: report"], dependencies=[business_only])


@admin_router.post("", responses=documented(examples.AUDIT_DETAILS, 401, 403, 404, 409))
def start_audit(body: StartAudit) -> AuditDetails:
    """Starts the visit planned for a request. Calling it again returns the same audit."""
    not_built("Starting an audit")


@admin_router.get("/{audit_id}", responses=documented(examples.AUDIT_DETAILS, 401, 403, 404))
def get_audit(audit_id: uuid.UUID) -> AuditDetails:
    """The audit with its recorded evidence, what is missing, and its scores."""
    not_built("Audit details")


@admin_router.get(
    "/{audit_id}/messages",
    responses=documented([examples.AUDITOR_MESSAGE, examples.CHATBOT_MESSAGE], 401, 403, 404),
)
def list_audit_messages(audit_id: uuid.UUID) -> list[AuditMessage]:
    """The whole conversation, oldest first."""
    not_built("The audit conversation")


@admin_router.post(
    "/{audit_id}/messages", responses=documented(examples.AUDIT_REPLY, 401, 403, 404, 409, 503)
)
def send_audit_message(audit_id: uuid.UUID, body: NewAuditMessage) -> AuditReply:
    """Sends a message to the audit chatbot, and returns its answer with what it recorded."""
    not_built("The audit chatbot")


@admin_router.put(
    "/{audit_id}/evidence/{criterion}",
    responses=documented(examples.ANIMAL_EVIDENCE, 401, 403, 404, 409),
)
def save_evidence(audit_id: uuid.UUID, criterion: CriterionCode, body: EvidenceChange) -> Evidence:
    """Records or corrects a criterion by hand, without the AI."""
    not_built("Recording evidence")


@admin_router.post(
    "/{audit_id}/suggested-scores",
    responses=documented(examples.SUGGESTED_SCORES, 401, 403, 404, 409, 503),
)
def suggest_scores(audit_id: uuid.UUID) -> list[SuggestedScore]:
    """Ends the visit and asks the AI for scores with reasons.

    How the scores are calculated is not decided (Q-05). If the AI is unavailable (503), the visit
    still ends and the auditor can confirm scores chosen by hand.
    """
    not_built("Score suggestions")


@admin_router.post(
    "/{audit_id}/confirm", responses=documented(examples.CONFIRMED_AUDIT, 401, 403, 404, 409)
)
def confirm_scores(audit_id: uuid.UUID, body: ScoreConfirmation) -> AuditDetails:
    """Publishes the confirmed scores: the place appears on the map and the business gets its report."""
    not_built("Confirming scores")


@business_router.get(
    "/establishments/{establishment_id}/report", responses=documented(examples.REPORT, 401, 403, 404)
)
def get_report(establishment_id: uuid.UUID) -> BusinessReport:
    """The latest published report. Answers 404 before the first publication."""
    not_built("The report")
