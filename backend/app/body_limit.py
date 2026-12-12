"""Refuses a request body that is too large, before it is read into memory or on disk.

FastAPI reads a whole form before it checks the login, so without this anyone could send very large files.
"""

from starlette.datastructures import Headers
from starlette.exceptions import HTTPException
from starlette.responses import JSONResponse
from starlette.types import ASGIApp, Message, Receive, Scope, Send

TOO_LARGE = "The request is too large."


class BodyLimit:
    def __init__(self, app: ASGIApp, max_bytes: int):
        self.app = app
        self.max_bytes = max_bytes

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http":
            return await self.app(scope, receive, send)
        announced = Headers(scope=scope).get("content-length", "")
        if announced.isdecimal() and int(announced) > self.max_bytes:
            answer = JSONResponse({"code": "file_too_large", "message": TOO_LARGE, "fields": []}, status_code=413)
            return await answer(scope, receive, send)

        received = 0

        async def counted() -> Message:
            # A body sent in chunks does not announce its size.
            nonlocal received
            message = await receive()
            received += len(message.get("body", b""))
            if received > self.max_bytes:
                raise HTTPException(413, TOO_LARGE)
            return message

        await self.app(scope, counted, send)
