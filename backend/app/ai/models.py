import uuid
from typing import Any

from pgvector.sqlalchemy import Vector
from sqlalchemy import ForeignKey, Index, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base, Timestamps, UuidKey, text_enum
from app.enums import ChunkSource, Language


class DocumentChunk(Timestamps, Base):
    """A piece of published text that the assistant can search."""

    __tablename__ = "document_chunks"
    __table_args__ = (Index(None, "source_type", "source_id"),)

    id: Mapped[UuidKey]
    source_type: Mapped[ChunkSource] = mapped_column(text_enum(ChunkSource, "source_type"))
    # The audit or the review the text comes from. Empty for guidance.
    source_id: Mapped[uuid.UUID | None]
    # Title or web address of a guidance document.
    source_reference: Mapped[str | None] = mapped_column(String(500))
    establishment_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("establishments.id", ondelete="CASCADE"), index=True
    )
    chunk_index: Mapped[int] = mapped_column(Integer, server_default="0")
    text: Mapped[str] = mapped_column(Text)
    language: Mapped[Language] = mapped_column(text_enum(Language, "language"))
    # No fixed size, because the embedding model is not chosen. Compare only rows with the same model.
    embedding: Mapped[Any | None] = mapped_column(Vector())
    embedding_model: Mapped[str | None] = mapped_column(String(100))
