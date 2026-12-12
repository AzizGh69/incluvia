import uuid
from datetime import date

from pydantic import BaseModel, ConfigDict, Field, model_validator


class PromoCodeFields(BaseModel):
    code: str = Field(min_length=1, max_length=40)
    description: str = Field(min_length=1, max_length=500)
    valid_from: date | None = None
    valid_until: date | None = None


class NewPromoCode(PromoCodeFields):
    model_config = ConfigDict(
        json_schema_extra={
            "examples": [
                {
                    "code": "BIENVENUE10",
                    "description": "10 % sur les boissons chaudes.",
                    "valid_from": "2026-12-15",
                    "valid_until": "2027-01-31",
                }
            ]
        }
    )

    @model_validator(mode="after")
    def dates_in_order(self) -> "NewPromoCode":
        if self.valid_from and self.valid_until and self.valid_until < self.valid_from:
            raise ValueError("valid_until must not be before valid_from.")
        return self


class PromoCode(PromoCodeFields):
    id: uuid.UUID
