import uuid
from datetime import date
from typing import Annotated

from fastapi import APIRouter, Depends, Query
from geoalchemy2 import Geography, Geometry
from sqlalchemy import cast, func, select
from sqlalchemy.orm import Session

from app import examples
from app.accounts.models import Account
from app.database import get_session
from app.enums import CriterionCode
from app.errors import ApiError, documented
from app.establishments.models import Establishment
from app.establishments.schemas import (
    BusinessEstablishment,
    EstablishmentDetails,
    MapEstablishment,
    MapSearch,
)
from app.establishments.scores import (
    confirmed_scores,
    has_criterion_met,
    last_confirmed_audits,
    score_set,
)
from app.audits.models import Evidence
from app.ontology.models import CriterionNeed
from app.promo_codes.models import PromoCode
from app.promo_codes.schemas import PromoCode as PromoCodeOut
from app.reviews.models import Review
from app.schemas import CriterionFinding
from app.security import business_only, current_account

router = APIRouter(prefix="/establishments", tags=["Map"])
business_router = APIRouter(
    prefix="/business/establishments", tags=["Business: establishments"], dependencies=[business_only]
)

Db = Annotated[Session, Depends(get_session)]

LONGITUDE = func.ST_X(cast(Establishment.position, Geometry(srid=4326)))
LATITUDE = func.ST_Y(cast(Establishment.position, Geometry(srid=4326)))


def _map_place(row, distance=None) -> dict:
    place = row.Establishment
    return {
        "id": place.id,
        "name": place.name,
        "category": place.category,
        "city": place.city,
        "position": {"longitude": row.lon, "latitude": row.lat},
        "scores": score_set(row),
        "is_sample": place.is_sample,
        "distance_m": round(distance) if distance is not None else None,
    }


@router.get("", responses=documented([examples.CAFE_ON_MAP, examples.RESTAURANT_ON_MAP], built=True))
def search_establishments(search: Annotated[MapSearch, Query()], session: Db) -> list[MapEstablishment]:
    """Published places in the visible area (the four edges), or near a position. Without both: every place.

    Only places shown on the map, with the scores of their last confirmed audit. With a near position,
    the nearest come first and `distance_m` is filled. `min_score` applies to each chosen `need`, or to the
    overall score when no need is chosen. A `need` alone does not filter.
    """
    scores = confirmed_scores(last_confirmed_audits())
    query = (
        select(Establishment, scores, LONGITUDE.label("lon"), LATITUDE.label("lat"))
        .join(scores, scores.c.establishment_id == Establishment.id)
        .where(Establishment.visible_on_map.is_(True))
    )
    if search.west is not None:
        area = func.ST_MakeEnvelope(search.west, search.south, search.east, search.north, 4326)
        query = query.where(func.ST_Intersects(cast(Establishment.position, Geometry(srid=4326)), area))
    distance = None
    if search.near_longitude is not None:
        point = cast(func.ST_SetSRID(func.ST_MakePoint(search.near_longitude, search.near_latitude), 4326), Geography)
        distance = func.ST_Distance(Establishment.position, point)
        query = query.where(func.ST_DWithin(Establishment.position, point, search.radius_m)).add_columns(
            distance.label("distance")
        )
    if search.min_score is not None:
        for area_name in search.need or ["overall"]:
            query = query.where(scores.c[str(area_name)] >= search.min_score)
    for criterion in search.criterion:
        query = query.where(has_criterion_met(scores, criterion))
    if search.category:
        query = query.where(func.lower(Establishment.category) == search.category.lower())
    query = query.order_by(distance if distance is not None else Establishment.name, Establishment.id)
    rows = session.execute(query.limit(search.limit)).all()
    return [_map_place(row, getattr(row, "distance", None)) for row in rows]


@router.get("/{establishment_id}", responses=documented(examples.CAFE_DETAILS, 404, built=True))
def get_establishment(establishment_id: uuid.UUID, session: Db) -> EstablishmentDetails:
    """Everything on the establishment page, except the list of reviews."""
    audits = last_confirmed_audits()
    scores = confirmed_scores(audits)
    row = session.execute(
        select(Establishment, scores, LONGITUDE.label("lon"), LATITUDE.label("lat"))
        .join(scores, scores.c.establishment_id == Establishment.id)
        .where(Establishment.id == establishment_id, Establishment.visible_on_map.is_(True))
    ).first()
    if row is None:
        raise ApiError(404, "not_found", "No such item.")
    place = row.Establishment
    needs: dict[str, list[str]] = {}
    for link in session.scalars(select(CriterionNeed).order_by(CriterionNeed.need_code)):
        needs.setdefault(link.criterion_code, []).append(link.need_code)
    evidence = session.scalars(select(Evidence).where(Evidence.audit_id == row.audit_id)).all()
    order = list(CriterionCode)
    findings = [
        CriterionFinding(
            criterion=item.criterion_code,
            needs=sorted(needs.get(item.criterion_code, [])),
            result=item.result_code,
            note=item.note,
            details=item.details,
        )
        for item in sorted(evidence, key=lambda item: order.index(item.criterion_code))
    ]
    count, average = session.execute(
        select(func.count(Review.id), func.avg(Review.stars)).where(Review.establishment_id == place.id)
    ).one()
    today = date.today()
    codes = session.scalars(
        select(PromoCode)
        .where(
            PromoCode.establishment_id == place.id,
            (PromoCode.valid_from.is_(None)) | (PromoCode.valid_from <= today),
            (PromoCode.valid_until.is_(None)) | (PromoCode.valid_until >= today),
        )
        .order_by(PromoCode.code)
    ).all()
    return EstablishmentDetails(
        **_map_place(row),
        description=place.description,
        address=place.address,
        phone=place.phone,
        criteria=findings,
        review_count=count,
        average_stars=round(float(average), 1) if average is not None else None,
        promo_codes=[PromoCodeOut.model_validate(code, from_attributes=True) for code in codes],
    )


def _business_place(row) -> BusinessEstablishment:
    place = row.Establishment
    return BusinessEstablishment(
        id=place.id,
        name=place.name,
        category=place.category,
        city=place.city,
        position={"longitude": row.lon, "latitude": row.lat},
        address=place.address,
        phone=place.phone,
        description=place.description,
        visible_on_map=place.visible_on_map,
        scores=score_set(row) if row.overall is not None else None,
    )


def own_establishments(account: Account, establishment_id: uuid.UUID | None = None):
    scores = confirmed_scores(last_confirmed_audits())
    query = (
        select(Establishment, scores, LONGITUDE.label("lon"), LATITUDE.label("lat"))
        .outerjoin(scores, scores.c.establishment_id == Establishment.id)
        .where(Establishment.owner_id == account.id)
    )
    if establishment_id:
        query = query.where(Establishment.id == establishment_id)
    return query.order_by(Establishment.created_at, Establishment.id)


@business_router.get("", responses=documented([examples.BUSINESS_CAFE], 401, 403, built=True))
def list_own_establishments(
    account: Annotated[Account, Depends(current_account)], session: Db
) -> list[BusinessEstablishment]:
    """One business account can own several establishments. Oldest first."""
    return [_business_place(row) for row in session.execute(own_establishments(account))]


@business_router.get("/{establishment_id}", responses=documented(examples.BUSINESS_CAFE, 401, 403, 404, built=True))
def get_own_establishment(
    establishment_id: uuid.UUID, account: Annotated[Account, Depends(current_account)], session: Db
) -> BusinessEstablishment:
    row = session.execute(own_establishments(account, establishment_id)).first()
    if row is None:
        raise ApiError(404, "not_found", "No such item.")
    return _business_place(row)
