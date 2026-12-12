import uuid
from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app import examples
from app.accounts.models import Account
from app.database import get_session
from app.errors import ApiError, documented
from app.establishments.models import Establishment
from app.moderation import check_comment
from app.promo_codes import models
from app.promo_codes.schemas import NewPromoCode, PromoCode
from app.security import business_only, current_account

business_router = APIRouter(
    prefix="/business/establishments/{establishment_id}/promo-codes",
    tags=["Business: promo codes"],
    dependencies=[business_only],
)

Db = Annotated[Session, Depends(get_session)]
Current = Annotated[Account, Depends(current_account)]


def _check_owner(session: Session, establishment_id: uuid.UUID, account: Account) -> None:
    place = session.get(Establishment, establishment_id)
    if place is None or place.owner_id != account.id:
        raise ApiError(404, "not_found", "No such item.")


@business_router.get("", responses=documented([examples.PROMO_CODE], 401, 403, 404, built=True))
def list_promo_codes(establishment_id: uuid.UUID, account: Current, session: Db) -> list[PromoCode]:
    """All the codes of the establishment, expired ones included. Newest first."""
    _check_owner(session, establishment_id, account)
    codes = session.scalars(
        select(models.PromoCode)
        .where(models.PromoCode.establishment_id == establishment_id)
        .order_by(models.PromoCode.created_at.desc(), models.PromoCode.id)
    )
    return [PromoCode.model_validate(code, from_attributes=True) for code in codes]


@business_router.post(
    "", status_code=201, responses=documented(examples.PROMO_CODE, 401, 403, 404, 409, status=201, built=True)
)
def create_promo_code(establishment_id: uuid.UUID, body: NewPromoCode, account: Current, session: Db) -> PromoCode:
    """The code is only displayed to users, on the map card and the page of the place (D-38). Nothing checks its use."""
    _check_owner(session, establishment_id, account)
    for field in ("code", "description"):  # Read by the public, like a review.
        if not check_comment(getattr(body, field)).accepted:
            message = "Contains words that are not allowed."
            raise ApiError(422, "bad_words", "The text contains words that are not allowed.", [{"field": field, "message": message}])
    taken = select(models.PromoCode.id).where(
        models.PromoCode.establishment_id == establishment_id,
        func.lower(models.PromoCode.code) == body.code.lower(),
    )
    if session.scalar(taken):
        raise ApiError(409, "conflict", "This establishment already has this code.")
    code = models.PromoCode(establishment_id=establishment_id, **body.model_dump())
    session.add(code)
    try:
        session.commit()
    except IntegrityError:
        session.rollback()
        raise ApiError(409, "conflict", "This establishment already has this code.") from None
    return PromoCode.model_validate(code, from_attributes=True)
