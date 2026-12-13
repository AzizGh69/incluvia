import uuid
from datetime import datetime

from sqlalchemy import CheckConstraint, DateTime, ForeignKey, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base, Timestamps, UuidKey, text_enum
from app.enums import RequestStatus, RequestType


class Request(Timestamps, Base):
    __tablename__ = "requests"
    __table_args__ = (
        CheckConstraint(
            "status <> 'rejected' OR rejection_reason IS NOT NULL", name="rejection_has_reason"
        ),
    )

    id: Mapped[UuidKey]
    establishment_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("establishments.id", ondelete="CASCADE"), index=True
    )
    type: Mapped[RequestType] = mapped_column(text_enum(RequestType, "type"))
    status: Mapped[RequestStatus] = mapped_column(
        text_enum(RequestStatus, "status"), server_default="pending", index=True
    )
    # Written by the business. For an update request: the services added since the last visit.
    message: Mapped[str | None] = mapped_column(Text)
    rejection_reason: Mapped[str | None] = mapped_column(Text)
    # Asked for by an admin after an alert. The business does not see it: it would give the undercover visit away (D-30).
    from_monitoring: Mapped[bool] = mapped_column(server_default="false")
    published_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
