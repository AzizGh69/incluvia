"""What people ask the assistant, for admins: the needs that come up, and the messages without any name."""

from datetime import UTC, datetime, timedelta
from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy import Date, cast, func, select
from sqlalchemy.orm import Session

from app import examples
from app.database import get_session
from app.errors import documented
from app.insights import schemas
from app.insights.models import ChatRecord
from app.schemas import Page
from app.security import admin_only

router = APIRouter(prefix="/admin/chats", tags=["Admin: assistant"], dependencies=[admin_only])

Db = Annotated[Session, Depends(get_session)]


def _since(days: int):
    return ChatRecord.created_at >= datetime.now(UTC) - timedelta(days=days)


@router.get("/insights", responses=documented(examples.CHAT_INSIGHTS, 401, 403, built=True))
def get_chat_insights(period: schemas.PeriodQuery, session: Db) -> schemas.ChatInsights:
    """Totals only. One message can name several needs."""
    recent = _since(period.days)

    def counts(column) -> list[schemas.Count]:
        total = func.count()
        rows = session.execute(
            select(column, total).where(recent, column.is_not(None)).group_by(column).order_by(total.desc(), column)
        )
        return [schemas.Count(name=name, count=count) for name, count in rows]

    messages, conversations, unanswered = session.execute(
        select(
            func.count(), func.count(ChatRecord.conversation_id.distinct()),
            func.count().filter(ChatRecord.answer.is_(None)),
        ).where(recent)
    ).one()
    need = func.jsonb_array_elements_text(ChatRecord.needs).label("need")
    named = select(need).where(recent).subquery()
    day = cast(ChatRecord.created_at, Date)
    return schemas.ChatInsights(
        days=period.days, messages=messages, conversations=conversations, unanswered=unanswered,
        needs=[
            schemas.Count(name=name, count=count)
            for name, count in session.execute(
                select(named.c.need, func.count()).group_by(named.c.need).order_by(func.count().desc(), named.c.need)
            )
        ],
        topics=counts(ChatRecord.topic), categories=counts(ChatRecord.category), cities=counts(ChatRecord.city),
        languages=counts(ChatRecord.language),
        per_day=[
            schemas.DayCount(day=when, count=count)
            for when, count in session.execute(select(day, func.count()).where(recent).group_by(day).order_by(day))
        ],
    )


@router.get("", responses=documented(examples.page(examples.CHAT_RECORD), 401, 403, built=True))
def list_chat_records(search: schemas.RecordQuery, session: Db) -> Page[schemas.ChatRecord]:
    """Newest first. Nothing says who wrote a message."""
    conditions = [_since(search.days)]
    if search.need:
        conditions.append(ChatRecord.needs.contains([search.need.value]))
    if search.topic:
        conditions.append(ChatRecord.topic == search.topic)
    rows = session.scalars(
        select(ChatRecord).where(*conditions).order_by(ChatRecord.created_at.desc(), ChatRecord.id)
        .limit(search.limit).offset(search.offset)
    )
    return Page(
        items=[schemas.ChatRecord.model_validate(row, from_attributes=True) for row in rows],
        total=session.scalar(select(func.count()).select_from(ChatRecord).where(*conditions)),
    )
