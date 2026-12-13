import uuid
from typing import Literal

from pydantic import BaseModel, Field, model_validator

from app.enums import CriterionCode, NeedCode
from app.promo_codes.schemas import PromoCode
from app.reviews.schemas import VisitorFeedback
from app.schemas import CriterionFinding, EstablishmentName, Position, ScoreSet, ScoreValue


class MapSearch(BaseModel):
    """Either the visible area (the four edges) or a point with a radius. Without both: every place."""

    west: float | None = Field(default=None, ge=-180, le=180)
    south: float | None = Field(default=None, ge=-90, le=90)
    east: float | None = Field(default=None, ge=-180, le=180)
    north: float | None = Field(default=None, ge=-90, le=90)
    near_longitude: float | None = Field(default=None, ge=-180, le=180)
    near_latitude: float | None = Field(default=None, ge=-90, le=90)
    radius_m: int = Field(default=2000, ge=1, le=100_000, description="Used only with a near position.")
    need: list[NeedCode] = []
    min_score: ScoreValue | None = Field(
        default=None, description="Minimum score for each chosen need, or overall if no need is chosen."
    )
    criterion: list[CriterionCode] = Field(default=[], description="Keep places where these are `met`.")
    category: str | None = None
    limit: int = Field(default=200, ge=1, le=500)

    @model_validator(mode="after")
    def complete_area(self) -> "MapSearch":
        for group in (
            (self.west, self.south, self.east, self.north),
            (self.near_longitude, self.near_latitude),
        ):
            if any(value is None for value in group) and any(value is not None for value in group):
                raise ValueError("Give the four edges of the area together, and both near coordinates together.")
        if self.west is not None and (self.west > self.east or self.south > self.north):
            raise ValueError("West must not be after east, and south must not be after north.")
        return self


class MapEstablishment(EstablishmentName):
    """A published place, with what the map needs to draw it."""

    position: Position
    scores: ScoreSet
    is_sample: bool = Field(description="True for demo data. Must be visible to the user.")
    distance_m: float | None = Field(
        description="Metres from the near position, rounded. Empty when the search has no near position."
    )
    promo_codes: list[PromoCode] = Field(description="Codes valid today, to display as they are.")


class EstablishmentDetails(MapEstablishment):
    description: str | None
    address: str
    phone: str | None
    criteria: list[CriterionFinding]
    review_count: int
    average_stars: float | None = Field(description="Empty when there is no review. Separate from the scores.")
    accessibility_feedback: VisitorFeedback
    verified_by: Literal["association", "incluvia"] | None = Field(
        default=None,
        description="Who checked the place on site: an authorised association or the Incluvia team. Never a name (D-06).",
    )


class BusinessEstablishment(EstablishmentName):
    position: Position
    address: str
    phone: str | None
    description: str | None
    visible_on_map: bool
    scores: ScoreSet | None = Field(description="Empty until the first scores are published.")


class NewEstablishment(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    category: str = Field(min_length=1, max_length=50)
    description: str | None = None
    address: str = Field(min_length=1, max_length=300)
    city: str = Field(min_length=1, max_length=100)
    phone: str | None = Field(default=None, max_length=30)
    position: Position


class AdminEstablishment(EstablishmentName):
    position: Position
    address: str
    phone: str | None
    description: str | None
    visible_on_map: bool
    owner_id: uuid.UUID
