"""Audit models. Everything here is for admins, except BusinessReport and ReportScore."""

import uuid
from datetime import date, datetime
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field

from app.enums import (
    AuditMessageAuthor,
    AuditStatus,
    CriterionCode,
    Language,
    NeedCode,
    RequestType,
    ResultCode,
)
from app.schemas import CriterionFinding, EstablishmentName, ScoreSet, ScoreValue

ScoreArea = Literal["overall"] | NeedCode


class Auditor(BaseModel):
    id: uuid.UUID
    display_name: str


class AuditSummary(BaseModel):
    id: uuid.UUID
    request_id: uuid.UUID
    status: AuditStatus
    auditor: Auditor
    planned_for: datetime | None
    started_at: datetime | None
    finished_at: datetime | None
    confirmed_at: datetime | None


class OwnVisit(BaseModel):
    """A visit as the association member who carries it out sees it, before opening it."""

    id: uuid.UUID
    status: AuditStatus
    planned_for: datetime | None
    finished_at: datetime | None
    request_type: RequestType
    business_message: str | None = Field(description="What the business declares. To check, never evidence.")
    address: str
    establishment: EstablishmentName


class AuditMessage(BaseModel):
    """Same shape as the assistant's ChatMessage, with the auditor and the audit chatbot as authors."""

    id: uuid.UUID
    author: AuditMessageAuthor
    text: str
    language: Language | None
    created_at: datetime


class Evidence(CriterionFinding):
    id: uuid.UUID
    source_message_id: uuid.UUID | None = Field(description="The message it was taken from, if any.")
    updated_at: datetime


class EvidenceChange(BaseModel):
    """Records or corrects one criterion by hand. Also works when the AI is unavailable."""

    model_config = ConfigDict(
        json_schema_extra={
            "examples": [
                {
                    "result": "met",
                    "note": "Les animaux et les chiens d'assistance sont acceptés.",
                    "details": {"service_dogs_accepted": True},
                }
            ]
        }
    )

    result: ResultCode
    note: str | None = Field(
        default=None, max_length=2000, description="Shown in the report: do not say who visited or when."
    )
    details: dict[str, bool | float | str] = {}


class SuggestedScore(BaseModel):
    area: ScoreArea
    suggested_value: ScoreValue | None = Field(description="Empty when the AI has made no suggestion.")
    confirmed_value: ScoreValue | None = Field(description="Empty until the auditor confirms.")
    reason: str | None
    criteria: list[CriterionCode] = Field(description="The recorded criteria behind the score.")


class AuditDetails(AuditSummary):
    establishment: EstablishmentName
    evidence: list[Evidence]
    missing_criteria: list[CriterionCode] = Field(description="Not recorded yet.")
    scores: list[SuggestedScore]


class StartAudit(BaseModel):
    model_config = ConfigDict(
        json_schema_extra={"examples": [{"request_id": "30000000-0000-4000-8000-000000000001"}]}
    )

    request_id: uuid.UUID


class NewAuditMessage(BaseModel):
    model_config = ConfigDict(
        json_schema_extra={"examples": [{"text": "Il y a une rampe à l'entrée, elle est large.", "language": "fr"}]}
    )

    text: str = Field(min_length=1, max_length=4000)
    language: Language | None = Field(default=None, description="Leave empty to let the AI detect it.")


class AuditReply(BaseModel):
    auditor_message: AuditMessage
    chatbot_message: AuditMessage
    recorded_evidence: list[Evidence] = Field(description="Added or changed by this message.")
    missing_criteria: list[CriterionCode]
    suggested_questions: list[str] = Field(description="To ask staff as an ordinary customer would.")


ReasonText = Annotated[str, Field(max_length=2000)] | None


class ScoreReasons(BaseModel):
    """Only the reasons to replace. An empty text or null removes a reason."""

    overall: ReasonText = None
    mobility: ReasonText = None
    sensory: ReasonText = None
    vision: ReasonText = None
    hearing: ReasonText = None


class ScoreConfirmation(BaseModel):
    """The five scores chosen by the auditor, changed or not. Confirming publishes the place."""

    model_config = ConfigDict(
        json_schema_extra={
            "examples": [
                {"scores": {"overall": 7, "mobility": 8, "sensory": 6.5, "vision": 5, "hearing": 7.5}}
            ]
        }
    )

    scores: ScoreSet
    reasons: ScoreReasons | None = Field(
        default=None,
        description="Optional. Replaces reasons shown in the report: do not say who visited or when. "
        "A reason that is left out keeps the AI's text.",
    )


class ReportScore(BaseModel):
    area: ScoreArea
    value: ScoreValue
    reason: str | None


class BusinessReport(BaseModel):
    """The published result of a request. It never says who visited, what was written, or when."""

    request_id: uuid.UUID
    request_type: RequestType
    establishment: EstablishmentName
    published_on: date = Field(description="Publication date, not the visit date.")
    scores: list[ReportScore]
    criteria: list[CriterionFinding]
