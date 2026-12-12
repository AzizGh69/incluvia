"""Creates an admin account on this computer: python -m app.create_admin --email you@example.com --name "Your name"

The password is typed twice and not displayed. There is no route that creates an admin.
"""

import argparse
import getpass
import sys

from pydantic import EmailStr, TypeAdapter, ValidationError
from sqlalchemy.orm import Session

from app.accounts.models import Account
from app.accounts.routes import find_by_email
from app.database import SessionLocal
from app.enums import Role
from app.security import hash_password

MIN_PASSWORD_LENGTH = 8


def create_admin(session: Session, email: str, password: str, display_name: str) -> Account:
    email = str(TypeAdapter(EmailStr).validate_python(email)).lower()
    if len(password) < MIN_PASSWORD_LENGTH:
        raise ValueError(f"The password needs at least {MIN_PASSWORD_LENGTH} characters.")
    if find_by_email(session, email):
        raise ValueError("An account already uses this email.")
    account = Account(email=email, password_hash=hash_password(password), role=Role.ADMIN, display_name=display_name)
    session.add(account)
    session.commit()
    return account


def main() -> None:
    parser = argparse.ArgumentParser(description="Create an admin account.")
    parser.add_argument("--email", required=True)
    parser.add_argument("--name", required=True, help="Name shown in the admin space.")
    arguments = parser.parse_args()
    password = getpass.getpass("Password: ")
    if password != getpass.getpass("Password again: "):
        sys.exit("The two passwords differ.")
    try:
        with SessionLocal() as session:
            create_admin(session, arguments.email, password, arguments.name)
    except (ValueError, ValidationError) as error:
        sys.exit(str(error))
    print("Admin account created.")


if __name__ == "__main__":
    main()
