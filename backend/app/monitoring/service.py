"""Keeps the alerts of a place up to date with its reviews."""

import logging
import uuid
from datetime import UTC, datetime

from sqlalchemy import func, select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from app.audits.models import Audit, Evidence
from app.enums import AlertKind, AlertStatus, IssueCode, RequestStatus
from app.establishments.models import Establishment
from app.monitoring.detection import ReviewData, find_signals
from app.monitoring.models import Alert, AlertReview
from app.requests.models import Request
from app.reviews.models import Review

logger = logging.getLogger(__name__)


def _last_results(session: Session, establishment_id: uuid.UUID) -> dict[str, str]:
    """What the visit behind the published scores recorded."""
    audit_id = session.scalar(
        select(Audit.id)
        .join(Request, Request.id == Audit.request_id)
        .where(Request.establishment_id == establishment_id, Request.status == RequestStatus.PUBLISHED)
        .order_by(Request.published_at.desc())
        .limit(1)
    )
    rows = session.execute(select(Evidence.criterion_code, Evidence.result_code).where(Evidence.audit_id == audit_id))
    return {criterion: result for criterion, result in rows}


def watch_place(session: Session, establishment_id: uuid.UUID, now: datetime | None = None) -> int:
    """Reads the visible reviews of one place again. Returns the number of new alerts. Commits."""
    # One analysis of a place at a time, so that two reviews sent together do not make the same alert twice.
    session.execute(select(Establishment.id).where(Establishment.id == establishment_id).with_for_update())
    rows = session.execute(
        select(Review.id, Review.account_id, Review.stars, Review.comment, Review.created_at).where(
            Review.establishment_id == establishment_id, Review.hidden_at.is_(None)
        )
    )
    reviews = [ReviewData(*row) for row in rows]
    closed: dict[tuple[AlertKind, IssueCode | None], datetime] = {
        (kind, issue): at
        for kind, issue, at in session.execute(
            select(Alert.kind, Alert.issue, func.max(Alert.closed_at))
            .where(Alert.establishment_id == establishment_id, Alert.closed_at.is_not(None))
            .group_by(Alert.kind, Alert.issue)
        )
    }
    open_alerts = {
        (alert.kind, alert.issue): alert
        for alert in session.scalars(
            select(Alert).where(Alert.establishment_id == establishment_id, Alert.closed_at.is_(None))
        )
    }
    created = 0
    for signal in find_signals(reviews, now or datetime.now(UTC), _last_results(session, establishment_id), closed):
        alert = open_alerts.get((signal.kind, signal.issue))
        if alert is None:
            alert = Alert(establishment_id=establishment_id, kind=signal.kind, issue=signal.issue, status=AlertStatus.NEW)
            session.add(alert)
            created += 1
        alert.priority = signal.priority
        alert.facts = signal.facts
        alert.latest_review_at = signal.latest_at
        session.flush()
        session.execute(
            insert(AlertReview)
            .values([{"alert_id": alert.id, "review_id": id, "excerpt": text} for id, text in signal.reviews.items()])
            .on_conflict_do_nothing()
        )
    session.commit()
    return created


def watch_after_review(session: Session, establishment_id: uuid.UUID) -> None:
    """After a review was saved. A failure here must never lose the review, nor be shown to its author."""
    try:
        watch_place(session, establishment_id)
    except Exception:
        session.rollback()
        logger.exception("The reviews of a place could not be analysed")


def watch_every_place(session: Session) -> tuple[int, int]:
    """Returns the number of places read and of new alerts."""
    places = list(session.scalars(select(Review.establishment_id).distinct()))
    return len(places), sum(watch_place(session, place) for place in places)
