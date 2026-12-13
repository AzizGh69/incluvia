"""The user assistant (CONTEXT.md section 8.9): chat messages, map actions and voice."""

import uuid
from datetime import datetime
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field

from app.enums import ChunkSource, CriterionCode, Language, NeedCode
from app.establishments.schemas import MapEstablishment
from app.schemas import Position, ScoreValue


class ShowPlaces(BaseModel):
    """Highlight a list of places."""

    type: Literal["show_places"]
    establishment_ids: list[uuid.UUID] = Field(min_length=1)


class FocusPlace(BaseModel):
    """Move to a place and open its page."""

    type: Literal["focus_place"]
    establishment_id: uuid.UUID


class MoveMap(BaseModel):
    """Go to a city or area."""

    type: Literal["move_map"]
    label: str = Field(description="Name of the city or area, to tell the user where the map went.")
    center: Position
    zoom: float = Field(ge=0, le=22)


class SetFilters(BaseModel):
    """Show only places matching these needs or criteria. Replaces the filters already set."""

    type: Literal["set_filters"]
    needs: list[NeedCode]
    criteria: list[CriterionCode]
    min_score: ScoreValue | None


class Clear(BaseModel):
    """Return to the normal map."""

    type: Literal["clear"]


MapAction = Annotated[ShowPlaces | FocusPlace | MoveMap | SetFilters | Clear, Field(discriminator="type")]


class HistoryMessage(BaseModel):
    author: Literal["user", "assistant"]
    text: str = Field(max_length=4000)


class ChatMessage(BaseModel):
    """The message format of the user assistant. The audit chatbot uses the same shape (AuditMessage)."""

    id: uuid.UUID
    author: Literal["user", "assistant"]
    text: str
    language: Language
    created_at: datetime


class AssistantQuestion(BaseModel):
    model_config = ConfigDict(
        json_schema_extra={
            "examples": [
                {
                    "text": "Je cherche un café calme à Tunis",
                    "language": "fr",
                    "history": [],
                    "position": {"longitude": 10.18, "latitude": 36.8},
                }
            ]
        }
    )

    text: str = Field(min_length=1, max_length=2000)
    language: Language | None = Field(default=None, description="Leave empty to let the assistant detect it.")
    history: list[HistoryMessage] = Field(
        default=[], max_length=20, description="The last messages, for this answer only. They are not saved from here."
    )
    position: Position | None = Field(default=None, description="Only if the user allowed it. Not saved.")
    conversation_id: uuid.UUID | None = Field(
        default=None,
        description="Any random id made by the app for the conversation. With it, the message and its answer are saved "
        "for the admins' analysis, without the account, the address or the position. Without it, nothing is saved.",
    )
    establishment_id: uuid.UUID | None = Field(
        default=None, description="The place open on the screen, which \"here\" and \"this place\" then mean."
    )


class RecommendedPlace(BaseModel):
    """A place behind the answer, so that the same information is available without the map."""

    establishment: MapEstablishment
    reasons: list[str]
    barriers: list[str] = Field(description="Serious barriers for the stated need. Always show them.")


class AnswerSource(BaseModel):
    """A published text behind the answer, so that anyone can check it."""

    type: ChunkSource = Field(description="`report`: our visit. `review`: one customer. `guidance`: how this map works.")
    title: str = Field(description="Name of the place, or title of the explanation (in French).")
    text: str
    establishment_id: uuid.UUID | None = Field(description="The place it is about. Empty for `guidance`.")


class AssistantReply(BaseModel):
    message: ChatMessage
    actions: list[MapAction] = Field(description="Run in order. Empty when the map does not change.")
    places: list[RecommendedPlace]
    sources: list[AnswerSource] = Field(description="Empty when the answer comes from the scores only.")


class Transcription(BaseModel):
    text: str = Field(description="Show it to the user, who can correct it before sending.")
    language: Language


class SpeechRequest(BaseModel):
    model_config = ConfigDict(
        json_schema_extra={"examples": [{"text": "Voici un café calme à Tunis.", "language": "fr"}]}
    )

    text: str = Field(min_length=1, max_length=2000)
    language: Language
