import logging
from typing import Literal

from fastapi import APIRouter, Response
from pydantic import BaseModel, Field
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from app import examples
from app.config import settings
from app.database import engine

router = APIRouter(tags=["Health"])


class Health(BaseModel):
    status: Literal["ok", "error"]
    database: Literal["ok", "unavailable"]
    ai_configured: bool = Field(description="Whether a Gemini key is set. The status stays ok without it.")


@router.get(
    "/health",
    responses={
        200: {"content": {"application/json": {"example": examples.HEALTH}}},
        503: {
            "model": Health,
            "description": "Database unavailable",
            "content": {"application/json": {"example": examples.HEALTH_DOWN}},
        },
    },
)
def get_health(response: Response) -> Health:
    """Checks that the API runs and reaches its database."""
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))
    except SQLAlchemyError:
        logging.getLogger(__name__).exception("Database check failed")
        response.status_code = 503
        return Health(status="error", database="unavailable", ai_configured=settings.ai_configured)
    return Health(status="ok", database="ok", ai_configured=settings.ai_configured)
