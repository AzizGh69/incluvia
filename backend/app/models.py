"""Imports every table, so that Alembic and SQLAlchemy know them all."""

from app.accounts.models import Account
from app.ai.models import DocumentChunk
from app.audits.models import Audit, AuditMessage, Evidence, Score
from app.database import Base
from app.establishments.models import Establishment
from app.insights.models import ChatRecord
from app.monitoring.models import Alert, AlertReview
from app.ontology.models import (
    Criterion,
    CriterionName,
    CriterionNeed,
    CriterionResult,
    Need,
    NeedName,
    Result,
    ResultName,
)
from app.promo_codes.models import PromoCode
from app.requests.models import Request
from app.reviews.models import Review, ReviewReport

__all__ = [
    "Account",
    "Alert",
    "AlertReview",
    "Audit",
    "AuditMessage",
    "Base",
    "ChatRecord",
    "Criterion",
    "CriterionName",
    "CriterionNeed",
    "CriterionResult",
    "DocumentChunk",
    "Establishment",
    "Evidence",
    "Need",
    "NeedName",
    "PromoCode",
    "Request",
    "Result",
    "ResultName",
    "Review",
    "ReviewReport",
    "Score",
]
