"""What a hosted API must refuse, and the address it counts behind a proxy."""

import pytest
from pydantic import SecretStr, ValidationError
from starlette.requests import Request

from app.client_address import client_address
from app.config import Settings, settings

PRODUCTION = {
    "environment": "production",
    "jwt_secret": "s" * 40,
    "cors_origins": "https://app.example.org,https://admin.example.org",
    "database_url": "postgresql://api:not-the-local-one@db.example.org/api?sslmode=require",
}
LOCAL_DATABASE = "postgresql+psycopg://dauphine:dauphine@127.0.0.1:5434/dauphine_ey"


def production(**changes):
    return Settings(_env_file=None, **{**PRODUCTION, **changes})


@pytest.mark.parametrize(
    "changes",
    [
        {"cors_origins": ""},
        {"cors_origins": " , "},
        {"cors_origins": "*"},
        {"cors_origins": "https://app.example.org,*"},
        {"cors_origins": "https://*.example.org"},
        {"database_url": LOCAL_DATABASE},
        {"database_url": "postgresql://api@db.example.org/api"},
    ],
)
def test_production_refuses_weak_settings(changes):
    with pytest.raises(ValidationError):
        production(**changes)


def test_the_image_storage_needs_its_keys():
    with pytest.raises(ValidationError, match="S3_ACCESS_KEY"):
        production(s3_bucket="images", s3_access_key="key")
    assert production(s3_bucket="images", s3_access_key="key", s3_secret_key="secret").s3_bucket == "images"


def test_production_needs_web_origins_set_explicitly(monkeypatch):
    monkeypatch.delenv("CORS_ORIGINS", raising=False)
    values = {name: value for name, value in PRODUCTION.items() if name != "cors_origins"}
    with pytest.raises(ValidationError, match="CORS_ORIGINS"):
        Settings(_env_file=None, **values)


def test_a_startup_error_does_not_print_the_secrets():
    with pytest.raises(ValidationError) as error:
        production(cors_origins="*", database_url="postgresql://api:visible-password@db.example.org/api")
    assert "visible-password" not in str(error.value) and "s" * 40 not in str(error.value)


@pytest.mark.parametrize("scheme", ["postgres", "postgresql", "postgresql+psycopg"])
def test_the_address_given_by_a_host_uses_the_installed_driver(scheme):
    url = production(database_url=f"{scheme}://api:not-the-local-one@db.example.org/api").database_url
    assert url == "postgresql+psycopg://api:not-the-local-one@db.example.org/api"


def request_from(peer, *forwarded):
    headers = [(b"x-forwarded-for", value.encode()) for value in forwarded]
    return Request({"type": "http", "headers": headers, "client": (peer, 1234)})


@pytest.mark.parametrize(
    "hops, forwarded, expected",
    [
        (0, ["203.0.113.9"], "10.0.0.1"),  # Safe by default: the header is ignored.
        (1, ["203.0.113.9"], "203.0.113.9"),
        (1, ["1.1.1.1, 203.0.113.9"], "203.0.113.9"),  # The first entry is the caller's invention.
        (1, ["1.1.1.1", "203.0.113.9"], "203.0.113.9"),  # The same in two headers.
        (2, ["1.1.1.1, 203.0.113.9, 10.0.0.7"], "203.0.113.9"),
        (1, ["2001:DB8::1"], "2001:db8::1"),
        (1, [], "10.0.0.1"),
        (2, ["203.0.113.9"], "10.0.0.1"),
        (1, ["not-an-address"], "10.0.0.1"),
    ],
)
def test_client_address(monkeypatch, hops, forwarded, expected):
    monkeypatch.setattr(settings, "trusted_proxy_hops", hops)
    assert client_address(request_from("10.0.0.1", *forwarded)) == expected


def test_the_header_is_ignored_by_default():
    assert Settings(_env_file=None).trusted_proxy_hops == 0


@pytest.mark.parametrize(
    ("key", "address", "expected"),
    [
        ("the-shared-key", "203.0.113.9", "203.0.113.9"),
        ("the-shared-key", "not-an-address", "10.0.0.1"),
        ("a-wrong-key", "203.0.113.9", "198.51.100.7"),
        ("", "203.0.113.9", "198.51.100.7"),
    ],
)
def test_only_our_sites_can_give_the_address_of_a_visitor(monkeypatch, key, address, expected):
    monkeypatch.setattr(settings, "trusted_proxy_hops", 1)
    monkeypatch.setattr(settings, "proxy_key", SecretStr("the-shared-key"))
    headers = {"x-forwarded-for": "198.51.100.7", "x-proxy-key": key, "x-client-address": address}
    scope = {"type": "http", "client": ("10.0.0.1", 1), "headers": [(k.encode(), v.encode()) for k, v in headers.items()]}
    assert client_address(Request(scope)) == expected


def fail_login(client, number, forwarded):
    return client.post(
        "/api/auth/login",
        json={"email": f"nobody-{number}@example.com", "password": "bad-password"},
        headers={"X-Forwarded-For": forwarded},
    ).status_code


def test_without_a_proxy_a_faked_address_does_not_avoid_the_limit(client):
    for number in range(30):
        assert fail_login(client, number, f"198.51.100.{number}") == 401
    assert fail_login(client, 30, "198.51.100.200") == 429


def test_behind_a_proxy_each_caller_has_its_own_limit(client, monkeypatch):
    monkeypatch.setattr(settings, "trusted_proxy_hops", 1)
    for number in range(30):
        # The caller invents a new first entry each time: the proxy still adds the real one.
        assert fail_login(client, number, f"198.51.100.{number}, 203.0.113.9") == 401
    assert fail_login(client, 30, "203.0.113.9") == 429
    assert fail_login(client, 31, "203.0.113.10") == 401
