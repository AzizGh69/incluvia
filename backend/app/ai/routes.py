import uuid
from datetime import UTC, datetime
from typing import Annotated

from fastapi import APIRouter, Depends, File, Form, Response, UploadFile
from geoalchemy2 import Geography
from sqlalchemy import cast, func, select
from sqlalchemy.orm import Session

from app import examples
from app.ai import assistant, search, speech
from app.ai.client import AiClient, get_ai
from app.ai.schemas import AssistantQuestion, AssistantReply, SpeechRequest, Transcription
from app.audits.models import Evidence
from app.client_address import client_address
from app.database import get_session
from app.enums import Language
from app.errors import ApiError, documented, error_doc
from app.establishments.models import Establishment
from app.establishments.routes import map_places, published_places
from app.insights.service import record_answer, record_question
from app.rate_limit import AttemptLimiter
from app.schemas import Position

router = APIRouter(prefix="/assistant", tags=["User assistant"])

Db = Annotated[Session, Depends(get_session)]
Ai = Annotated[AiClient, Depends(get_ai)]
Address = Annotated[str, Depends(client_address)]

# Open to everyone, so one address must not use up the AI for the others.
assistant_messages = AttemptLimiter(max_attempts=40, window_seconds=60)
# People on the same Wi-Fi share one address.
transcriptions = AttemptLimiter(max_attempts=30, window_seconds=60)
readings = AttemptLimiter(max_attempts=40, window_seconds=60)


def _check_limit(limiter: AttemptLimiter, address: str) -> None:
    if limiter.is_blocked(address):
        raise ApiError(429, "too_many_requests", "Too many requests. Wait before trying again.")
    limiter.add(address)


def _places(session: Session, position: Position | None) -> tuple[list[assistant.Place], dict[str, dict]]:
    """The published places, the nearest first when the position is known, with what the map shows of each."""
    query, scores = published_places()
    distance = None
    if position:
        point = cast(func.ST_SetSRID(func.ST_MakePoint(position.longitude, position.latitude), 4326), Geography)
        distance = func.ST_Distance(Establishment.position, point).label("distance")
        query = query.add_columns(distance)
    query = query.order_by(distance if distance is not None else scores.c.overall.desc(), Establishment.id)
    rows = session.execute(query.limit(assistant.MAX_LISTED)).all()
    found: dict[uuid.UUID, dict[str, tuple[str, str | None]]] = {}
    for item in session.scalars(select(Evidence).where(Evidence.audit_id.in_([row.audit_id for row in rows]))):
        found.setdefault(item.audit_id, {})[item.criterion_code] = (item.result_code, item.note)
    shown = {str(place["id"]): place for place in map_places(session, rows)}
    places = [
        assistant.Place(
            id=str(row.Establishment.id),
            name=row.Establishment.name,
            category=row.Establishment.category,
            city=row.Establishment.city,
            scores=shown[str(row.Establishment.id)]["scores"],
            criteria=found.get(row.audit_id, {}),
            description=row.Establishment.description,
        )
        for row in rows
    ]
    return places, shown


@router.post("/messages", responses=documented(examples.ASSISTANT_REPLY, 429, 503, built=True))
def ask_assistant(body: AssistantQuestion, session: Db, ai: Ai, address: Address) -> AssistantReply:
    """Answers with text and, when useful, actions for the map. Open to everyone.

    Saved only with a `conversation_id`, for the analysis of the admins, and never with who wrote it.
    """
    _check_limit(assistant_messages, address)
    saved = record_question(session, body.conversation_id, body.text, body.language) if body.conversation_id else None
    places, shown = _places(session, body.position)
    # The database connection is given back before the wait for the AI.
    session.rollback()
    result = assistant.answer(
        ai,
        text=body.text,
        language=body.language,
        # Enough to understand "the first one". More would use up the limit per minute of the free plan.
        history=[{"author": item.author, "text": item.text[:500]} for item in body.history[-6:]],
        places=places,
        position=(body.position.longitude, body.position.latitude) if body.position else None,
        open_place=str(body.establishment_id) if body.establishment_id else None,
        find_texts=lambda question, place_id: search.find(session, question, place_id),
    )
    if saved:
        record_answer(session, saved, result.text, result.language, bool(result.recommendations))
    return AssistantReply(
        message={
            "id": uuid.uuid4(),
            "author": "assistant",
            "text": result.text,
            "language": result.language,
            "created_at": datetime.now(UTC),
        },
        actions=result.actions,
        places=[
            {"establishment": shown[item.place.id], "reasons": item.reasons, "barriers": item.barriers}
            for item in result.recommendations
        ],
        sources=[
            {"type": item.source, "title": item.place_name or item.title, "text": item.text, "establishment_id": item.place_id}
            for item in result.sources
        ],
    )


@router.post("/transcriptions", responses=documented(examples.TRANSCRIPTION, 413, 422, 429, 503, built=True))
def transcribe(
    session: Db,
    address: Address,
    audio: Annotated[UploadFile, File(description="A short recording. It is not kept.")],
    language: Annotated[Language | None, Form(description="Leave empty to detect it.")] = None,
) -> Transcription:
    """Speech to text. Tunisian is written in Arabic letters, and must be corrected by the person."""
    _check_limit(transcriptions, address)
    content_type = (audio.content_type or "").split(";")[0].strip().lower()
    if content_type not in speech.TYPES:
        raise _invalid_audio("This type of audio is not accepted.")
    data = audio.file.read(speech.MAX_AUDIO_BYTES + 1)
    if len(data) > speech.MAX_AUDIO_BYTES:
        raise ApiError(413, "file_too_large", f"The recording is larger than {speech.MAX_AUDIO_BYTES // 1024 // 1024} MB.")
    if not data:
        raise _invalid_audio("The recording is empty.")
    names = session.scalars(published_places()[0].with_only_columns(Establishment.name).limit(800)).all()
    # The database connection is given back before the wait for the AI.
    session.rollback()
    try:
        text, spoken = speech.transcribe(data, content_type, language, names)
    except speech.NothingHeard:
        raise _invalid_audio("Nobody is heard in the recording.") from None
    return Transcription(text=text, language=spoken)


def _invalid_audio(message: str) -> ApiError:
    return ApiError(422, "invalid_input", "Some fields are invalid.", [{"field": "audio", "message": message}])


@router.post(
    "/speech",
    response_class=Response,
    responses={
        200: {"description": "The audio.", "content": {"audio/mpeg": {"schema": {"type": "string", "format": "binary"}}}}
    }
    | {status: error_doc(status) for status in (429, 503)},
)
def speak(body: SpeechRequest, address: Address) -> Response:
    """Text to speech, in the four languages. A sentence already read is answered at once, from a saved file."""
    _check_limit(readings, address)
    return Response(speech.speak(body.text, body.language), media_type="audio/mpeg")
