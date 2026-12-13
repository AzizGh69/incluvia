import uuid
from datetime import datetime
from typing import Any

from sqlalchemy import DateTime, ForeignKey, Index, Text, text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base, Timestamps, UuidKey, text_enum
from app.enums import AlertKind, AlertPriority, AlertStatus, IssueCode


class Alert(Timestamps, Base):
    """Something in the reviews of a place that an admin should look at. For admins only: a business never sees it."""

    __tablename__ = "alerts"
    __table_args__ = (
        # One open alert for each problem of a place: new reviews join it.
        Index(
            "uq_alerts_open", "establishment_id", "kind", "issue", unique=True, postgresql_nulls_not_distinct=True,
            postgresql_where=text("closed_at IS NULL"),
        ),
    )

    id: Mapped[UuidKey]
    establishment_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("establishments.id", ondelete="CASCADE"))
    kind: Mapped[AlertKind] = mapped_column(text_enum(AlertKind, "kind"))
    # Empty for a rating drop.
    issue: Mapped[IssueCode | None] = mapped_column(text_enum(IssueCode, "issue"))
    priority: Mapped[AlertPriority] = mapped_column(text_enum(AlertPriority, "priority"))
    status: Mapped[AlertStatus] = mapped_column(text_enum(AlertStatus, "status"), server_default="new", index=True)
    # The numbers behind the alert: how many people, the averages, the results of the visit that it contradicts.
    facts: Mapped[dict[str, Any]] = mapped_column(JSONB, server_default=text("'{}'::jsonb"))
    latest_review_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    # Written by an admin.
    note: Mapped[str | None] = mapped_column(Text)
    closed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    # The new visit asked for because of this alert.
    request_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("requests.id", ondelete="SET NULL"))


class AlertReview(Base):
    """A review behind an alert, and its sentence that names the problem."""

    __tablename__ = "alert_reviews"

    alert_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("alerts.id", ondelete="CASCADE"), primary_key=True)
    review_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("reviews.id", ondelete="CASCADE"), primary_key=True, index=True)
    excerpt: Mapped[str | None] = mapped_column(Text)
