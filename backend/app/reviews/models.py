import uuid
from datetime import datetime

from sqlalchemy import CheckConstraint, DateTime, ForeignKey, SmallInteger, String, Text, UniqueConstraint, text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base, Timestamps, UuidKey


class Review(Timestamps, Base):
    """Saved only after the bad-word filter accepts it (D-10), and visible at once. An admin can hide it (D-34)."""

    __tablename__ = "reviews"
    __table_args__ = (CheckConstraint("stars BETWEEN 1 AND 5", name="stars_1_to_5"),)

    id: Mapped[UuidKey]
    establishment_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("establishments.id", ondelete="CASCADE"), index=True
    )
    account_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("accounts.id", ondelete="CASCADE"), index=True)
    stars: Mapped[int] = mapped_column(SmallInteger)
    comment: Mapped[str | None] = mapped_column(Text)
    # "Is it accessible?" for each need answered: {"mobility": "partly"}. Only their total is public: one person's answers
    # could say something about their own disability.
    access: Mapped[dict[str, str]] = mapped_column(JSONB, server_default=text("'{}'::jsonb"))
    # Name of the file in the image storage, not the image itself.
    image_key: Mapped[str | None] = mapped_column(String(300), unique=True)
    # Filled when an admin hides the review. Only admins see it then, and its stars no longer count.
    hidden_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class ReviewReport(Timestamps, Base):
    """A user says that a review should not be there. One report for each person and review."""

    __tablename__ = "review_reports"
    __table_args__ = (UniqueConstraint("review_id", "account_id"),)

    id: Mapped[UuidKey]
    review_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("reviews.id", ondelete="CASCADE"))
    account_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("accounts.id", ondelete="CASCADE"), index=True)
    reason: Mapped[str] = mapped_column(Text)
    # Filled when an admin hides or keeps the review.
    handled_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
