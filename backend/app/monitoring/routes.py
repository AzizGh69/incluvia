"""Quality and incident monitoring, for admins. What is detected, and how: app/monitoring/detection.py."""

import uuid
from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy import case, func, select
from sqlalchemy.orm import Session

from app import examples
from app.accounts.models import Account
from app.database import get_session
from app.enums import (
    CLOSED_ALERTS, OPEN_STATUSES, AlertFilter, AlertPriority, AlertStatus, RequestType, ReviewStatus,
)
from app.errors import ApiError, documented
from app.establishments.models import Establishment
from app.monitoring import schemas
from app.monitoring.models import Alert, AlertReview
from app.monitoring.service import watch_every_place
from app.requests.models import Request
from app.requests.schemas import RequestBusiness
from app.reviews.models import Review
from app.schemas import EstablishmentName, Page
from app.security import admin_only

router = APIRouter(prefix="/admin/alerts", tags=["Admin: monitoring"], dependencies=[admin_only])

Db = Annotated[Session, Depends(get_session)]
URGENCY = case({priority.value: rank for rank, priority in enumerate(AlertPriority)}, value=Alert.priority)


def _query():
    return (
        select(Alert, Establishment, Account)
        .join(Establishment, Establishment.id == Alert.establishment_id)
        .join(Account, Account.id == Establishment.owner_id)
    )


def _build(session: Session, rows) -> list[schemas.Alert]:
    rows = list(rows)
    reviews: dict[uuid.UUID, list[schemas.AlertReview]] = {alert.id: [] for alert, *_ in rows}
    for link, review, author in session.execute(
        select(AlertReview, Review, Account.display_name)
        .join(Review, Review.id == AlertReview.review_id)
        .join(Account, Account.id == Review.account_id)
        .where(AlertReview.alert_id.in_(reviews))
        .order_by(Review.created_at.desc(), Review.id)
    ):
        reviews[link.alert_id].append(
            schemas.AlertReview(
                id=review.id, author_name=author, stars=review.stars, comment=review.comment, excerpt=link.excerpt,
                created_at=review.created_at, status=ReviewStatus.HIDDEN if review.hidden_at else ReviewStatus.VISIBLE,
            )
        )
    return [
        schemas.Alert(
            id=alert.id,
            establishment=EstablishmentName.model_validate(place, from_attributes=True),
            business=RequestBusiness(id=owner.id, display_name=owner.display_name, email=owner.email),
            kind=alert.kind, issue=alert.issue, priority=alert.priority, status=alert.status,
            facts=schemas.AlertFacts(**alert.facts), reviews=reviews[alert.id], note=alert.note,
            created_at=alert.created_at, latest_review_at=alert.latest_review_at, closed_at=alert.closed_at,
            request_id=alert.request_id,
        )
        for alert, place, owner in rows
    ]


def _locked(session: Session, alert_id: uuid.UUID):
    row = session.execute(_query().where(Alert.id == alert_id).with_for_update(of=Alert)).first()
    if row is None:
        raise ApiError(404, "not_found", "No such item.")
    return row


@router.get("", responses=documented(examples.page(examples.ALERT), 401, 403, built=True))
def list_alerts(paging: schemas.AlertQuery, session: Db) -> Page[schemas.Alert]:
    """The most urgent first, then the ones with the newest review. By default, only those not closed yet."""
    conditions = {
        AlertFilter.ACTIVE: (Alert.closed_at.is_(None),),
        AlertFilter.CLOSED: (Alert.closed_at.is_not(None),),
        AlertFilter.ALL: (),
    }[paging.show]
    rows = session.execute(
        _query()
        .where(*conditions)
        .order_by(URGENCY, Alert.latest_review_at.desc(), Alert.id)
        .limit(paging.limit)
        .offset(paging.offset)
    )
    return Page(
        items=_build(session, rows), total=session.scalar(select(func.count()).select_from(Alert).where(*conditions))
    )


@router.post("/analyse", responses=documented({"places": 45, "new_alerts": 2}, 401, 403, built=True))
def analyse_reviews(session: Db) -> schemas.AnalysisResult:
    """Reads the reviews of every place again. Each new review is already analysed when it is posted."""
    places, new = watch_every_place(session)
    return schemas.AnalysisResult(places=places, new_alerts=new)


@router.post("/{alert_id}/status", responses=documented(examples.ALERT, 401, 403, 404, 409, built=True))
def change_alert(alert_id: uuid.UUID, body: schemas.AlertChange, session: Db) -> schemas.Alert:
    """Follows the work on an alert. `resolved` and `dismissed` close it: only newer reviews can raise it again.

    A closed alert cannot change (409). Nothing here changes a score or a review, or tells the business.
    """
    row = _locked(session, alert_id)
    alert = row[0]
    if alert.closed_at:
        raise ApiError(409, "conflict", "This alert is closed.")
    if body.status == AlertStatus.VISIT_REQUESTED and alert.request_id is None:
        raise ApiError(409, "conflict", "Ask for the visit first.")
    alert.status = body.status
    if body.note is not None:
        alert.note = body.note.replace("\x00", "").strip() or None
    if body.status in CLOSED_ALERTS:
        alert.closed_at = func.now()
    session.commit()
    session.refresh(alert)
    return _build(session, [row])[0]


@router.post("/{alert_id}/visit", responses=documented(examples.ALERT, 401, 403, 404, 409, built=True))
def request_visit(alert_id: uuid.UUID, session: Db) -> schemas.Alert:
    """Asks for a new visit of the place. It is then planned like any other, from the requests.

    The business does not see this request: it would give the undercover visit away. When a request of the place is
    already open, the alert is linked to it instead.
    """
    row = _locked(session, alert_id)
    alert = row[0]
    if alert.closed_at or alert.request_id:
        raise ApiError(409, "conflict", "This alert is closed, or its visit is already requested.")
    session.execute(select(Establishment.id).where(Establishment.id == alert.establishment_id).with_for_update())
    request = session.scalar(
        select(Request)
        .where(Request.establishment_id == alert.establishment_id, Request.status.in_(OPEN_STATUSES))
        .order_by(Request.created_at.desc())
    )
    if request is None:
        request = Request(establishment_id=alert.establishment_id, type=RequestType.UPDATE, from_monitoring=True)
        session.add(request)
        session.flush()
    alert.request_id = request.id
    alert.status = AlertStatus.VISIT_REQUESTED
    session.commit()
    session.refresh(alert)
    return _build(session, [row])[0]
