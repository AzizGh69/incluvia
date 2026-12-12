import uuid
from datetime import date, datetime
from typing import Literal

from pydantic import AwareDatetime, BaseModel, ConfigDict, EmailStr, Field, model_validator

from app.audits.schemas import AuditSummary
from app.enums import BUSINESS_STATUS, BusinessRequestStatus, RequestStatus, RequestType
from app.establishments.models import Establishment
from app.establishments.schemas import AdminEstablishment, NewEstablishment
from app.requests.models import Request
from app.schemas import EstablishmentName


class OpeningRequest(BaseModel):
    model_config = ConfigDict(
        json_schema_extra={
            "examples": [
                {
                    "establishment": {
                        "name": "Café Exemple",
                        "category": "cafe",
                        "description": "Café avec terrasse.",
                        "address": "1 rue de l'Exemple",
                        "city": "Tunis",
                        "phone": None,
                        "position": {"longitude": 10.1815, "latitude": 36.8065},
                    },
                    "message": "Nous avons installé une rampe cette année.",
                }
            ]
        }
    )

    establishment: NewEstablishment
    message: str | None = Field(default=None, max_length=2000)


class UpdateRequest(BaseModel):
    model_config = ConfigDict(
        json_schema_extra={"examples": [{"services_added": "Menu en braille disponible depuis cette semaine."}]}
    )

    services_added: str = Field(min_length=1, max_length=2000)


class BusinessRequest(BaseModel):
    """A request as its business sees it. Nothing changes when a visit is planned or done."""

    id: uuid.UUID
    establishment: EstablishmentName
    type: RequestType
    status: BusinessRequestStatus
    message: str | None
    rejection_reason: str | None
    sent_on: date
    published_on: date | None

    @classmethod
    def build(cls, request: Request, establishment: Establishment) -> "BusinessRequest":
        """The only way to show a request to its business. Never add a value that changes with a visit."""
        return cls(
            id=request.id,
            establishment=EstablishmentName.model_validate(establishment, from_attributes=True),
            type=request.type,
            status=BUSINESS_STATUS[request.status],
            message=request.message,
            rejection_reason=request.rejection_reason,
            sent_on=request.created_at.date(),
            published_on=request.published_at.date() if request.published_at else None,
        )


class RequestBusiness(BaseModel):
    id: uuid.UUID
    display_name: str
    email: EmailStr


class AdminRequest(BaseModel):
    id: uuid.UUID
    establishment: EstablishmentName
    business: RequestBusiness
    type: RequestType
    status: RequestStatus
    created_at: datetime
    updated_at: datetime


class AdminRequestDetails(AdminRequest):
    establishment: AdminEstablishment
    message: str | None
    rejection_reason: str | None
    published_at: datetime | None
    audit: AuditSummary | None = Field(description="Empty until a visit is planned.")


class StatusChange(BaseModel):
    """Plan a visit, or reject the request. `visited` and `published` are set by the audit routes."""

    model_config = ConfigDict(
        json_schema_extra={
            "examples": [
                {"status": "visit_planned", "planned_for": "2026-12-20T10:00:00Z"},
                {"status": "rejected", "rejection_reason": "L'adresse indiquée n'existe pas."},
            ]
        }
    )

    status: Literal[RequestStatus.VISIT_PLANNED, RequestStatus.REJECTED]
    auditor_id: uuid.UUID | None = Field(default=None, description="The admin or association member who visits. Default: yourself.")
    planned_for: AwareDatetime | None = None
    rejection_reason: str | None = Field(
        default=None, min_length=1, max_length=2000, description="Required to reject. The business can read it."
    )

    @model_validator(mode="after")
    def reason_when_rejected(self) -> "StatusChange":
        if self.status == RequestStatus.REJECTED and not self.rejection_reason:
            raise ValueError("A rejected request needs a rejection_reason.")
        return self
