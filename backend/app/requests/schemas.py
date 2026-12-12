import uuid
from datetime import date, datetime
from typing import Literal

from pydantic import AwareDatetime, BaseModel, ConfigDict, EmailStr, Field, model_validator

from app.audits.schemas import AuditSummary
from app.enums import BusinessRequestStatus, RequestStatus, RequestType
from app.establishments.schemas import AdminEstablishment, NewEstablishment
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
    """A request as its business sees it. It never says that a visit is planned or done."""

    id: uuid.UUID
    establishment: EstablishmentName
    type: RequestType
    status: BusinessRequestStatus
    message: str | None
    rejection_reason: str | None
    sent_on: date
    published_on: date | None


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
    auditor_id: uuid.UUID | None = Field(default=None, description="The admin who visits. Default: yourself.")
    planned_for: AwareDatetime | None = None
    rejection_reason: str | None = Field(
        default=None, min_length=1, max_length=2000, description="Required to reject. The business can read it."
    )

    @model_validator(mode="after")
    def reason_when_rejected(self) -> "StatusChange":
        if self.status == RequestStatus.REJECTED and not self.rejection_reason:
            raise ValueError("A rejected request needs a rejection_reason.")
        return self
