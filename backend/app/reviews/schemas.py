import uuid
from datetime import datetime
from typing import Annotated

from fastapi import Query
from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.enums import IssueCode, ReviewFilter, ReviewStatus, VisitorNeed
from app.schemas import EstablishmentName, Paging


def clean_text(text: str) -> str:
    """Without spaces around it, and without the null character, which PostgreSQL refuses."""
    return text.replace("\x00", "").strip()


class Review(BaseModel):
    id: uuid.UUID
    author_name: str
    stars: int = Field(ge=1, le=5)
    comment: str | None
    image_url: str | None = Field(description="Path to add to the address of the API. Always a JPEG.")
    created_at: datetime


class VisitorScore(BaseModel):
    need: VisitorNeed
    score: float | None = Field(ge=0, le=10, description="Empty until three people have answered.")
    people: int = Field(description="How many different people answered in the last year.")


class ReportedProblem(BaseModel):
    issue: IssueCode
    people: int


class VisitorFeedback(BaseModel):
    """What visitors say about the accessibility. Separate from the scores of the visit and from the stars."""

    scores: list[VisitorScore] = Field(description="One for each need. They are never averaged together.")
    problems: list[ReportedProblem] = Field(description="Found in the comments of several people. Newest first.")


class NewReviewReport(BaseModel):
    model_config = ConfigDict(json_schema_extra={"examples": [{"reason": "Ce commentaire donne le nom d'un employé."}]})

    reason: str = Field(min_length=1, max_length=500, description="Read by the admins only.")

    @field_validator("reason")
    @classmethod
    def not_empty(cls, reason: str) -> str:
        reason = clean_text(reason)
        if not reason:
            raise ValueError("A reason is required.")
        return reason


class ReviewReport(BaseModel):
    """Who sent it is not shown."""

    reason: str
    created_at: datetime
    handled: bool = Field(description="True once an admin has hidden or kept the review after this report.")


class AdminReview(Review):
    image_url: str | None = Field(
        description="Path to add to the address of the API. It needs the login token, and also works for a hidden review."
    )
    establishment: EstablishmentName
    status: ReviewStatus
    reports: list[ReviewReport] = Field(description="Oldest first.")


class ReviewDecision(BaseModel):
    model_config = ConfigDict(json_schema_extra={"examples": [{"status": "hidden"}]})

    status: ReviewStatus


class AdminReviewPaging(Paging):
    show: ReviewFilter = Field(
        default=ReviewFilter.REPORTED, description="`reported`: visible reviews with a report not handled yet."
    )


AdminReviewQuery = Annotated[AdminReviewPaging, Query()]
