import uuid
from datetime import date

from sqlalchemy import CheckConstraint, ForeignKey, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base, Timestamps, UuidKey


class PromoCode(Timestamps, Base):
    """Only displayed to users. Nothing checks or counts its use (D-38)."""

    __tablename__ = "promo_codes"
    __table_args__ = (
        UniqueConstraint("establishment_id", "code"),
        CheckConstraint("valid_until >= valid_from", name="valid_dates"),
    )

    id: Mapped[UuidKey]
    establishment_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("establishments.id", ondelete="CASCADE"))
    code: Mapped[str] = mapped_column(String(40))
    description: Mapped[str] = mapped_column(Text)
    valid_from: Mapped[date | None]
    valid_until: Mapped[date | None]
