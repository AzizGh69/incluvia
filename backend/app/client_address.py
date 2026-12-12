"""The address of the caller, used by the limits on logins and sign-ups.

Without a proxy, it is the address of the connection, and X-Forwarded-For is ignored: any caller can
write that header. Behind a hosting proxy every connection comes from the proxy, so all users would
share one limit. TRUSTED_PROXY_HOPS then says how many proxies add an address at the end of the header.
Only those last entries are believed. What the caller wrote before them is never read.
"""

from ipaddress import ip_address

from fastapi import Request

from app.config import settings


def client_address(request: Request) -> str:
    peer = request.client.host if request.client else "unknown"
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
