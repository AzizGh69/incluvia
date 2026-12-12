import uuid

from fastapi import APIRouter

from app import examples
from app.errors import documented, not_built
from app.promo_codes.schemas import NewPromoCode, PromoCode
from app.security import login_required

business_router = APIRouter(
    prefix="/business/establishments/{establishment_id}/promo-codes",
    tags=["Business: promo codes"],
    dependencies=[login_required],
)


@business_router.get("", responses=documented([examples.PROMO_CODE], 401, 403, 404))
def list_promo_codes(establishment_id: uuid.UUID) -> list[PromoCode]:
    """All the codes of the establishment, expired ones included."""
    not_built("The list of promo codes")


@business_router.post(
    "", status_code=201, responses=documented(examples.PROMO_CODE, 401, 403, 404, 409, status=201)
)
def create_promo_code(establishment_id: uuid.UUID, body: NewPromoCode) -> PromoCode:
    """Usage limits and admin approval are not decided (Q-10)."""
    not_built("Creating a promo code")
