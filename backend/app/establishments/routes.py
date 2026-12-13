import uuid
from datetime import date
from typing import Annotated

from fastapi import APIRouter, Depends, Query
from geoalchemy2 import Geography, Geometry
from sqlalchemy import cast, func, select
from sqlalchemy.orm import Session

from app import examples
from app.accounts.models import Account
from app.audits.models import Audit
from app.database import get_session
from app.enums import Role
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
    criterion_findings,
    has_criterion_met,
    last_confirmed_audits,
    score_set,
)
from app.promo_codes.models import PromoCode
from app.promo_codes.schemas import PromoCode as PromoCodeOut
from app.reviews.feedback import accessibility_feedback
from app.reviews.models import Review
from app.security import business_only, current_account

router = APIRouter(prefix="/establishments", tags=["Map"])
business_router = APIRouter(
    prefix="/business/establishments", tags=["Business: establishments"], dependencies=[business_only]
)

Db = Annotated[Session, Depends(get_session)]

LONGITUDE = func.ST_X(cast(Establishment.position, Geometry(srid=4326)))
LATITUDE = func.ST_Y(cast(Establishment.position, Geometry(srid=4326)))


def valid_promo_codes(session: Session, establishment_ids: list[uuid.UUID]) -> dict[uuid.UUID, list[PromoCodeOut]]:
    """The codes that a user may see today, by establishment."""
    today = date.today()
    codes: dict[uuid.UUID, list[PromoCodeOut]] = {}
    for code in session.scalars(
        select(PromoCode)
        .where(
            PromoCode.establishment_id.in_(establishment_ids),
            (PromoCode.valid_from.is_(None)) | (PromoCode.valid_from <= today),
            (PromoCode.valid_until.is_(None)) | (PromoCode.valid_until >= today),
        )
        .order_by(PromoCode.code)
    ):
        codes.setdefault(code.establishment_id, []).append(PromoCodeOut.model_validate(code, from_attributes=True))
    return codes


def published_places():
    """The query for the places shown on the map, with their last confirmed scores."""
    scores = confirmed_scores(last_confirmed_audits())
    query = (
        select(Establishment, scores, LONGITUDE.label("lon"), LATITUDE.label("lat"))
        .join(scores, scores.c.establishment_id == Establishment.id)
        .where(Establishment.visible_on_map.is_(True))
    )
    return query, scores


def map_places(session: Session, rows) -> list[dict]:
    codes = valid_promo_codes(session, [row.Establishment.id for row in rows])
    return [_map_place(row, codes, getattr(row, "distance", None)) for row in rows]


def _map_place(row, codes: dict[uuid.UUID, list[PromoCodeOut]], distance=None) -> dict:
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
        "promo_codes": codes.get(place.id, []),
    }


@router.get("", responses=documented([examples.CAFE_ON_MAP, examples.RESTAURANT_ON_MAP], built=True))
def search_establishments(search: Annotated[MapSearch, Query()], session: Db) -> list[MapEstablishment]:
    """Published places in the visible area (the four edges), or near a position. Without both: every place.

    Only places shown on the map, with the scores of their last confirmed audit. With a near position,
    the nearest come first and `distance_m` is filled. `min_score` applies to each chosen `need`, or to the
    overall score when no need is chosen. A `need` alone does not filter.
    """
    query, scores = published_places()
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
    return map_places(session, rows)


@router.get("/{establishment_id}", responses=documented(examples.CAFE_DETAILS, 404, built=True))
def get_establishment(establishment_id: uuid.UUID, session: Db) -> EstablishmentDetails:
    """Everything on the establishment page, except the list of reviews."""
    row = session.execute(published_places()[0].where(Establishment.id == establishment_id)).first()
    if row is None:
        raise ApiError(404, "not_found", "No such item.")
    place = row.Establishment
    count, average = session.execute(
        select(func.count(Review.id), func.avg(Review.stars)).where(
            Review.establishment_id == place.id, Review.hidden_at.is_(None)
        )
    ).one()
    return EstablishmentDetails(
        **map_places(session, [row])[0],
        description=place.description,
        address=place.address,
        phone=place.phone,
        criteria=criterion_findings(session, row.audit_id),
        review_count=count,
        average_stars=round(float(average), 1) if average is not None else None,
        accessibility_feedback=accessibility_feedback(session, place.id),
        verified_by=_verified_by(session, row.audit_id),
    )


def _verified_by(session: Session, audit_id: uuid.UUID) -> str:
    """The kind of auditor of the last confirmed visit. An account can hold a person's name, so it is never sent (D-06)."""
    role = session.scalar(select(Account.role).join(Audit, Audit.auditor_id == Account.id).where(Audit.id == audit_id))
    return "association" if role == Role.ASSOCIATION else "incluvia"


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
