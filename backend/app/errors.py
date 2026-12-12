"""One error format for the whole API, and the helper that documents each route."""

from typing import Any, NoReturn

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field
from starlette.exceptions import HTTPException


class FieldError(BaseModel):
    field: str
    message: str


class ErrorResponse(BaseModel):
    code: str = Field(description="Stable code the interface can test. Do not test the message.")
    message: str = Field(description="Explanation in English, for developers. Interfaces show their own text.")
    fields: list[FieldError] = Field(default=[], description="The invalid fields, when there are any.")


class ApiError(Exception):
    def __init__(self, status: int, code: str, message: str, fields: list[dict[str, str]] | None = None):
        self.status = status
        self.code = code
        self.message = message
        self.fields = fields


def not_built(feature: str) -> NoReturn:
    raise ApiError(501, "not_built", f"{feature} is not built yet. Use the documented example for now.")


# status: (description, code, message)
ERRORS = {
    401: ("Not logged in", "not_logged_in", "Log in to use this route."),
    403: ("Not allowed for this account", "forbidden", "This account cannot use this route."),
    404: ("Not found", "not_found", "No such item."),
    409: ("Not possible in the current state", "conflict", "The current status does not allow this."),
    413: ("File too large", "file_too_large", "The file is too large."),
    422: ("Invalid input", "invalid_input", "Some fields are invalid."),
    429: ("Too many requests", "too_many_requests", "Wait before trying again."),
    501: ("Not built yet", "not_built", "This route is not built yet. Use the documented example for now."),
    503: ("AI unavailable", "ai_unavailable", "The AI is not available. The rest of the app still works."),
}


def error_doc(status: int) -> dict[str, Any]:
    description, code, message = ERRORS[status]
    example = {"code": code, "message": message, "fields": []}
    return {
        "model": ErrorResponse,
        "description": description,
        "content": {"application/json": {"example": example}},
    }


def documented(example: Any, *errors: int, status: int = 200, built: bool = False) -> dict[int, Any]:
    """The `responses` of a route: an example answer and its possible errors.

    When a route gets its real logic, pass built=True to remove the 501 from the documentation.
    """
    if not built:
        errors = (*errors, 501)
    return {status: {"content": {"application/json": {"example": example}}}} | {
        error: error_doc(error) for error in errors
    }


def _answer(status: int, code: str, message: str, fields: list[dict[str, str]] | None = None) -> JSONResponse:
    return JSONResponse({"code": code, "message": message, "fields": fields or []}, status_code=status)


def add_error_handlers(app: FastAPI) -> None:
    @app.exception_handler(ApiError)
    def api_error(_: Request, error: ApiError) -> JSONResponse:
        return _answer(error.status, error.code, error.message, error.fields)

    @app.exception_handler(HTTPException)
    def http_error(_: Request, error: HTTPException) -> JSONResponse:
        code = ERRORS[error.status_code][1] if error.status_code in ERRORS else "http_error"
        return _answer(error.status_code, code, str(error.detail))

    @app.exception_handler(RequestValidationError)
    def invalid_input(_: Request, error: RequestValidationError) -> JSONResponse:
        # The value sent is left out, because it may be a password.
        fields = [
            {"field": ".".join(str(part) for part in item["loc"][1:]), "message": item["msg"]}
            for item in error.errors()
        ]
        return _answer(422, ERRORS[422][1], ERRORS[422][2], fields)
