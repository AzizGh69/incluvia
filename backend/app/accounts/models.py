from sqlalchemy import Index, String, func
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base, Timestamps, UuidKey, text_enum
from app.enums import Language, Role


class Account(Timestamps, Base):
    __tablename__ = "accounts"

    id: Mapped[UuidKey]
    email: Mapped[str] = mapped_column(String(320))
    password_hash: Mapped[str] = mapped_column(String(255))
    role: Mapped[Role] = mapped_column(text_enum(Role, "role"))
    display_name: Mapped[str] = mapped_column(String(120))
    language: Mapped[Language] = mapped_column(text_enum(Language, "language"), server_default="fr")

    # One account per email, whatever the capital letters.
    __table_args__ = (Index("uq_accounts_email_lower", func.lower(email), unique=True),)
