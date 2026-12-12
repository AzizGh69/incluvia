import uuid
from datetime import datetime

from pydantic import BaseModel, Field


class Review(BaseModel):
    id: uuid.UUID
    author_name: str
    stars: int = Field(ge=1, le=5)
    comment: str | None
    image_url: str | None
    created_at: datetime
