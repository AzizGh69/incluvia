import uuid
from datetime import datetime
from typing import Annotated

from fastapi import Query
from pydantic import BaseModel, ConfigDict, Field

from app.enums import AlertFilter, AlertKind, AlertPriority, AlertStatus, CriterionCode, IssueCode, ReviewStatus
from app.requests.schemas import RequestBusiness
from app.schemas import EstablishmentName, Paging


class AlertFacts(BaseModel):
    """The numbers that explain the alert."""

    people: int = Field(description="Different people behind it. For `rating_drop`: people who rated the place recently.")
    days: int = Field(description="The period they were counted in, up to the last analysis.")
    contradicts: list[CriterionCode] = Field(
        default=[], description="Criteria recorded as met by the last visit, that these reviews deny."
    )
    recent_average: float | None = None
    previous_average: float | None = None
    previous_count: int | None = None
    chance: float | None = Field(
        default=None, description="`rating_drop` only: probability, from 0 to 1, of a drop this large by chance alone."
    )


class AlertReview(BaseModel):
    id: uuid.UUID
    author_name: str
    stars: int
    comment: str | None
    excerpt: str | None = Field(description="The sentence that names the problem, in the language of the review.")
    created_at: datetime
    status: ReviewStatus


class Alert(BaseModel):
    id: uuid.UUID
    establishment: EstablishmentName
    business: RequestBusiness = Field(description="Whom to contact.")
    kind: AlertKind
    issue: IssueCode | None = Field(description="Empty for `rating_drop`.")
    priority: AlertPriority
    status: AlertStatus
    facts: AlertFacts
    reviews: list[AlertReview] = Field(description="The feedback behind the alert, newest first.")
    note: str | None
    created_at: datetime
    latest_review_at: datetime
    closed_at: datetime | None
    request_id: uuid.UUID | None = Field(description="The new visit asked for because of this alert.")


class AlertChange(BaseModel):
    model_config = ConfigDict(json_schema_extra={"examples": [{"status": "investigating", "note": "Appel prévu demain."}]})

    status: AlertStatus
    note: str | None = Field(default=None, max_length=2000, description="Replaces the note. Left out: the note stays.")


class AnalysisResult(BaseModel):
    places: int
    new_alerts: int


class AlertPaging(Paging):
    show: AlertFilter = AlertFilter.ACTIVE


AlertQuery = Annotated[AlertPaging, Query()]
