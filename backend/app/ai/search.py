"""Search by meaning in the published texts (RAG, D-45): reports, visible reviews, and how this map works.

Only texts that anyone can already read are ever indexed. `published_texts` is the one place that chooses them: never a
message of a visit, unpublished evidence, a request or a hidden review. The index follows it before each search, so a
text that is hidden or replaced disappears at once.

    python -m app.ai.search      fills the index now, so that the first question does not wait for it
"""

import logging
import uuid
from collections.abc import Callable
from dataclasses import dataclass

from sqlalchemy import delete, select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from app.accounts.models import Account
from app.ai.client import AiUnavailable, failure_reason, gemini_sdk
from app.ai.guidance import ABOUT_THE_MAP
from app.ai.models import DocumentChunk
from app.audits.models import Evidence
from app.config import settings
from app.enums import ChunkSource
from app.establishments.models import Establishment
from app.establishments.scores import last_confirmed_audits
from app.ontology.content import CRITERIA
from app.reviews.models import Review

log = logging.getLogger(__name__)

Embed = Callable[[list[str]], list[list[float]]]

# gemini-embedding-2 found the right text first for 8 of 8 questions, 3 of them in Tunisian (gemini-embedding-001: 7).
DIMENSIONS = 768
MAX_FOUND = 4
BATCH = 50
# The free plan allows about 100 texts a minute. More would also make a person wait: the rest follows with the next
# questions.
MAX_NEW_TEXTS = 50
# One text for each subject of a report: one for each criterion would use up the free limit.
REPORT_PARTS = (
    ("wheelchair_ramps", "table_height", "spacing", "toilet_passage"),
    ("sign_language", "written_communication", "visual_alerts", "braille_menu"),
    ("ambiance", "animal_friendly"),
)


@dataclass(frozen=True)
class Text:
    source: ChunkSource
    text: str
    language: str
    place_id: uuid.UUID | None = None
    place_name: str | None = None
    source_id: uuid.UUID | None = None
    title: str | None = None

    @property
    def id(self) -> uuid.UUID:
        """Changes with the text: a new version is a new row, and the old one is removed."""
        parts = (settings.gemini_embedding_model, self.source, self.source_id, self.place_id, self.title, self.searched)
        return uuid.uuid5(uuid.NAMESPACE_URL, "dauphine-ey-text:" + "|".join(map(str, parts)))

    @property
    def searched(self) -> str:
        return f"{self.place_name or self.title} : {self.text}"


def published_texts(session: Session) -> list[Text]:
    """Every text that may be found. All of them are already public."""
    texts = [Text(ChunkSource.GUIDANCE, text, "fr", title=title) for title, text in ABOUT_THE_MAP.items()]
    latest = last_confirmed_audits()
    reports = session.execute(
        select(latest.c.audit_id, Establishment.id, Establishment.name, Account.language)
        .join(Establishment, Establishment.id == latest.c.establishment_id)
        .join(Account, Account.id == Establishment.owner_id)
        .where(Establishment.visible_on_map.is_(True))
    ).all()
    places = {audit_id: (place_id, name, str(language)) for audit_id, place_id, name, language in reports}

    def report(audit_id: uuid.UUID, text: str) -> Text:
        place_id, name, language = places[audit_id]
        return Text(ChunkSource.REPORT, text, language, place_id, name, audit_id)

    notes = {
        (row.audit_id, row.criterion_code): f"{CRITERIA[row.criterion_code]['names'][0]} : {row.note}"
        for row in session.scalars(select(Evidence).where(Evidence.audit_id.in_(places)))
        if row.note
    }
    for audit_id in places:
        for subjects in REPORT_PARTS:
            if found := [notes[audit_id, code] for code in subjects if (audit_id, code) in notes]:
                texts.append(report(audit_id, "\n".join(found)))
    reviews = session.execute(
        select(Review, Establishment.name, Account.language)
        .join(Establishment, Establishment.id == Review.establishment_id)
        .join(Account, Account.id == Review.account_id)
        .where(Review.hidden_at.is_(None), Review.comment.is_not(None), Establishment.visible_on_map.is_(True))
    )
    for review, name, language in reviews:
        texts.append(Text(ChunkSource.REVIEW, review.comment, str(language), review.establishment_id, name, review.id))
    return texts


def embed(texts: list[str]) -> list[list[float]]:
    """The meaning of each text, as numbers. Raises AiUnavailable."""
    from google.genai import types

    try:
        answer = gemini_sdk().models.embed_content(
            model=settings.gemini_embedding_model,
            # One content for each text: a plain list would be read as a single text.
            contents=[types.Content(parts=[types.Part(text=text)]) for text in texts],
            config=types.EmbedContentConfig(output_dimensionality=DIMENSIONS),
        )
    except AiUnavailable:
        raise
    except Exception as error:
        reason = failure_reason(error)
        log.warning("gemini (%s): %s (%s)", settings.gemini_embedding_model, reason, type(error).__name__)
        raise AiUnavailable(reason) from None
    vectors = [item.values for item in answer.embeddings or []]
    if len(vectors) != len(texts):
        raise AiUnavailable("invalid_answer")
    return vectors


def update_index(session: Session, embed: Embed = embed, most: int = MAX_NEW_TEXTS) -> int:
    """Removes what is no longer published, then adds what is new. Commits. Returns the number of texts added."""
    wanted = {text.id: text for text in published_texts(session)}
    known = set(session.scalars(select(DocumentChunk.id)))
    if gone := known - set(wanted):
        session.execute(delete(DocumentChunk).where(DocumentChunk.id.in_(gone)))
    # Saved now: a failure of the AI must not keep a hidden text in the index. Nothing stays locked while it answers.
    session.commit()
    new = [text for identifier, text in wanted.items() if identifier not in known][:most]
    for start in range(0, len(new), BATCH):
        part = new[start : start + BATCH]
        rows = [
            {
                "id": text.id,
                "source_type": text.source,
                "source_id": text.source_id,
                "source_reference": text.title,
                "establishment_id": text.place_id,
                "text": text.text,
                "language": text.language,
                "embedding": vector,
                "embedding_model": settings.gemini_embedding_model,
            }
            for text, vector in zip(part, embed([text.searched for text in part]))
        ]
        # Two questions at the same moment may add the same text. Saved after each part, so a limit loses nothing.
        session.execute(insert(DocumentChunk).values(rows).on_conflict_do_nothing(index_elements=["id"]))
        session.commit()
    return len(new)


def find(session: Session, question: str, place_id: str | None = None, embed: Embed = embed) -> list[Text]:
    """The texts closest to the question, best first. With a place, only its own texts. Empty when the AI is unavailable."""
    try:
        vector = embed([question])[0]
    except AiUnavailable:
        return []
    try:
        update_index(session, embed)
    except AiUnavailable:
        session.rollback()  # The texts added before can still be searched.
    # Read again here, so that a text hidden while the AI was answering is not shown.
    wanted = {text.id: text for text in published_texts(session)}
    query = select(DocumentChunk.id).where(
        DocumentChunk.id.in_(wanted), DocumentChunk.embedding_model == settings.gemini_embedding_model
    )
    if place_id:
        query = query.where(DocumentChunk.establishment_id == uuid.UUID(place_id))
    nearest = session.scalars(query.order_by(DocumentChunk.embedding.cosine_distance(vector)).limit(MAX_FOUND)).all()
    session.rollback()
    return [wanted[identifier] for identifier in nearest]


if __name__ == "__main__":
    from app.database import SessionLocal

    with SessionLocal() as opened:
        try:
            print(f"{update_index(opened, most=10_000)} text(s) added to the search.")
        except AiUnavailable as error:
            raise SystemExit(f"The search was not filled: the AI is unavailable ({error.reason}).") from None
