"""Passwords, login tokens, and the checks of who is calling a route."""

import secrets
import uuid
from datetime import UTC, datetime, timedelta
from typing import Annotated

import jwt
from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError
from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.accounts.models import Account
from app.config import settings
from app.database import get_session
from app.enums import Role
from app.errors import ApiError

_hasher = PasswordHasher()  # Argon2id
# Checked when the email is unknown, so that an unknown email takes as long as a wrong password.
_DUMMY_HASH = _hasher.hash("not-a-real-password")

ALGORITHM = "HS256"
bearer = HTTPBearer(auto_error=False, scheme_name="Login token")


def hash_password(password: str) -> str:
    return _hasher.hash(password)


def check_password(password: str, password_hash: str | None) -> bool:
    try:
        return _hasher.verify(password_hash or _DUMMY_HASH, password) and password_hash is not None
    except (VerificationError, InvalidHashError):
        return False


def generate_password() -> str:
    """Easy to read aloud or copy by hand: no letter or digit that looks like another one. About 79 bits."""
    letters = "abcdefghjkmnpqrstuvwxyz23456789"
    return "-".join("".join(secrets.choice(letters) for _ in range(4)) for _ in range(4))


def create_token(account: Account) -> str:
    now = datetime.now(UTC)
    claims = {"sub": str(account.id), "iat": now, "exp": now + timedelta(minutes=settings.access_token_minutes)}
    return jwt.encode(claims, settings.signing_secret, algorithm=ALGORITHM)


def _account_from(token: str, session: Session) -> Account | None:
    try:
        claims = jwt.decode(
            token, settings.signing_secret, algorithms=[ALGORITHM], options={"require": ["exp", "sub"]}
        )
        return session.get(Account, uuid.UUID(claims["sub"]))
    except (jwt.InvalidTokenError, ValueError):
        return None


def current_account(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer)],
    session: Annotated[Session, Depends(get_session)],
) -> Account:
    """The logged-in account. The role is read from the database, not from the token."""
    account = _account_from(credentials.credentials, session) if credentials else None
    if account is None:
        raise ApiError(401, "not_logged_in", "Log in to use this route.")
    return account


def require_role(*roles: Role):
    def check(account: Annotated[Account, Depends(current_account)]) -> Account:
        if account.role not in roles:
            raise ApiError(403, "forbidden", "This account cannot use this route.")
        return account

    return check


# Put one of these in `dependencies=[...]` of a router or a route. The route can still read the
# account with `Depends(current_account)`: it is only looked up once per request.
any_login = Depends(current_account)
user_only = Depends(require_role(Role.USER))
business_only = Depends(require_role(Role.BUSINESS))
association_only = Depends(require_role(Role.ASSOCIATION))
admin_only = Depends(require_role(Role.ADMIN))

