from typing import Any

from fastapi import FastAPI
from fastapi.routing import iter_route_contexts


def keep_null_fields_in_examples(app: FastAPI) -> None:
    """FastAPI removes fields that are null from the documented examples.

    The interfaces use these examples as fake data, so every field must stay.
    """
    build = app.openapi

    def openapi() -> dict[str, Any]:
        if app.openapi_schema is None:
            contract = build()
            for route in iter_route_contexts(app.routes):
                for method in route.methods or ():
                    operation = contract["paths"].get(route.path, {}).get(method.lower())
                    if operation:
                        _copy_examples(route.responses, operation["responses"])
        return app.openapi_schema

    app.openapi = openapi


def _copy_examples(source: dict, target: dict) -> None:
    for status, response in source.items():
        for media_type, content in response.get("content", {}).items():
            if "example" in content:
                target[str(status)]["content"][media_type]["example"] = content["example"]
