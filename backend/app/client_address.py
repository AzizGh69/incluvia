"""The address of the caller, used by the limits on logins and sign-ups.

Without a proxy, it is the address of the connection, and X-Forwarded-For is ignored: any caller can
write that header. Behind a hosting proxy every connection comes from the proxy, so all users would
share one limit. TRUSTED_PROXY_HOPS then says how many proxies add an address at the end of the header.
Only those last entries are believed. What the caller wrote before them is never read.

Our sites on Cloudflare Pages call the API from a server of Cloudflare, the same for everyone. They send the
address of the visitor in X-Client-Address, with PROXY_KEY to prove that it comes from them.
"""

from hmac import compare_digest
from ipaddress import ip_address

from fastapi import Request

from app.config import settings


def client_address(request: Request) -> str:
    peer = request.client.host if request.client else "unknown"
    key = settings.proxy_key.get_secret_value() if settings.proxy_key else ""
    if key and compare_digest(request.headers.get("x-proxy-key", "").encode(), key.encode()):
        try:
            return str(ip_address(request.headers.get("x-client-address", "")))
        except ValueError:
            return peer
    hops = settings.trusted_proxy_hops
    if not hops:
        return peer
    forwarded = [
        entry.strip() for header in request.headers.getlist("x-forwarded-for") for entry in header.split(",")
    ]
    if len(forwarded) < hops:
        return peer
    try:
        return str(ip_address(forwarded[-hops]))
    except ValueError:
        return peer
