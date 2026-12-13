"""The accessibility score that visitors give a place, and the problems that several of them report.

Kept apart from the scores of the visit (D-31), from the stars, and from any outside rating. Nothing here changes them.

- A score for each need, never an average of the needs: yes = 10, partly = 5, no = 0, from the optional questions of a
  review. One voice for each person (their latest answer), for a year, and no score under three people.
- The problems come from the comments (app/monitoring), once two people name the same one. An alert that an admin closes
  takes its problem away. Incidents and complaints about the staff are for admins only: they accuse someone.
"""

import uuid
from datetime import UTC, datetime, timedelta
from statistics import fmean

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.enums import AccessAnswer, AlertKind, IssueCode, VisitorNeed
from app.monitoring.models import Alert
from app.reviews.models import Review
from app.reviews.schemas import ReportedProblem, VisitorFeedback, VisitorScore

MIN_PEOPLE = 3
DAYS = 365
POINTS = {AccessAnswer.YES: 10, AccessAnswer.PARTLY: 5, AccessAnswer.NO: 0}


def accessibility_feedback(session: Session, establishment_id: uuid.UUID) -> VisitorFeedback:
    rows = session.execute(
        select(Review.account_id, Review.access)
        .where(
            Review.establishment_id == establishment_id,
            Review.hidden_at.is_(None),
            Review.created_at >= datetime.now(UTC) - timedelta(days=DAYS),
        )
        .order_by(Review.created_at, Review.id)
    ).all()
    scores = []
    for need in VisitorNeed:
        voices = {author: POINTS[access[need]] for author, access in rows if need in access}
        enough = len(voices) >= MIN_PEOPLE
        scores.append(
            VisitorScore(need=need, score=round(fmean(voices.values()), 1) if enough else None, people=len(voices))
        )
    alerts = session.scalars(
        select(Alert)
        .where(
            Alert.establishment_id == establishment_id,
            Alert.kind == AlertKind.RECURRING_ISSUE,
            Alert.issue != IssueCode.STAFF,
            Alert.closed_at.is_(None),
        )
        .order_by(Alert.latest_review_at.desc())
    )
    return VisitorFeedback(
        scores=scores, problems=[ReportedProblem(issue=a.issue, people=a.facts.get("people", 2)) for a in alerts]
    )
