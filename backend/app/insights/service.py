import logging
import uuid
from datetime import UTC, datetime, timedelta

from sqlalchemy import delete
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.ai.languages import clear_language
from app.enums import Language
from app.insights.models import ChatRecord
from app.insights.reading import read_message, without_identity

logger = logging.getLogger(__name__)

KEPT_DAYS = 365


def record_question(session: Session, conversation_id: uuid.UUID, text: str, language: Language | None) -> uuid.UUID | None:
    """Saved before the AI answers, so that a question without an answer is known too. Never stops the assistant."""
    about = read_message(text)
    record = ChatRecord(
        conversation_id=conversation_id, question=without_identity(text), language=language or clear_language(text),
        needs=about.needs, category=about.category, city=about.city, topic=about.topic,
    )
    try:
        session.execute(delete(ChatRecord).where(ChatRecord.created_at < datetime.now(UTC) - timedelta(days=KEPT_DAYS)))
        session.add(record)
        session.flush()
        identifier = record.id
        session.commit()
        return identifier
    except SQLAlchemyError:
        session.rollback()
        logger.exception("A message could not be saved for the analysis")
        return None


def record_answer(session: Session, identifier: uuid.UUID, text: str, language: Language, found_places: bool) -> None:
    try:
        if record := session.get(ChatRecord, identifier):
            record.answer, record.language, record.found_places = without_identity(text), language, found_places
            session.commit()
    except SQLAlchemyError:
        session.rollback()
        logger.exception("An answer could not be saved for the analysis")
