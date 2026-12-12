import uuid
from datetime import datetime
from decimal import Decimal
from typing import Any

from sqlalchemy import (
    CheckConstraint,
    DateTime,
    ForeignKey,
    ForeignKeyConstraint,
    Numeric,
    Text,
    UniqueConstraint,
    text,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base, Timestamps, UuidKey, text_enum
from app.enums import AuditMessageAuthor, AuditStatus, Language


class Audit(Timestamps, Base):
    """One undercover visit. The auditor and the visit times are for admins only."""

    __tablename__ = "audits"

    id: Mapped[UuidKey]
    request_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("requests.id", ondelete="CASCADE"), unique=True
    )
    auditor_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("accounts.id"), index=True)
    status: Mapped[AuditStatus] = mapped_column(
        text_enum(AuditStatus, "status"), server_default="planned"
    )
    planned_for: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    started_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    finished_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    confirmed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class AuditMessage(Timestamps, Base):
    """The conversation during a visit. Never shared with a business or a user."""

    __tablename__ = "audit_messages"

    id: Mapped[UuidKey]
    audit_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("audits.id", ondelete="CASCADE"), index=True)
    author: Mapped[AuditMessageAuthor] = mapped_column(text_enum(AuditMessageAuthor, "author"))
    text: Mapped[str] = mapped_column(Text)
    language: Mapped[Language | None] = mapped_column(text_enum(Language, "language"))


class Evidence(Timestamps, Base):
    """What was recorded for one criterion. No row means the criterion has not been checked yet."""

    __tablename__ = "evidence"
    __table_args__ = (
        UniqueConstraint("audit_id", "criterion_code"),
        # Only a result allowed for this criterion can be recorded.
        ForeignKeyConstraint(
            ["criterion_code", "result_code"],
            ["criterion_results.criterion_code", "criterion_results.result_code"],
        ),
    )

    id: Mapped[UuidKey]
    audit_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("audits.id", ondelete="CASCADE"))
    criterion_code: Mapped[str]
    result_code: Mapped[str]
    # Shown in the report: it must not say who visited or when.
    note: Mapped[str | None] = mapped_column(Text)
    # Extra facts, such as {"service_dogs_accepted": true} for the animal criterion.
    details: Mapped[dict[str, Any]] = mapped_column(JSONB, server_default=text("'{}'::jsonb"))
    source_message_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("audit_messages.id", ondelete="SET NULL")
    )


class Score(Timestamps, Base):
    """A score out of 10, suggested by the AI and confirmed by the auditor. No formula, no weight (D-31)."""

    __tablename__ = "scores"
    __table_args__ = (
        UniqueConstraint("audit_id", "need_code", postgresql_nulls_not_distinct=True),
        CheckConstraint("suggested_value BETWEEN 0 AND 10", name="suggested_out_of_10"),
        CheckConstraint("confirmed_value BETWEEN 0 AND 10", name="confirmed_out_of_10"),
    )

    id: Mapped[UuidKey]
    audit_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("audits.id", ondelete="CASCADE"))
    # Empty for the overall score.
    need_code: Mapped[str | None] = mapped_column(ForeignKey("needs.code"))
    # Empty if the auditor scored the place while the AI was unavailable.
    suggested_value: Mapped[Decimal | None] = mapped_column(Numeric(3, 1))
    confirmed_value: Mapped[Decimal | None] = mapped_column(Numeric(3, 1))
    reason: Mapped[str | None] = mapped_column(Text)
