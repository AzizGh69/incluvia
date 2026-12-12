"""The ontology: need <- criterion -> allowed results. Evidence and scores are in app/audits."""

from sqlalchemy import ForeignKey, SmallInteger, String, Text, false, true
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base, text_enum
from app.enums import Language


class Name:
    """A name in one language. Adding a language adds rows, not columns."""

    language: Mapped[Language] = mapped_column(text_enum(Language, "language"), primary_key=True)
    name: Mapped[str] = mapped_column(String(120))
    needs_review: Mapped[bool] = mapped_column(server_default=true())


class NeedName(Name, Base):
    __tablename__ = "need_names"
    need_code: Mapped[str] = mapped_column(ForeignKey("needs.code", ondelete="CASCADE"), primary_key=True)


class CriterionName(Name, Base):
    __tablename__ = "criterion_names"
    criterion_code: Mapped[str] = mapped_column(
        ForeignKey("criteria.code", ondelete="CASCADE"), primary_key=True
    )


class ResultName(Name, Base):
    __tablename__ = "result_names"
    result_code: Mapped[str] = mapped_column(ForeignKey("results.code", ondelete="CASCADE"), primary_key=True)


class Need(Base):
    __tablename__ = "needs"

    code: Mapped[str] = mapped_column(String(40), primary_key=True)
    position: Mapped[int] = mapped_column(SmallInteger)
    names: Mapped[list[NeedName]] = relationship()


class Criterion(Base):
    __tablename__ = "criteria"

    code: Mapped[str] = mapped_column(String(40), primary_key=True)
    position: Mapped[int] = mapped_column(SmallInteger)
    # What to look at during the visit, in English. Used to guide the audit chatbot.
    auditor_note: Mapped[str] = mapped_column(Text)
    names: Mapped[list[CriterionName]] = relationship()
    needs: Mapped[list["CriterionNeed"]] = relationship()
    results: Mapped[list["CriterionResult"]] = relationship()


class Result(Base):
    __tablename__ = "results"

    code: Mapped[str] = mapped_column(String(40), primary_key=True)
    position: Mapped[int] = mapped_column(SmallInteger)
    names: Mapped[list[ResultName]] = relationship()


class CriterionNeed(Base):
    """Which needs a criterion counts towards. There are no weights (D-31)."""

    __tablename__ = "criterion_needs"

    criterion_code: Mapped[str] = mapped_column(
        ForeignKey("criteria.code", ondelete="CASCADE"), primary_key=True
    )
    need_code: Mapped[str] = mapped_column(ForeignKey("needs.code", ondelete="CASCADE"), primary_key=True)
    # False while the link is only proposed in CONTEXT.md section 5.1.
    is_confirmed: Mapped[bool] = mapped_column(server_default=false())


class CriterionResult(Base):
    """Which results can be recorded for a criterion."""

    __tablename__ = "criterion_results"

    criterion_code: Mapped[str] = mapped_column(
        ForeignKey("criteria.code", ondelete="CASCADE"), primary_key=True
    )
    result_code: Mapped[str] = mapped_column(ForeignKey("results.code", ondelete="CASCADE"), primary_key=True)
