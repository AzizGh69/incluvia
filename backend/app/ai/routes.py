from typing import Annotated

from fastapi import APIRouter, File, Form, Response, UploadFile

from app import examples
from app.ai.schemas import AssistantQuestion, AssistantReply, SpeechRequest, Transcription
from app.enums import Language
from app.errors import documented, error_doc, not_built

router = APIRouter(prefix="/assistant", tags=["User assistant"])


@router.post("/messages", responses=documented(examples.ASSISTANT_REPLY, 429, 503))
def ask_assistant(body: AssistantQuestion) -> AssistantReply:
    """Answers with text and, when useful, actions for the map. Open to everyone."""
    not_built("The assistant")


@router.post("/transcriptions", responses=documented(examples.TRANSCRIPTION, 413, 429, 503))
def transcribe(
    audio: Annotated[UploadFile, File(description="A short recording. It is not kept.")],
    language: Annotated[Language | None, Form(description="Leave empty to detect it.")] = None,
) -> Transcription:
    """Speech to text."""
    not_built("Speech to text")


@router.post(
    "/speech",
    response_class=Response,
    responses={
        200: {
            "description": "The audio. The final format depends on the chosen tool (Q-18).",
            "content": {"audio/mpeg": {"schema": {"type": "string", "format": "binary"}}},
        }
    }
    | {status: error_doc(status) for status in (429, 501, 503)},
)
def speak(body: SpeechRequest) -> Response:
    """Text to speech."""
    not_built("Text to speech")
