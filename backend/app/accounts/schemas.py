import uuid
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, SecretStr

from app.enums import Language, RequestStatus, Role
from app.schemas import EstablishmentName


class SignUp(BaseModel):
    model_config = ConfigDict(
        json_schema_extra={
            "examples": [
                {
                    "email": "cafe@example.com",
                    "password": "a-long-password",
                    "display_name": "Café Exemple",
                    "role": "business",
                    "language": "fr",
                }
            ]
        }
    )

    email: EmailStr
    password: SecretStr = Field(min_length=8, max_length=128)
    display_name: str = Field(min_length=1, max_length=120, description="Shown next to the person's reviews.")
    role: Literal[Role.USER, Role.BUSINESS] = Field(description="Admin accounts cannot be created here.")
    language: Language = Language.FRENCH


class LogIn(BaseModel):
    model_config = ConfigDict(
        json_schema_extra={"examples": [{"email": "cafe@example.com", "password": "a-long-password"}]}
    )

    email: EmailStr
    password: SecretStr


class CurrentAccount(BaseModel):
    id: uuid.UUID
    email: EmailStr
    display_name: str
    role: Role
    language: Language


class Session(BaseModel):
    access_token: str = Field(description="Send it as `Authorization: Bearer <token>`.")
    token_type: Literal["bearer"]
    account: CurrentAccount


class AdminAccount(CurrentAccount):
    created_at: datetime
    establishment_count: int
    pending_request_count: int


class NewAssociationAccount(BaseModel):
    """For one member of an association. The API chooses the password."""

    model_config = ConfigDict(
        json_schema_extra={"examples": [{"email": "membre@example.com", "display_name": "Membre Exemple"}]}
    )

    email: EmailStr
    display_name: str = Field(min_length=1, max_length=120)
    language: Language = Language.FRENCH


class AccountWithPassword(BaseModel):
    account: CurrentAccount
    password: str = Field(description="Shown this one time. Only its hash is kept.")


class AdminAccountEstablishment(EstablishmentName):
    visible_on_map: bool
    latest_request_status: RequestStatus


class AdminAccountDetails(AdminAccount):
    establishments: list[AdminAccountEstablishment]
