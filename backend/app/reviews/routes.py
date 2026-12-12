import uuid
from typing import Annotated

from fastapi import APIRouter, File, Form, UploadFile

from app import examples
from app.errors import documented, error_doc, not_built
from app.reviews.schemas import Review
from app.schemas import Page, PagingQuery
from app.security import business_only, user_only

router = APIRouter(prefix="/establishments/{establishment_id}/reviews", tags=["Reviews"])
business_router = APIRouter(
    prefix="/business/establishments/{establishment_id}/reviews",
    tags=["Business: reviews"],
    dependencies=[business_only],
)

INVALID_REVIEW = error_doc(422) | {
    "description": "Invalid input, or code `bad_words`: ask the user to edit the comment",
    "content": {
        "application/json": {
            "example": {
                "code": "bad_words",
                "message": "The comment contains words that are not allowed.",
                "fields": [{"field": "comment", "message": "Contains words that are not allowed."}],
            }
        }
    },
}


@router.get("", responses=documented(examples.page(examples.REVIEW), 404))
def list_reviews(establishment_id: uuid.UUID, paging: PagingQuery) -> Page[Review]:
    """Newest first."""
    not_built("The list of reviews")


@router.post(
    "",
    status_code=201,
    dependencies=[user_only],
    responses=documented(examples.REVIEW, 401, 403, 404, 413, 429, status=201) | {422: INVALID_REVIEW},
)
def post_review(
    establishment_id: uuid.UUID,
    stars: Annotated[int, Form(ge=1, le=5)],
    comment: Annotated[str | None, Form(max_length=2000)] = None,
    image: Annotated[UploadFile | None, File(description="Location and device details are removed.")] = None,
) -> Review:
    """Sent as a form, because of the image. A review with bad words is not saved."""
    not_built("Posting a review")


@business_router.get("", responses=documented(examples.page(examples.REVIEW), 401, 403, 404))
def list_own_reviews(establishment_id: uuid.UUID, paging: PagingQuery) -> Page[Review]:
    """Newest first. Replying and reporting are not decided (Q-08, Q-09)."""
    not_built("The reviews of your establishment")
