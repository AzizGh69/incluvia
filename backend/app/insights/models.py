import uuid

from sqlalchemy import Boolean, Index, String, Text, text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base, Timestamps, UuidKey, text_enum
from app.enums import ChatTopic, Language


class ChatRecord(Timestamps, Base):
    """A message to the assistant and its answer, to learn what people need. Never who wrote it: no account, no address,
    no position. Kept for a year."""

    __tablename__ = "chat_records"
    __table_args__ = (Index("ix_chat_records_created_at", "created_at"),)

    id: Mapped[UuidKey]
    # Made by the app for one conversation. It leads to nobody.
    conversation_id: Mapped[uuid.UUID] = mapped_column(index=True)
    question: Mapped[str] = mapped_column(Text)
    # Empty when the AI did not answer. The app then answers by itself.
    answer: Mapped[str | None] = mapped_column(Text)
    language: Mapped[Language | None] = mapped_column(text_enum(Language, "language"))
    needs: Mapped[list[str]] = mapped_column(JSONB, server_default=text("'[]'::jsonb"))
    category: Mapped[str | None] = mapped_column(String(50))
    city: Mapped[str | None] = mapped_column(String(100))
    topic: Mapped[ChatTopic] = mapped_column(text_enum(ChatTopic, "topic"))
    # Whether the answer recommended at least one place.
    found_places: Mapped[bool] = mapped_column(Boolean, server_default="false")
