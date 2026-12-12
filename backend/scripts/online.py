"""Runs the API for the internet from this computer, behind a Cloudflare tunnel (docs/HOSTING.md, option D).

    python scripts/online.py setup     once: a separate database with the sample data, and random passwords
    python scripts/online.py serve     starts the API on http://127.0.0.1:8020
    python scripts/online.py tunnel    in another terminal: gives the API a temporary https address

Everything secret goes to backend/.env.online, which Git ignores. It is never displayed: open the file to read the
password of the sample accounts. The AI keys still come from .env (or ENV_FILE).
"""

import os
import secrets
import subprocess
import sys
from pathlib import Path

BACKEND = Path(__file__).resolve().parent.parent
FILE = BACKEND / ".env.online"
PORT = "8020"
CONTAINER = "dauphine-ey-database-1"
NAME = "dauphine_online"  # Of the database, and of the only user that can open it.


def saved() -> dict[str, str]:
    lines = FILE.read_text(encoding="utf-8").splitlines() if FILE.exists() else []
    return dict(line.split("=", 1) for line in lines if "=" in line and not line.startswith("#"))


def sql(text: str, database: str = "postgres") -> str:
    """Runs as the administrator of the database. Sent on standard input, so that no password is in a command."""
    command = ["docker", "exec", "-i", CONTAINER, "psql", "-U", "dauphine", "-d", database, "-v", "ON_ERROR_STOP=1", "-At"]
    done = subprocess.run(command, input=text, capture_output=True, text=True)
    if done.returncode:
        sys.exit("The database refused a step of the setup. Is Docker running?")
    return done.stdout


def python(*arguments: str, **more: str) -> None:
    subprocess.run([sys.executable, *arguments], cwd=BACKEND, env=os.environ | saved() | more, check=True)


def setup() -> None:
    if FILE.exists():
        sys.exit(f"{FILE.name} already exists. To start again, delete it and the database '{NAME}'.")
    password = secrets.token_urlsafe(32)
    sql(f"CREATE ROLE {NAME} LOGIN PASSWORD '{password}' NOSUPERUSER NOCREATEDB NOCREATEROLE;")
    sql(f"CREATE DATABASE {NAME} OWNER {NAME};")
    sql(f"REVOKE CONNECT ON DATABASE {NAME} FROM PUBLIC;")
    # By default, any user can open any database. The development ones must stay closed to the online API.
    others = sql("SELECT datname FROM pg_database WHERE datname LIKE 'dauphine%'").split()
    sql("".join(f"REVOKE CONNECT ON DATABASE {name} FROM PUBLIC;" for name in others if name != NAME))
    # Only an administrator can add these. The migration then finds them.
    sql("CREATE EXTENSION IF NOT EXISTS postgis; CREATE EXTENSION IF NOT EXISTS vector;", NAME)
    values = {
        "ENVIRONMENT": "online",
        "DATABASE_URL": f"postgresql://{NAME}:{password}@127.0.0.1:5434/{NAME}",
        "JWT_SECRET": secrets.token_urlsafe(48),
        # The addresses of the three apps. Change them here, then start the API again.
        "CORS_ORIGINS": "http://localhost:5190,http://localhost:5191,http://localhost:5192",
        "TRUSTED_PROXY_HOPS": "1",
        "IMAGE_FOLDER": str(BACKEND / "data" / "images-online"),
        "IMAGE_FOLDER_IS_KEPT": "true",
        "SAMPLE_PASSWORD": secrets.token_urlsafe(12),
    }
    FILE.write_text("".join(f"{key}={value}\n" for key, value in values.items()), encoding="utf-8")
    python("-m", "alembic", "upgrade", "head")
    python("-m", "app.ontology.load")
    python("-c", "import os; from app.database import SessionLocal; from app.sample.load import load_sample\n"
                 "with SessionLocal() as s: print(load_sample(s, password=os.environ['SAMPLE_PASSWORD'], allow_non_local=True))")
    python("-m", "app.ai.search")


def serve() -> None:
    if not FILE.exists():
        sys.exit("Run the setup first: python scripts/online.py setup")
    # Only this computer can reach the port: the internet comes through the tunnel.
    python("-m", "uvicorn", "app.main:app", "--host", "127.0.0.1", "--port", PORT, "--no-proxy-headers")


def tunnel() -> None:
    # An empty settings file: without it, cloudflared would use those of another tunnel of this computer.
    empty = BACKEND / "data" / "tunnel.yml"
    empty.parent.mkdir(exist_ok=True)
    empty.write_text("# Empty on purpose: see scripts/online.py\n", encoding="utf-8")
    subprocess.run(["cloudflared", "tunnel", "--config", str(empty), "--url", f"http://127.0.0.1:{PORT}"], check=False)


if __name__ == "__main__":
    commands = {"setup": setup, "serve": serve, "tunnel": tunnel}
    if len(sys.argv) != 2 or sys.argv[1] not in commands:
        sys.exit(__doc__)
    try:
        commands[sys.argv[1]]()
    except KeyboardInterrupt:
        pass
