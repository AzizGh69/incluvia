import uuid
from typing import Annotated

from fastapi import APIRouter, Query

from app import examples
from app.errors import documented, not_built
from app.establishments.schemas import (
    BusinessEstablishment,
    EstablishmentDetails,
    MapEstablishment,
    MapSearch,
)
from app.security import login_required

router = APIRouter(prefix="/establishments", tags=["Map"])
business_router = APIRouter(
    prefix="/business/establishments", tags=["Business: establishments"], dependencies=[login_required]
)


@router.get("", responses=documented([examples.CAFE_ON_MAP, examples.RESTAURANT_ON_MAP]))
def search_establishments(search: Annotated[MapSearch, Query()]) -> list[MapEstablishment]:
    """Published places in the visible area (the four edges), or near a position. Without both: every place."""
    not_built("The map search")


@router.get("/{establishment_id}", responses=documented(examples.CAFE_DETAILS, 404))
def get_establishment(establishment_id: uuid.UUID) -> EstablishmentDetails:
    """Everything on the establishment page, except the list of reviews."""
    not_built("Establishment details")


@business_router.get("", responses=documented([examples.BUSINESS_CAFE], 401, 403))
def list_own_establishments() -> list[BusinessEstablishment]:
    """One business account can own several establishments."""
    not_built("The list of your establishments")


@business_router.get("/{establishment_id}", responses=documented(examples.BUSINESS_CAFE, 401, 403, 404))
def get_own_establishment(establishment_id: uuid.UUID) -> BusinessEstablishment:
    not_built("Your establishment")
