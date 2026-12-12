import uuid

from fastapi import APIRouter

from app import examples
from app.accounts.schemas import AdminAccount, AdminAccountDetails, CurrentAccount, LogIn, Session, SignUp
from app.enums import Role
from app.errors import documented, not_built
from app.schemas import Page, PagingQuery
from app.security import login_required

router = APIRouter(prefix="/auth", tags=["Login"])
admin_router = APIRouter(prefix="/admin/accounts", tags=["Admin: accounts"], dependencies=[login_required])


@router.post("/signup", status_code=201, responses=documented(examples.SESSION, 409, 429, status=201))
def sign_up(body: SignUp) -> Session:
    """Creates a user or business account and logs in. Answers 409 if the email is already used."""
    not_built("Sign-up")


@router.post("/login", responses=documented(examples.SESSION, 401, 429))
def log_in(body: LogIn) -> Session:
    """The same route serves the three interfaces. The role is in the answer."""
    not_built("Login")


@router.get("/me", dependencies=[login_required], responses=documented(examples.ACCOUNT, 401))
def get_current_account() -> CurrentAccount:
    not_built("The current account")


@admin_router.get("", responses=documented(examples.page(examples.ADMIN_ACCOUNT), 401, 403))
def list_accounts(
    paging: PagingQuery, role: Role | None = None, has_pending_request: bool | None = None
) -> Page[AdminAccount]:
    not_built("The list of accounts")


@admin_router.get("/{account_id}", responses=documented(examples.ADMIN_ACCOUNT_DETAILS, 401, 403, 404))
def get_account(account_id: uuid.UUID) -> AdminAccountDetails:
    not_built("Account details")
