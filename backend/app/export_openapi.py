"""Writes the API contract to backend/openapi.json: python -m app.export_openapi"""

import json

from app.config import BACKEND_DIR
from app.main import app

OPENAPI_FILE = BACKEND_DIR / "openapi.json"

if __name__ == "__main__":
    contract = json.dumps(app.openapi(), indent=2, ensure_ascii=False) + "\n"
    OPENAPI_FILE.write_text(contract, encoding="utf-8", newline="\n")
    print(f"Wrote {OPENAPI_FILE}")
