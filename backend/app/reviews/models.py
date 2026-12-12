import uuid

from sqlalchemy import CheckConstraint, ForeignKey, SmallInteger, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base, Timestamps, UuidKey


class Review(Timestamps, Base):
    """Saved only after the bad-word filter accepts it (D-10). Moderation is open (Q-08)."""

    __tablename__ = "reviews"
    __table_args__ = (CheckConstraint("stars BETWEEN 1 AND 5", name="stars_1_to_5"),)

    id: Mapped[UuidKey]
    establishment_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("establishments.id", ondelete="CASCADE"), index=True
    )
    account_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("accounts.id", ondelete="CASCADE"), index=True)
    stars: Mapped[int] = mapped_column(SmallInteger)
    comment: Mapped[str | None] = mapped_column(Text)
    # Name of the file in the image storage, not the image itself.
    image_key: Mapped[str | None] = mapped_column(String(300))
