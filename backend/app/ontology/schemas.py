from pydantic import BaseModel, Field

from app.enums import CriterionCode, Language, NeedCode, ResultCode


class Name(BaseModel):
    text: str
    needs_review: bool = Field(description="True until a person has checked the translation.")


class OntologyItem(BaseModel):
    names: dict[Language, Name] = Field(
        description="By language. A language can be missing: fall back to French."
    )


class Need(OntologyItem):
    code: NeedCode


class Result(OntologyItem):
    code: ResultCode


class Criterion(OntologyItem):
    code: CriterionCode
    needs: list[NeedCode]
    results: list[ResultCode] = Field(description="The results that can be recorded for this criterion.")


class Ontology(BaseModel):
    needs: list[Need]
    criteria: list[Criterion]
    results: list[Result]
