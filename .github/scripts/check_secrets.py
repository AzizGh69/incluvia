"""Fails if a .env file is committed, or if a file seems to contain an API key or a private key.

Run from anywhere in the repository: python .github/scripts/check_secrets.py
It reads the files Git tracks, not the history. It prints where a problem is, never the value itself.
"""

import re
import subprocess
import sys
from pathlib import Path, PurePosixPath

# The only settings file that may be committed. It holds no secret.
ALLOWED_ENV_FILES = {".env.example"}

# Keys recognised by their own shape.
KEY_SHAPES = {
    "Google API key": r"AIza[0-9A-Za-z_\-]{35}",
    "Google authorization key": r"\bAQ\.[0-9A-Za-z_\-]{40,}",
    "Groq API key": r"\bgsk_[0-9A-Za-z]{40,}",
    "OpenAI or Anthropic API key": r"\bsk-(?:proj-|ant-|svcacct-)?[0-9A-Za-z_\-]{32,}",
    "GitHub token": r"\b(?:gh[pousr]_[0-9A-Za-z]{36,}|github_pat_[0-9A-Za-z_]{60,})",
    "AWS access key": r"\b(?:AKIA|ASIA)[0-9A-Z]{16}\b",
    "Slack token": r"\bxox[abprs]-[0-9A-Za-z\-]{20,}",
    "Stripe live key": r"\b[rs]k_live_[0-9A-Za-z]{20,}",
    "private key": r"-----BEGIN (?:[A-Z]+ )*PRIVATE KEY-----",
}

# A long value written next to a name such as GROQ_API_KEY or JWT_SECRET, whatever its shape.
# It must mix letters and digits, so that sentences and variable names do not count.
NAMED_VALUE = re.compile(
    r"(?:API_?KEY|APIKEY|ApiKEy|SECRET|TOKEN|PASSWORD)[\"']?\s*[=:]\s*[\"']?"
    r"(?=[0-9A-Za-z_\-+/]*[0-9])(?=[0-9A-Za-z_\-+/]*[A-Za-z])[0-9A-Za-z_\-+/]{24,}",
    re.IGNORECASE,
)

PATTERNS = {name: re.compile(shape) for name, shape in KEY_SHAPES.items()}
PATTERNS["value of a key, secret, token or password"] = NAMED_VALUE


def is_env_file(path: str) -> bool:
    name = PurePosixPath(path).name.lower()
    if name in ALLOWED_ENV_FILES:
        return False
    return name == ".env" or name.startswith(".env.") or name.endswith(".env")


def find_keys(text: str) -> list[tuple[int, str]]:
    """The line number and kind of each likely key. The value is not returned."""
    return [
        (number, kind)
        for number, line in enumerate(text.splitlines(), start=1)
        for kind, pattern in PATTERNS.items()
        if pattern.search(line)
    ]


def check(root: Path, paths: list[str]) -> list[str]:
    problems = []
    for path in paths:
        if is_env_file(path):
            # Not opened: the file is a problem whatever it contains.
            problems.append(f"{path}: a .env file must not be committed")
            continue
        file = root / path
        if not file.is_file():
            continue
        text = file.read_bytes().decode("utf-8", errors="ignore")
        problems += [f"{path}:{number}: looks like a {kind}" for number, kind in find_keys(text)]
    return problems


def main() -> int:
    root = Path(
        subprocess.run(["git", "rev-parse", "--show-toplevel"], capture_output=True, text=True, check=True).stdout.strip()
    )
    tracked = subprocess.run(["git", "ls-files", "-z"], cwd=root, capture_output=True, check=True).stdout
    paths = [path for path in tracked.decode("utf-8").split("\0") if path]
    problems = check(root, paths)
    for problem in problems:
        print(problem)
    if problems:
        print(
            f"\n{len(problems)} problem(s). Remove the file or the value. A key that was pushed must be replaced, "
            "because it stays in the Git history."
        )
        return 1
    print(f"Checked {len(paths)} files: no .env file and no likely key.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
