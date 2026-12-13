import uuid
from datetime import date, datetime
from typing import Annotated

from fastapi import Query
from pydantic import BaseModel, Field

from app.enums import ChatTopic, Language, VisitorNeed
from app.schemas import Paging


class Count(BaseModel):
    """`name` is a code (need, subject, language, type of place) or a region. Most frequent first."""

    name: str
    count: int


class DayCount(BaseModel):
    day: date
    count: int


class ChatInsights(BaseModel):
    days: int
    messages: int
    conversations: int
    unanswered: int = Field(description="The AI did not answer these. The app answered from the places, or said it did not know.")
    needs: list[Count]
    topics: list[Count]
    categories: list[Count]
    cities: list[Count]
    languages: list[Count]
    per_day: list[DayCount] = Field(description="Days without a message are left out.")


class ChatRecord(BaseModel):
    id: uuid.UUID
    conversation_id: uuid.UUID
    question: str = Field(description="Without emails, phone numbers, links and the name given by the person.")
    answer: str | None
    language: Language | None
    needs: list[VisitorNeed]
    category: str | None
    city: str | None
    topic: ChatTopic
    created_at: datetime


class Period(BaseModel):
    days: int = Field(default=30, ge=1, le=365)


class RecordSearch(Paging, Period):
    need: VisitorNeed | None = None
    topic: ChatTopic | None = None


PeriodQuery = Annotated[Period, Query()]
RecordQuery = Annotated[RecordSearch, Query()]
