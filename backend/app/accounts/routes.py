import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, Request as HttpRequest
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session as DatabaseSession

from app import examples
from app.accounts.models import Account
from app.accounts.schemas import (
    AccountWithPassword,
    AdminAccount,
    AdminAccountDetails,
    AdminAccountEstablishment,
    CurrentAccount,
    LogIn,
    NewAssociationAccount,
    Session,
    SignUp,
)
from app.client_address import client_address
from app.database import get_session
from app.enums import OPEN_STATUSES, Role
from app.errors import ApiError, documented
from app.establishments.models import Establishment
from app.rate_limit import AttemptLimiter
from app.requests.models import Request
from app.schemas import Page, PagingQuery
from app.security import admin_only, any_login, check_password, create_token, current_account, generate_password, hash_password

router = APIRouter(prefix="/auth", tags=["Login"])
admin_router = APIRouter(prefix="/admin/accounts", tags=["Admin: accounts"], dependencies=[admin_only])

# Failed logins: 5 per email and address, 30 per address, over 15 minutes. Sign-ups: 10 per address per hour.
failed_logins_per_email = AttemptLimiter(max_attempts=5, window_seconds=15 * 60)
failed_logins_per_address = AttemptLimiter(max_attempts=30, window_seconds=15 * 60)
sign_ups_per_address = AttemptLimiter(max_attempts=10, window_seconds=60 * 60)

Db = Annotated[DatabaseSession, Depends(get_session)]


def _session_for(account: Account) -> Session:
    return Session(
        access_token=create_token(account),
        token_type="bearer",
        account=CurrentAccount.model_validate(account, from_attributes=True),
    )


def find_by_email(session: DatabaseSession, email: str) -> Account | None:
    return session.scalar(select(Account).where(func.lower(Account.email) == email.lower()))


@router.post("/signup", status_code=201, responses=documented(examples.SESSION, 409, 429, status=201, built=True))
def sign_up(body: SignUp, request: HttpRequest, session: Db) -> Session:
    """Creates a user or business account and logs in. Answers 409 if the email is already used."""
    address = client_address(request)
    if sign_ups_per_address.is_blocked(address):
        raise ApiError(429, "too_many_requests", "Too many sign-ups from this address. Wait before trying again.")
    sign_ups_per_address.add(address)
    email = body.email.lower()
    if find_by_email(session, email):
        raise ApiError(409, "conflict", "An account already uses this email.")
    account = Account(
        email=email,
        password_hash=hash_password(body.password.get_secret_value()),
        role=body.role,
        display_name=body.display_name,
        language=body.language,
    )
    session.add(account)
    try:
        session.commit()
    except IntegrityError:  # The same email was sent twice at the same moment.
        session.rollback()
        raise ApiError(409, "conflict", "An account already uses this email.") from None
    return _session_for(account)


@router.post("/login", responses=documented(examples.SESSION, 401, 429, built=True))
def log_in(body: LogIn, request: HttpRequest, session: Db) -> Session:
    """The same route serves the three interfaces. The role is in the answer.

    An unknown email and a wrong password get the same answer (401, `invalid_credentials`). After
    5 failed attempts for one email, or 30 from one address, in 15 minutes, it answers 429.
    """
    address = client_address(request)
    email = body.email.lower()
    by_email = f"{address}|{email}"
    if failed_logins_per_email.is_blocked(by_email) or failed_logins_per_address.is_blocked(address):
        raise ApiError(429, "too_many_requests", "Too many failed attempts. Wait before trying again.")
    account = find_by_email(session, email)
    if not check_password(body.password.get_secret_value(), account.password_hash if account else None):
        failed_logins_per_email.add(by_email)
        failed_logins_per_address.add(address)
        raise ApiError(401, "invalid_credentials", "Wrong email or password.")
    failed_logins_per_email.clear(by_email)
    return _session_for(account)


@router.get("/me", responses=documented(examples.ACCOUNT, 401, built=True))
def get_current_account(account: Annotated[Account, Depends(current_account)]) -> CurrentAccount:
    return CurrentAccount.model_validate(account, from_attributes=True)


def _counts():
    """The number of establishments, and of requests still open, of each account."""
    establishments = (
        select(func.count()).where(Establishment.owner_id == Account.id).scalar_subquery()
    )
    open_requests = (
        select(func.count())
        .select_from(Request)
        .join(Establishment, Establishment.id == Request.establishment_id)
        .where(Establishment.owner_id == Account.id, Request.status.in_(OPEN_STATUSES))
        .scalar_subquery()
    )
    return establishments.label("establishment_count"), open_requests.label("pending_request_count")


def _admin_account(row) -> AdminAccount:
    account, establishment_count, pending_request_count = row
    return AdminAccount(
        **CurrentAccount.model_validate(account, from_attributes=True).model_dump(),
        created_at=account.created_at,
        establishment_count=establishment_count,
        pending_request_count=pending_request_count,
    )


@admin_router.get("", responses=documented(examples.page(examples.ADMIN_ACCOUNT), 401, 403, built=True))
def list_accounts(
    paging: PagingQuery, session: Db, role: Role | None = None, has_pending_request: bool | None = None
) -> Page[AdminAccount]:
    """Newest first. `has_pending_request` keeps the accounts with a request that is not finished."""
    establishment_count, pending_request_count = _counts()
    query = select(Account, establishment_count, pending_request_count)
    if role:
        query = query.where(Account.role == role)
    if has_pending_request is not None:
        query = query.where(pending_request_count > 0 if has_pending_request else pending_request_count == 0)
    total = session.scalar(select(func.count()).select_from(query.order_by(None).subquery()))
    rows = session.execute(
        query.order_by(Account.created_at.desc(), Account.id).limit(paging.limit).offset(paging.offset)
    ).all()
    return Page(items=[_admin_account(row) for row in rows], total=total)


@admin_router.post("", status_code=201, responses=documented(examples.ACCOUNT_WITH_PASSWORD, 401, 403, 409, status=201, built=True))
def create_association_account(body: NewAssociationAccount, session: Db) -> AccountWithPassword:
    """Creates the account of one association member, who can then carry out the visits given to them.

    The password is in this answer only. Give it to the person, and make a new one if it is lost.
    """
    email = body.email.lower()
    if find_by_email(session, email):
        raise ApiError(409, "conflict", "An account already uses this email.")
    password = generate_password()
    account = Account(
        email=email,
        password_hash=hash_password(password),
        role=Role.ASSOCIATION,
        display_name=body.display_name,
        language=body.language,
    )
    session.add(account)
    try:
        session.commit()
    except IntegrityError:
        session.rollback()
        raise ApiError(409, "conflict", "An account already uses this email.") from None
    return AccountWithPassword(account=CurrentAccount.model_validate(account, from_attributes=True), password=password)


@admin_router.post("/{account_id}/password", responses=documented(examples.ACCOUNT_WITH_PASSWORD, 401, 403, 404, 409, built=True))
def renew_association_password(account_id: uuid.UUID, session: Db) -> AccountWithPassword:
    """Replaces a lost password. Only for association members: the others choose their own."""
    account = session.get(Account, account_id)
    if account is None:
        raise ApiError(404, "not_found", "No such item.")
    if account.role != Role.ASSOCIATION:
        raise ApiError(409, "conflict", "Only the password of an association member can be replaced.")
    password = generate_password()
    account.password_hash = hash_password(password)
    session.commit()
    return AccountWithPassword(account=CurrentAccount.model_validate(account, from_attributes=True), password=password)


@admin_router.get("/{account_id}", responses=documented(examples.ADMIN_ACCOUNT_DETAILS, 401, 403, 404, built=True))
def get_account(account_id: uuid.UUID, session: Db) -> AdminAccountDetails:
    establishment_count, pending_request_count = _counts()
    row = session.execute(
        select(Account, establishment_count, pending_request_count).where(Account.id == account_id)
    ).first()
    if row is None:
        raise ApiError(404, "not_found", "No such item.")
    latest_status = (
        select(Request.status)
        .where(Request.establishment_id == Establishment.id)
        .order_by(Request.created_at.desc(), Request.id.desc())
        .limit(1)
        .scalar_subquery()
    )
    places = session.execute(
        select(Establishment, latest_status)
        .where(Establishment.owner_id == account_id)
        .order_by(Establishment.created_at, Establishment.id)
    ).all()
    return AdminAccountDetails(
        **_admin_account(row).model_dump(),
        establishments=[
            AdminAccountEstablishment(
                id=place.id,
                name=place.name,
                category=place.category,
                city=place.city,
                visible_on_map=place.visible_on_map,
                latest_request_status=status,
            )
            for place, status in places
            if status is not None
        ],
    )
