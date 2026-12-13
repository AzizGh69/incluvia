"""Decides what deserves an admin's attention, from the visible reviews of one place. Pure functions, no database.

Three signals:
- an incident: one review that speaks of an injury, a refusal at the door, someone trapped, humiliation or danger;
- a recurring problem: the same problem reported by several people;
- a rating drop: recent stars clearly lower than before, by more than chance explains.

An alert is a question for a person. It never changes a score, hides a review or tells the business.
"""

import math
import uuid
from collections.abc import Iterable
from dataclasses import dataclass, field
from datetime import datetime, timedelta
from itertools import combinations
from statistics import fmean, pvariance
from typing import Any

from app.enums import AlertKind, AlertPriority, CriterionCode, IssueCode, ResultCode
from app.monitoring.lexicon import CRITERIA
from app.monitoring.reading import INCIDENTS, read_review

INCIDENT_DAYS = 90
ISSUE_DAYS = 90
ISSUE_PEOPLE = 2  # Two different people, so one person cannot raise it alone.
MANY_PEOPLE = 3
RECENT_DAYS = 45
BASELINE_DAYS = 365
RECENT_MIN, BASELINE_MIN = 3, 4
DROP_MIN, DROP_LARGE = 1.0, 2.0  # In stars.
P_MAX = 0.05
EXACT_LIMIT = 20_000  # Above this number of groupings, an approximation is as good and much faster.

ORDER = (AlertPriority.MEDIUM, AlertPriority.HIGH, AlertPriority.CRITICAL)


@dataclass(frozen=True)
class ReviewData:
    id: uuid.UUID
    author: uuid.UUID
    stars: int
    comment: str | None
    at: datetime


@dataclass
class Signal:
    kind: AlertKind
    issue: IssueCode | None
    priority: AlertPriority
    reviews: dict[uuid.UUID, str | None]  # With the sentence that names the problem.
    latest_at: datetime
    facts: dict[str, Any] = field(default_factory=dict)


def drop_probability(recent: list[int], before: list[int]) -> float:
    """How often chance alone would give recent stars at least this low (permutation test, one-sided).

    It makes no assumption about stars, and is exact for the small numbers that most places have.
    """
    everything = recent + before
    size, total = len(recent), sum(recent)
    if math.comb(len(everything), size) <= EXACT_LIMIT:
        groups = [sum(group) for group in combinations(everything, size)]
        return sum(group <= total for group in groups) / len(groups)
    spread = pvariance(everything) * (len(everything) - size) / (size * (len(everything) - 1))
    if spread == 0:
        return 1.0
    score = (total / size - fmean(everything)) / math.sqrt(spread)
    return 0.5 * math.erfc(-score / math.sqrt(2))


def _raised(priority: AlertPriority) -> AlertPriority:
    return ORDER[min(ORDER.index(priority) + 1, len(ORDER) - 1)]


def find_signals(
    reviews: Iterable[ReviewData],
    now: datetime,
    results: dict[str, str] | None = None,
    closed: dict[tuple[AlertKind, IssueCode | None], datetime] | None = None,
) -> list[Signal]:
    """`results`: what the last visit recorded for each criterion. `closed`: when an admin last closed each alert, whose
    reviews are then settled and do not raise it again."""
    results, closed = results or {}, closed or {}
    reviews = sorted((r for r in reviews if r.at <= now), key=lambda r: r.at)
    signals: list[Signal] = []

    named: dict[IssueCode, list[tuple[ReviewData, str]]] = {}
    for review in reviews:
        if review.at < now - timedelta(days=max(INCIDENT_DAYS, ISSUE_DAYS)):
            continue
        for finding in read_review(review.comment, review.stars):
            named.setdefault(finding.issue, []).append((review, finding.excerpt))

    for issue, found in named.items():
        incident = issue in INCIDENTS
        kind = AlertKind.INCIDENT if incident else AlertKind.RECURRING_ISSUE
        settled = closed.get((kind, issue))
        found = [(review, excerpt) for review, excerpt in found if settled is None or review.at > settled]
        people = len({review.author for review, _ in found})
        if people < (1 if incident else ISSUE_PEOPLE):
            continue
        contradicts = [code.value for code in CRITERIA.get(issue, ()) if results.get(code) == ResultCode.MET]
        if incident:
            # A good rating suggests that it ended well, or was understood wrongly: still read, but not first.
            priority = AlertPriority.CRITICAL if min(review.stars for review, _ in found) <= 3 else AlertPriority.HIGH
        else:
            priority = AlertPriority.HIGH if people >= MANY_PEOPLE else AlertPriority.MEDIUM
            if contradicts and priority == AlertPriority.MEDIUM:
                priority = _raised(priority)
        signals.append(
            Signal(
                kind, issue, priority, {review.id: excerpt for review, excerpt in found}, found[-1][0].at,
                {"people": people, "days": INCIDENT_DAYS if incident else ISSUE_DAYS, "contradicts": contradicts},
            )
        )

    drop = _rating_drop(reviews, now, closed.get((AlertKind.RATING_DROP, None)))
    if drop:
        signals.append(drop)
    return signals


def _rating_drop(reviews: list[ReviewData], now: datetime, settled: datetime | None) -> Signal | None:
    start = now - timedelta(days=RECENT_DAYS)
    if settled:
        start = max(start, settled)

    def last_of_each(chosen: Iterable[ReviewData]) -> list[ReviewData]:
        return list({review.author: review for review in chosen}.values())  # One voice for each person.

    recent = last_of_each(r for r in reviews if r.at >= start)
    before = last_of_each(r for r in reviews if now - timedelta(days=BASELINE_DAYS) <= r.at < start)
    if len(recent) < RECENT_MIN or len(before) < BASELINE_MIN:
        return None
    new, old = fmean(r.stars for r in recent), fmean(r.stars for r in before)
    drop = old - new
    if drop < DROP_MIN:
        return None
    probability = drop_probability([r.stars for r in recent], [r.stars for r in before])
    if probability > P_MAX:
        return None
    low = [r for r in recent if r.stars < old]
    return Signal(
        AlertKind.RATING_DROP, None, AlertPriority.HIGH if drop >= DROP_LARGE else AlertPriority.MEDIUM,
        {r.id: None for r in low}, max(r.at for r in low),
        {
            "people": len(recent), "days": RECENT_DAYS, "recent_average": round(new, 1), "previous_average": round(old, 1),
            "previous_count": len(before), "chance": round(probability, 4),
        },
    )
