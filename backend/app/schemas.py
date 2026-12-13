"""Response models shared by several modules. Nothing here may reveal an auditor or a visit time."""

import uuid
from typing import Annotated

from fastapi import Query
from pydantic import BaseModel, Field

from app.enums import CriterionCode, NeedCode, ResultCode

ScoreValue = Annotated[float, Field(ge=0, le=10, description="Out of 10, higher is better.")]


class Page[Item](BaseModel):
    items: list[Item]
    total: int = Field(description="Number of items on all pages.")


class Paging(BaseModel):
    limit: int = Field(default=20, ge=1, le=100)
    offset: int = Field(default=0, ge=0)


PagingQuery = Annotated[Paging, Query()]


class Position(BaseModel):
    longitude: float = Field(ge=-180, le=180)
    latitude: float = Field(ge=-90, le=90)


class ScoreSet(BaseModel):
    """The four confirmed scores. Always show the overall score together with the three others."""

    overall: ScoreValue
    mobility: ScoreValue
    vision: ScoreValue
    hearing: ScoreValue


class CriterionFinding(BaseModel):
    """What was found for one criterion, as shown to users and businesses."""

    criterion: CriterionCode
    needs: list[NeedCode] = Field(description="Empty for general information, such as the ambiance.")
    result: ResultCode
    note: str | None
    details: dict[str, bool | float | str] = Field(
        description='Extra facts, such as {"service_dogs_accepted": true}.'
    )


class EstablishmentName(BaseModel):
    id: uuid.UUID
    name: str
    category: str = Field(description="Free text for now: the list of categories is open (Q-12).")
    city: str
