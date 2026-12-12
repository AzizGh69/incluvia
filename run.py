"""Runs the whole project on your computer: database, sample data, API, the three apps and the landing page.

    python run.py            installs what is missing, then starts everything. Ctrl+C stops it
    python run.py --reset    same, and puts the sample places back as at the start
    python run.py --setup    installs and loads the data, without starting

Needs Python 3.12 or newer, Node.js 22 or newer, and Docker Desktop, started. Can be run again safely.
"""

import argparse
import hashlib
import os
import shutil
import socket
import subprocess
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent
BACKEND = ROOT / "backend"
VENV = BACKEND / ".venv"
PYTHON = VENV / ("Scripts/python.exe" if os.name == "nt" else "bin/python")
API = "http://localhost:8000"
APPS = {"user": 5180, "admin": 5174, "business": 5182, "landing": 5183}


def step(text: str) -> None:
    print(f"\n> {text}", flush=True)


def run(*command: object, cwd: Path = BACKEND, needed: bool = True) -> bool:
    done = subprocess.run([str(part) for part in command], cwd=cwd)
    if done.returncode and needed:
        sys.exit(f"\nThis step failed: {' '.join(str(part) for part in command)}")
    return done.returncode == 0


def tool(name: str, where: str) -> str:
    return shutil.which(name) or sys.exit(f"{name} is missing. Install it from {where}, then open a new terminal.")


def changed(stamp: Path, *sources: Path) -> bool:
    """True when the files that list the packages are not the ones of the last installation."""
    text = hashlib.sha256(b"".join(source.read_bytes() for source in sources)).hexdigest()
    if stamp.exists() and stamp.read_text() == text:
        return False
    stamp.with_suffix(".new").write_text(text)
    return True


def installed(stamp: Path) -> None:
    stamp.with_suffix(".new").replace(stamp)


def setup(reset: bool) -> None:
    if sys.version_info < (3, 12):
        sys.exit("Python 3.12 or newer is needed.")
    npm, docker = tool("npm", "https://nodejs.org"), tool("docker", "https://www.docker.com/products/docker-desktop")
    if subprocess.run([docker, "info"], capture_output=True).returncode:
        sys.exit("Docker Desktop is not running. Start it, wait until it is ready, then try again.")

    if not PYTHON.exists():
        step("Creating the Python environment")
        run(sys.executable, "-m", "venv", VENV)
    stamp = VENV / "packages.stamp"
    if changed(stamp, BACKEND / "requirements.txt", BACKEND / "requirements-dev.txt"):
        step("Installing the packages of the API")
        run(PYTHON, "-m", "pip", "install", "--quiet", "-r", "requirements-dev.txt")
        installed(stamp)
    modules = ROOT / "node_modules"
    modules.mkdir(exist_ok=True)
    stamp = modules / ".packages.stamp"
    if changed(stamp, ROOT / "package-lock.json"):
        step("Installing the packages of the apps")
        run(npm, "install", "--no-audit", "--no-fund", cwd=ROOT)
        installed(stamp)

    if not (BACKEND / ".env").exists():
        shutil.copy(BACKEND / ".env.example", BACKEND / ".env")
        print("\nbackend/.env was created. Without an AI key in it, everything works except the AI.")

    step("Starting the database (the first time takes a few minutes)")
    run(docker, "compose", "up", "-d", "--wait")
    step("Tables and data")
    run(PYTHON, "-m", "alembic", "upgrade", "head")
    run(PYTHON, "-m", "app.ontology.load")
    run(PYTHON, "-m", "app.sample.load", "--easy-logins", *([] if reset else ["--if-missing"]))
    step("Search of the assistant (needs an AI key)")
    if not run(PYTHON, "-m", "app.ai.search", needed=False):
        print("Not filled. The assistant still works with a key, without this search.")


def start() -> None:
    for port in (8000, *APPS.values()):
        with socket.socket() as test:
            if test.connect_ex(("127.0.0.1", port)) == 0:
                sys.exit(f"\nPort {port} is already used. Stop the program that uses it, then try again.")
    node = tool("node", "https://nodejs.org")
    vite = ROOT / "node_modules" / "vite" / "bin" / "vite.js"
    web = os.environ | {"VITE_API_URL": API, "VITE_SHORT_LOGINS": "sample.example"}
    step("Starting the API, the three apps and the landing page")
    programs = [
        subprocess.Popen([str(PYTHON), "-m", "uvicorn", "app.main:app", "--port", "8000", "--log-level", "warning"], cwd=BACKEND)
    ]
    try:
        for app, port in APPS.items():
            command = [node, str(vite), "--port", str(port), "--strictPort", "--logLevel", "warn"]
            programs.append(subprocess.Popen(command, cwd=ROOT / "apps" / app, env=web))
        for _ in range(60):
            try:
                urllib.request.urlopen(f"{API}/api/health", timeout=2)
                break
            except (urllib.error.URLError, OSError):
                time.sleep(1)
        else:
            sys.exit("The API does not answer. Read the messages above.")
        print(f"""
Everything runs. The login and the password are the same word:

  Landing page   http://localhost:{APPS['landing']}
  User app       http://localhost:{APPS['user']}    user
  Admin app      http://localhost:{APPS['admin']}    admin, or association
  Business app   http://localhost:{APPS['business']}    business
  API            {API}/api/docs

Ctrl+C stops everything, except the database.
""", flush=True)
        while all(program.poll() is None for program in programs):
            time.sleep(1)
        sys.exit("One of the programs stopped. Read the messages above.")
    except KeyboardInterrupt:
        print("\nStopping.")
    finally:
        for program in programs:
            if program.poll() is None:
                program.terminate()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--reset", action="store_true", help="put the sample places back as at the start")
    parser.add_argument("--setup", action="store_true", help="install and load the data, without starting")
    arguments = parser.parse_args()
    setup(arguments.reset)
    if not arguments.setup:
        start()
