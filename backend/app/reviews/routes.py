import logging
import uuid
from datetime import UTC, datetime, timedelta
from typing import Annotated

from fastapi import APIRouter, Depends, File, Form, Response, UploadFile
from sqlalchemy import func, select, update
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from app import examples
from app.accounts.models import Account
from app.database import get_session
from app.enums import AccessAnswer, ReviewFilter, ReviewStatus, VisitorNeed
from app.errors import ApiError, documented, error_doc
from app.establishments.models import Establishment
from app.images.clean import MAX_BYTES, InvalidImage, clean_image
from app.ai.client import AiUnavailable
from app.images.scan import ImageScanner, get_image_scanner
from app.images.storage import ImageStore, StorageError, get_image_store, images_unavailable
from app.moderation import ensure_comment_allowed
from app.monitoring.service import watch_after_review
from app.rate_limit import AttemptLimiter
from app.reviews import schemas
from app.reviews.models import Review, ReviewReport
from app.schemas import EstablishmentName, Page, Paging, PagingQuery
from app.security import admin_only, business_only, current_account, user_only

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/establishments/{establishment_id}/reviews", tags=["Reviews"])
image_router = APIRouter(prefix="/review-images", tags=["Reviews"])
business_router = APIRouter(
    prefix="/business/establishments/{establishment_id}/reviews",
    tags=["Business: reviews"],
    dependencies=[business_only],
)
admin_router = APIRouter(prefix="/admin/reviews", tags=["Admin: reviews"], dependencies=[admin_only])

Db = Annotated[Session, Depends(get_session)]
Current = Annotated[Account, Depends(current_account)]
Images = Annotated[ImageStore | None, Depends(get_image_store)]

Scanner = Annotated[ImageScanner, Depends(get_image_scanner)]

# Saved reviews are counted in the database, so a restart does not reset the limit.
REVIEWS_PER_DAY = 10
# Refused attempts count too: reading an image costs time.
review_attempts = AttemptLimiter(max_attempts=30, window_seconds=60 * 60)
report_attempts = AttemptLimiter(max_attempts=20, window_seconds=60 * 60)

INVALID_REVIEW = error_doc(422) | {
    "description": "Invalid input, or code `bad_words` (ask the user to edit the comment) or `image_refused` (to choose another image)",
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
_unavailable = images_unavailable()
NO_IMAGES = error_doc(503) | {
    "description": "Images unavailable",
    "content": {
        "application/json": {"example": {"code": _unavailable.code, "message": _unavailable.message, "fields": []}}
    },
}
IMAGE = {200: {"description": "The image", "content": {"image/jpeg": {"schema": {"type": "string", "format": "binary"}}}}}


def _not_found() -> ApiError:
    return ApiError(404, "not_found", "No such item.")


def _check_limit(limiter: AttemptLimiter, account: Account) -> None:
    key = str(account.id)
    if limiter.is_blocked(key):
        raise ApiError(429, "too_many_requests", "Too many requests. Wait before trying again.")
    limiter.add(key)


def _check_published(session: Session, establishment_id: uuid.UUID) -> None:
    """The same answer for a place that does not exist and one that is not published yet."""
    place = session.get(Establishment, establishment_id)
    if place is None or not place.visible_on_map:
        raise _not_found()


def _fields(review: Review, author_name: str) -> dict:
    return {
        "id": review.id,
        "author_name": author_name,
        "stars": review.stars,
        "comment": review.comment,
        "image_url": f"/api/review-images/{review.image_key}" if review.image_key else None,
        "created_at": review.created_at,
    }


def _visible_page(session: Session, establishment_id: uuid.UUID, paging: Paging) -> Page[schemas.Review]:
    mine = (Review.establishment_id == establishment_id, Review.hidden_at.is_(None))
    rows = session.execute(
        select(Review, Account.display_name)
        .join(Account, Account.id == Review.account_id)
        .where(*mine)
        .order_by(Review.created_at.desc(), Review.id)
        .limit(paging.limit)
        .offset(paging.offset)
    )
    return Page(
        items=[schemas.Review(**_fields(review, name)) for review, name in rows],
        total=session.scalar(select(func.count()).select_from(Review).where(*mine)),
    )


@router.get("", responses=documented(examples.page(examples.REVIEW), 404, built=True))
def list_reviews(establishment_id: uuid.UUID, paging: PagingQuery, session: Db) -> Page[schemas.Review]:
    """Newest first. Reviews hidden by an admin are left out."""
    _check_published(session, establishment_id)
    return _visible_page(session, establishment_id, paging)


def _read_image(image: UploadFile) -> bytes:
    data = image.file.read(MAX_BYTES + 1)
    if len(data) > MAX_BYTES:
        raise ApiError(413, "file_too_large", f"The image is larger than {MAX_BYTES // 1024 // 1024} MB.")
    try:
        return clean_image(data)
    except InvalidImage as error:
        raise ApiError(
            422, "invalid_input", "Some fields are invalid.", [{"field": "image", "message": str(error)}]
        ) from None


def _check_picture(scan: ImageScanner, picture: bytes) -> None:
    try:
        verdict = scan(picture)
    except AiUnavailable:
        raise images_unavailable() from None
    if verdict != "accepted":
        logger.info("A picture was refused: %s", verdict)
        message = "This picture cannot be published."
        raise ApiError(422, "image_refused", message, [{"field": "image", "message": message}])


@router.post(
    "",
    status_code=201,
    dependencies=[user_only],
    responses=documented(examples.REVIEW, 401, 403, 404, 413, 429, status=201, built=True)
    | {422: INVALID_REVIEW, 503: NO_IMAGES},
)
def post_review(
    establishment_id: uuid.UUID,
    account: Current,
    session: Db,
    images: Images,
    scan: Scanner,
    stars: Annotated[int, Form(ge=1, le=5)],
    comment: Annotated[str | None, Form(max_length=2000)] = None,
    access_mobility: Annotated[AccessAnswer | None, Form()] = None,
    access_vision: Annotated[AccessAnswer | None, Form()] = None,
    access_hearing: Annotated[AccessAnswer | None, Form()] = None,
    image: Annotated[
        UploadFile | None, File(description="JPEG, PNG or WebP, 10 MB at most. Location and device details are removed.")
    ] = None,
) -> schemas.Review:
    """Sent as a form, because of the image. A review with bad words (`bad_words`) or a picture that does not belong
    in a public review (`image_refused`) is not saved. Otherwise it is visible at once. Every picture is looked at by
    an AI first: when it cannot answer, an image gets 503 `images_unavailable`, and a review without one still works.

    The `access_` answers are optional. They only count in `accessibility_feedback` of the place, and are not shown with the
    review.

    An account can post 10 reviews in 24 hours. More answer 429.
    """
    _check_limit(review_attempts, account)
    _check_published(session, establishment_id)
    comment = schemas.clean_text(comment or "") or None
    ensure_comment_allowed(comment)
    if image is not None and images is None:
        raise images_unavailable()
    picture = _read_image(image) if image is not None else None

    if picture:
        _check_picture(scan, picture)

    # The lock makes two reviews sent at the same moment count one after the other.
    session.execute(select(Account.id).where(Account.id == account.id).with_for_update())
    since = datetime.now(UTC) - timedelta(days=1)
    sent = session.scalar(
        select(func.count()).select_from(Review).where(Review.account_id == account.id, Review.created_at > since)
    )
    if sent >= REVIEWS_PER_DAY:
        raise ApiError(429, "too_many_requests", "Too many reviews in 24 hours. Wait before posting another one.")

    key = f"{uuid.uuid4().hex}.jpg" if picture else None
    answers = {
        VisitorNeed.MOBILITY: access_mobility, VisitorNeed.VISION: access_vision, VisitorNeed.HEARING: access_hearing
    }
    review = Review(
        establishment_id=establishment_id, account_id=account.id, stars=stars, comment=comment, image_key=key,
        access={need.value: answer.value for need, answer in answers.items() if answer},
    )
    if picture:
        try:
            images.save(key, picture)
        except StorageError:
            logger.exception("An image could not be saved")
            raise images_unavailable() from None
    try:
        session.add(review)
        session.commit()
    except Exception:
        if key:
            try:
                images.delete(key)
            except StorageError:
                logger.exception("An unused image could not be removed")
        raise
    answer = schemas.Review(**_fields(review, account.display_name))
    watch_after_review(session, establishment_id)
    return answer


@router.post(
    "/{review_id}/reports",
    status_code=204,
    dependencies=[user_only],
    responses={code: error_doc(code) for code in (401, 403, 404, 429)},
)
def report_review(
    establishment_id: uuid.UUID, review_id: uuid.UUID, body: schemas.NewReviewReport, account: Current, session: Db
) -> None:
    """Tells the admins that a review should not be there. It stays visible until one of them hides it.

    A second report by the same account changes nothing and gets the same answer.
    """
    _check_limit(report_attempts, account)
    _check_published(session, establishment_id)
    review = session.get(Review, review_id)
    if review is None or review.establishment_id != establishment_id or review.hidden_at:
        raise _not_found()
    session.execute(
        insert(ReviewReport)
        .values(review_id=review.id, account_id=account.id, reason=body.reason)
        .on_conflict_do_nothing(index_elements=["review_id", "account_id"])
    )
    session.commit()


def _image_answer(images: ImageStore | None, key: str | None) -> Response:
    if key is None:
        raise _not_found()
    if images is None:
        raise images_unavailable()
    try:
        data = images.read(key)
    except StorageError:
        logger.exception("An image could not be read")
        raise images_unavailable() from None
    if data is None:
        raise _not_found()
    # A short time, so that a hidden image soon disappears from browsers too.
    headers = {"Cache-Control": "private, max-age=300", "X-Content-Type-Options": "nosniff"}
    return Response(data, media_type="image/jpeg", headers=headers)


@image_router.get(
    "/{image_key}", response_class=Response, responses=IMAGE | {404: error_doc(404), 503: NO_IMAGES}
)
def get_review_image(image_key: str, session: Db, images: Images) -> Response:
    """The address is in `image_url`. Answers 404 when the review is hidden."""
    key = session.scalar(
        select(Review.image_key)
        .join(Establishment, Establishment.id == Review.establishment_id)
        .where(
            Review.image_key == schemas.clean_text(image_key),
            Review.hidden_at.is_(None),
            Establishment.visible_on_map.is_(True),
        )
    )
    return _image_answer(images, key)


@business_router.get("", responses=documented(examples.page(examples.REVIEW), 401, 403, 404, built=True))
def list_own_reviews(
    establishment_id: uuid.UUID, paging: PagingQuery, account: Current, session: Db
) -> Page[schemas.Review]:
    """The same reviews as the public list, newest first. Replying is not decided (Q-09)."""
    place = session.get(Establishment, establishment_id)
    if place is None or place.owner_id != account.id:
        raise _not_found()
    return _visible_page(session, establishment_id, paging)


# Admin


def _admin_query():
    return (
        select(Review, Account.display_name, Establishment)
        .join(Account, Account.id == Review.account_id)
        .join(Establishment, Establishment.id == Review.establishment_id)
    )


def _admin_reviews(session: Session, rows) -> list[schemas.AdminReview]:
    rows = list(rows)
    reports: dict[uuid.UUID, list[schemas.ReviewReport]] = {review.id: [] for review, *_ in rows}
    for report in session.scalars(
        select(ReviewReport).where(ReviewReport.review_id.in_(reports)).order_by(ReviewReport.created_at)
    ):
        reports[report.review_id].append(
            schemas.ReviewReport(reason=report.reason, created_at=report.created_at, handled=report.handled_at is not None)
        )
    return [
        schemas.AdminReview(
            **_fields(review, name)
            | {"image_url": f"/api/admin/reviews/{review.id}/image" if review.image_key else None},
            establishment=EstablishmentName.model_validate(place, from_attributes=True),
            status=ReviewStatus.HIDDEN if review.hidden_at else ReviewStatus.VISIBLE,
            reports=reports[review.id],
        )
        for review, name, place in rows
    ]


@admin_router.get("", responses=documented(examples.page(examples.ADMIN_REVIEW), 401, 403, built=True))
def list_admin_reviews(paging: schemas.AdminReviewQuery, session: Db) -> Page[schemas.AdminReview]:
    """Newest first. By default, only the visible reviews with a report that waits for a decision."""
    waiting = select(ReviewReport.id).where(ReviewReport.review_id == Review.id, ReviewReport.handled_at.is_(None))
    conditions = {
        ReviewFilter.REPORTED: (Review.hidden_at.is_(None), waiting.exists()),
        ReviewFilter.HIDDEN: (Review.hidden_at.is_not(None),),
        ReviewFilter.ALL: (),
    }[paging.show]
    rows = session.execute(
        _admin_query()
        .where(*conditions)
        .order_by(Review.created_at.desc(), Review.id)
        .limit(paging.limit)
        .offset(paging.offset)
    )
    return Page(
        items=_admin_reviews(session, rows),
        total=session.scalar(select(func.count()).select_from(Review).where(*conditions)),
    )


@admin_router.post(
    "/{review_id}/status", responses=documented(examples.ADMIN_REVIEW, 401, 403, 404, built=True)
)
def moderate_review(review_id: uuid.UUID, body: schemas.ReviewDecision, session: Db) -> schemas.AdminReview:
    """Hides a review, or keeps it (`visible`, which also shows a hidden review again).

    Both close the reports received so far. A hidden review no longer counts in the average.
    """
    row = session.execute(_admin_query().where(Review.id == review_id).with_for_update(of=Review)).first()
    if row is None:
        raise _not_found()
    review = row[0]
    if body.status == ReviewStatus.VISIBLE:
        review.hidden_at = None
    elif review.hidden_at is None:
        review.hidden_at = func.now()
    session.execute(
        update(ReviewReport)
        .where(ReviewReport.review_id == review.id, ReviewReport.handled_at.is_(None))
        .values(handled_at=func.now())
    )
    session.commit()
    session.refresh(review)
    return _admin_reviews(session, [row])[0]


@admin_router.get(
    "/{review_id}/image",
    response_class=Response,
    responses=IMAGE | {code: error_doc(code) for code in (401, 403, 404)} | {503: NO_IMAGES},
)
def get_admin_review_image(review_id: uuid.UUID, session: Db, images: Images) -> Response:
    """Also for a hidden review. The browser must send the login token, so an `<img>` address is not enough."""
    return _image_answer(images, session.scalar(select(Review.image_key).where(Review.id == review_id)))
