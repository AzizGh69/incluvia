"""The secret check of the pull requests (.github/scripts/check_secrets.py)."""

import importlib.util

from app.config import BACKEND_DIR

SCRIPT = BACKEND_DIR.parent / ".github" / "scripts" / "check_secrets.py"
spec = importlib.util.spec_from_file_location("check_secrets", SCRIPT)
check_secrets = importlib.util.module_from_spec(spec)
spec.loader.exec_module(check_secrets)

# Invented values, built in two parts so that this file does not look like it holds a key.
FAKE_GOOGLE_KEY = "AIza" + "x1" * 17 + "x"
FAKE_NAMED_VALUE = "abc123" * 6


def test_env_files_are_refused_but_not_the_example(tmp_path):
    paths = [".env", "backend/.env", "apps/user/.env.local", "prod.env", "backend/.env.example"]
    problems = check_secrets.check(tmp_path, paths)
    assert [problem.split(":")[0] for problem in problems] == paths[:-1]


def test_likely_keys_are_reported_without_their_value(tmp_path):
    (tmp_path / "leak.py").write_text(
        f'first line\nkey = "{FAKE_GOOGLE_KEY}"\nJWT_SECRET={FAKE_NAMED_VALUE}\n', encoding="utf-8"
    )
    problems = check_secrets.check(tmp_path, ["leak.py"])
    assert [problem.split(" ")[0] for problem in problems] == ["leak.py:2:", "leak.py:3:"]
    assert not any(FAKE_GOOGLE_KEY in problem or FAKE_NAMED_VALUE in problem for problem in problems)


def test_names_and_sentences_are_not_keys():
    text = "\n".join(
        (
            "GeminiApiKEy=",
            "JWT_SECRET=",
            'LOCAL_JWT_SECRET = "local-development-secret-not-for-real-use"',
            "gemini_api_key = settings.gemini_api_key",
            'access_token="eyJ..."',
        )
    )
    assert check_secrets.find_keys(text) == []
