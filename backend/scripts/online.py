"""Puts the project online from this computer (docs/HOSTING.md, option D).

    python scripts/online.py setup      once: a separate database with the sample data, and random passwords
    python scripts/online.py logins     easy logins for a demo: user, business, association and admin
    python scripts/online.py keys       sends the AI keys of .env to Cloudflare, and uses them from there
    python scripts/online.py publish    builds the three apps and the landing page, and sends them to Cloudflare Pages
    python scripts/online.py start      starts the API and its tunnel, checks them, and restarts what stops
    python scripts/online.py health     says whether each part works, from this computer and from the internet

Everything secret goes to backend/.env.online, which Git ignores. It is never displayed: open the file to read the
password of the sample accounts. The AI keys come from Cloudflare after `keys`, and before that from .env (or ENV_FILE).
"""

import json
import os
import re
import secrets
import shutil
import subprocess
import sys
import threading
import time
from pathlib import Path

import httpx

BACKEND = Path(__file__).resolve().parent.parent
REPO = BACKEND.parent
DATA = BACKEND / "data"
FILE = BACKEND / ".env.online"
CONTAINER = "dauphine-ey-database-1"
NAME = "dauphine_online"  # Of the database, and of the only user that can open it.

API = "http://127.0.0.1:8020"
TUNNEL_STATE = "127.0.0.1:20299"
# App of this repository: name of its site, https://<name>.pages.dev.
# The landing page comes last: it replaces the map at that address, so the map must already be at its new one.
SITES = {"user": "incluvia-map", "admin": "incluvia-admin", "business": "incluvia-business", "landing": "incluvia"}
# Where the landing page leads.
LINKS = {f"VITE_{name}_URL": f"https://{SITES[app]}.pages.dev" for name, app in (("MAP", "user"), ("BUSINESS", "business"), ("ADMIN", "admin"))}
# Addresses of the map from the time it was where the landing page is now. Links to them still work.
OLD_LINKS = "".join(f"{path} {LINKS['VITE_MAP_URL']}{to} 302\n" for path, to in (("/place/*", "/place/:splat"), ("/login", "/login"), ("/signup", "/signup")))
SAMPLE_DOMAIN = "sample.example"
STORE = "incluvia-link"
WRANGLER = "wrangler@4.173.1"
# Holds the keys of the AI providers (online_ai.js). The names are those of .env.
RELAY = "incluvia-ai"
AI_KEYS = ("GeminiApiKEy", "dauph5", "dauph6", "Groq", "Groq2", "Groq3")
CHECK_EVERY = 10  # Seconds.
SITES_LEARN = 150  # Seconds before the sites surely use a new address: they keep the old one for a while.


def saved() -> dict[str, str]:
    lines = FILE.read_text(encoding="utf-8").splitlines() if FILE.exists() else []
    return dict(line.split("=", 1) for line in lines if "=" in line and not line.startswith("#"))


def save(values: dict[str, str]) -> None:
    FILE.write_text("".join(f"{key}={value}\n" for key, value in values.items()), encoding="utf-8")


def ready_file() -> None:
    if not FILE.exists():
        sys.exit("Run the setup first: python scripts/online.py setup")
    values = saved()
    values.setdefault("PROXY_KEY", secrets.token_urlsafe(48))
    values["CORS_ORIGINS"] = ",".join(f"https://{site}.pages.dev" for site in SITES.values())
    save(values)


def say(text: str) -> None:
    print(time.strftime("%H:%M:%S"), text, flush=True)


# The database


def sql(text: str, database: str = "postgres") -> str:
    """Runs as the administrator of the database. Sent on standard input, so that no password is in a command."""
    command = ["docker", "exec", "-i", CONTAINER, "psql", "-U", "dauphine", "-d", database, "-v", "ON_ERROR_STOP=1", "-At"]
    done = subprocess.run(command, input=text, capture_output=True, text=True)
    if done.returncode:
        sys.exit("The database refused a step of the setup. Is Docker running?")
    return done.stdout


def python(*arguments: str) -> None:
    subprocess.run([sys.executable, *arguments], cwd=BACKEND, env=os.environ | saved(), check=True)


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
    save({
        "ENVIRONMENT": "online",
        "DATABASE_URL": f"postgresql://{NAME}:{password}@127.0.0.1:5434/{NAME}",
        "JWT_SECRET": secrets.token_urlsafe(48),
        "TRUSTED_PROXY_HOPS": "1",
        "IMAGE_FOLDER": str(DATA / "images-online"),
        "IMAGE_FOLDER_IS_KEPT": "true",
        "SAMPLE_PASSWORD": secrets.token_urlsafe(12),
    })
    ready_file()
    python("-m", "alembic", "upgrade", "head")
    python("-m", "app.ontology.load")
    python("-c", "import os; from app.database import SessionLocal; from app.sample.load import load_sample\n"
                 "with SessionLocal() as s: print(load_sample(s, password=os.environ['SAMPLE_PASSWORD'], allow_non_local=True))")
    python("-m", "app.ai.search")


def logins() -> None:
    """The password of each account is its name. Anyone can guess it: only for sample data, and for a short time."""
    python("-c", "from app.database import SessionLocal; from app.sample.load import set_easy_logins\n"
                 "with SessionLocal() as s: set_easy_logins(s, allow_non_local=True)")
    say("Accounts user, business, association and admin: ready")


# Cloudflare


def wrangler(*arguments: str, folder: Path = DATA, typed: str | None = None) -> str:
    """The tool of Cloudflare, with the account this computer is signed in to (`npx wrangler login`)."""
    npx = shutil.which("npx") or sys.exit("Node.js is needed.")
    done = subprocess.run(
        [npx, "--yes", WRANGLER, *arguments], cwd=folder, capture_output=True, input=typed, text=True, encoding="utf-8",
        env=os.environ | {"WRANGLER_HIDE_BANNER": "true", "CI": "1"},
    )
    if done.returncode:
        raise RuntimeError(f"Cloudflare refused '{arguments[0]} {arguments[1]}': {(done.stderr or '')[-600:]}")
    return done.stdout or ""


def store_id() -> str:
    def find() -> str | None:
        text = wrangler("kv", "namespace", "list")
        return next((item["id"] for item in json.loads(text[text.index("[") :]) if item["title"] == STORE), None)

    found = find()
    if not found:
        wrangler("kv", "namespace", "create", STORE)
        found = find()
    return found or sys.exit("The store was not created.")


def publish_address(url: str) -> None:
    """Tells the sites where the tunnel is now. They read it again after a minute at most."""
    path = DATA / "link.json"
    path.write_text(json.dumps({"url": url, "key": saved()["PROXY_KEY"]}), encoding="utf-8")
    try:
        wrangler("kv", "key", "put", "backend", "--path", str(path), "--namespace-id", store_id(), "--remote")
    finally:
        path.unlink()


def deploy(site: str, folder: Path, toml: str = "") -> None:
    (folder / "wrangler.toml").write_text(
        f'name = "{site}"\npages_build_output_dir = "dist"\ncompatibility_date = "2026-12-01"\n{toml}', encoding="utf-8"
    )
    if not re.search(rf"\b{site}\b(?!-)", wrangler("pages", "project", "list")):
        wrangler("pages", "project", "create", site, "--production-branch", "main", folder=folder)
    wrangler("pages", "deploy", "--branch", "main", "--commit-dirty=true", folder=folder)


def relay_folder() -> Path:
    folder = DATA / "pages" / RELAY
    (folder / "dist").mkdir(parents=True, exist_ok=True)
    (folder / "dist" / "index.html").write_text("<!doctype html><title>Incluvia</title>", encoding="utf-8")
    (folder / "functions" / "ai").mkdir(parents=True, exist_ok=True)
    shutil.copy(Path(__file__).with_name("online_ai.js"), folder / "functions" / "ai" / "[[path]].js")
    return folder


def keys() -> None:
    """Run by the owner of the keys. They go from .env to Cloudflare without being displayed or written elsewhere."""
    from dotenv import dotenv_values

    ready_file()
    DATA.mkdir(exist_ok=True)
    source = Path(os.environ.get("ENV_FILE") or BACKEND / ".env")
    found = {name: (dotenv_values(source).get(name) or "").strip() for name in AI_KEYS}
    values = saved()
    values.setdefault("AI_RELAY_KEY", secrets.token_urlsafe(48))
    save(values)
    folder = relay_folder()
    deploy(RELAY, folder)
    for name, key in {"ACCESS_KEY": values["AI_RELAY_KEY"], **found}.items():
        if key:
            wrangler("pages", "secret", "put", name, "--project-name", RELAY, folder=folder, typed=key)
            say(f"{name}: sent")
        else:
            say(f"{name}: not in {source}, so not sent")
    deploy(RELAY, folder)  # A site reads its secrets when it is deployed.
    address = f"https://{RELAY}.pages.dev"
    for _ in range(12):
        time.sleep(5)
        try:
            answer = httpx.get(f"{address}/ai/keys", headers={"Authorization": f"Bearer {values['AI_RELAY_KEY']}"}, timeout=10)
        except httpx.HTTPError:
            continue
        if answer.status_code == 200:
            break
    else:
        sys.exit("The relay does not answer yet. Nothing changed for the API: run this again in a minute.")
    say(f"On Cloudflare: {', '.join(name for name, there in answer.json().items() if there) or 'no key'}")
    if not any(answer.json().values()):
        sys.exit("No key was sent, so the API keeps its own settings.")
    values["AI_RELAY_URL"] = address
    save(values)
    say("Done. Stop the API and start it again: it then uses the keys of Cloudflare.")


def publish() -> None:
    ready_file()
    DATA.mkdir(exist_ok=True)
    store = store_id()
    npm = shutil.which("npm") or sys.exit("Node.js is needed.")
    for app, site in SITES.items():
        say(f"{site}: build")
        # Each site calls its own address, and online_api.js passes the calls on.
        subprocess.run(
            [npm, "run", "build", "-w", f"@dauphine-ey/{app}"], cwd=REPO, check=True, stdout=subprocess.DEVNULL,
            env=os.environ | {"VITE_API_URL": f"https://{site}.pages.dev", "VITE_SHORT_LOGINS": SAMPLE_DOMAIN, **LINKS},
        )
        folder = DATA / "pages" / site
        shutil.rmtree(folder, ignore_errors=True)
        shutil.copytree(REPO / "apps" / app / "dist", folder / "dist")
        if app == "landing":
            (folder / "dist" / "_redirects").write_text(OLD_LINKS, encoding="utf-8")
        (folder / "functions" / "api").mkdir(parents=True)
        shutil.copy(Path(__file__).with_name("online_api.js"), folder / "functions" / "api" / "[[path]].js")
        deploy(site, folder, f'[[kv_namespaces]]\nbinding = "LINK"\nid = "{store}"\n')
        say(f"{site}: online at https://{site}.pages.dev")


# Running


def answers(url: str) -> bool:
    try:
        return httpx.get(url, timeout=10).status_code == 200
    except httpx.HTTPError:
        return False


class Running:
    def __init__(self) -> None:
        self.api: subprocess.Popen | None = None
        self.tunnel: subprocess.Popen | None = None
        self.url: str | None = None

    def start_api(self) -> None:
        stop(self.api)
        say("API: starting")
        # Only this computer can reach the port: the internet comes through the tunnel.
        command = [sys.executable, "-m", "uvicorn", "app.main:app", "--host", "127.0.0.1", "--port", API.rsplit(":", 1)[1],
                   "--no-proxy-headers", "--log-level", "warning"]
        self.api = subprocess.Popen(command, cwd=BACKEND, env=os.environ | saved())

    def start_tunnel(self) -> None:
        stop(self.tunnel)
        say("Tunnel: starting")
        self.url = None
        # An empty settings file: without it, cloudflared would use those of another tunnel of this computer.
        empty = DATA / "tunnel.yml"
        empty.write_text("# Empty on purpose: see scripts/online.py\n", encoding="utf-8")
        command = ["cloudflared", "tunnel", "--config", str(empty), "--metrics", TUNNEL_STATE, "--url", API]
        self.tunnel = subprocess.Popen(command, stderr=subprocess.PIPE, text=True, encoding="utf-8", errors="replace")
        threading.Thread(target=self.read_address, args=(self.tunnel,), daemon=True).start()

    def read_address(self, tunnel: subprocess.Popen) -> None:
        # Read until the end: a full pipe would stop the tunnel.
        for line in tunnel.stderr or ():
            found = re.search(r"https://(?!api\.)[a-z0-9-]+\.trycloudflare\.com", line)
            if found and not self.url:
                self.url = found[0]


def stop(process: subprocess.Popen | None) -> None:
    if process and process.poll() is None:
        process.terminate()
        process.wait(timeout=15)


def stay_awake() -> None:
    """While this runs, Windows does not sleep when nobody uses it. No setting is changed. A closed lid still sleeps."""
    if sys.platform == "win32":
        import ctypes

        ctypes.windll.kernel32.SetThreadExecutionState(0x80000000 | 0x00000001)


def start() -> None:
    ready_file()
    DATA.mkdir(exist_ok=True)
    if answers(f"{API}/api/health"):
        sys.exit("The API already runs. Stop it first.")
    stay_awake()
    running, published, published_at, well = Running(), None, 0.0, None
    failures = {"API": 0, "Tunnel": 0}
    try:
        running.start_api()
        running.start_tunnel()
        while True:
            time.sleep(5 if well is None else CHECK_EVERY)
            if running.url and running.url != published:
                try:
                    publish_address(running.url)
                    published, published_at = running.url, time.monotonic()
                    say("Tunnel: open, and the sites know its address")
                except (RuntimeError, ValueError) as error:
                    say(f"The sites do not know the address yet, trying again. {error}")
            state = {"API": answers(f"{API}/api/health"), "Tunnel": answers(f"http://{TUNNEL_STATE}/ready")}
            learning = time.monotonic() - published_at < SITES_LEARN
            if all(state.values()) and published == running.url:
                # As a visitor sees it. After the computer slept, a tunnel can look open and lead nowhere.
                state["Sites"] = answers(f"https://{SITES['user']}.pages.dev/api/health")
            for part, process, restart in (
                ("API", running.api, running.start_api), ("Tunnel", running.tunnel, running.start_tunnel)
            ):
                good = state[part] and (part == "API" or learning or state.get("Sites", True))
                failures[part] = 0 if good else failures[part] + 1
                # A program that stopped is started again at once. A short cut of the network repairs itself,
                # so wait before changing the address.
                if process.poll() is not None or failures[part] >= 6:
                    failures[part] = 0
                    restart()
            now = all(state.values()) and published == running.url
            if now != well and (now or well is not None):
                say("Everything works" if now else f"Problem: {', '.join(p for p, good in state.items() if not good) or 'address'}")
                well = now
    except KeyboardInterrupt:
        say("Stopping")
    finally:
        stop(running.tunnel)
        stop(running.api)


def health() -> None:
    checks = {"API": f"{API}/api/health", "Tunnel": f"http://{TUNNEL_STATE}/ready"}
    for site in SITES.values():
        checks[f"{site}.pages.dev"] = f"https://{site}.pages.dev/"
        checks[f"{site}.pages.dev to the API"] = f"https://{site}.pages.dev/api/health"
    results = {name: answers(url) for name, url in checks.items()}
    for name, good in results.items():
        print("OK     " if good else "PROBLEM", name)
    sys.exit(not all(results.values()))


if __name__ == "__main__":
    commands = {"setup": setup, "logins": logins, "keys": keys, "publish": publish, "start": start, "health": health}
    if len(sys.argv) != 2 or sys.argv[1] not in commands:
        sys.exit(__doc__)
    commands[sys.argv[1]]()
