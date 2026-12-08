"""Keeping secrets safe at rest and in links: encrypting stored tokens, and signing short-lived values.

- `encrypt` / `decrypt`: tokens from other services (Google's refresh token) are stored encrypted, so a
  database dump alone can't act on a business's calendar. The key is TOKEN_ENCRYPTION_KEY, or one derived
  from JWT_SECRET.
- `sign` / `unsign`: a value that leaves us and comes back (the OAuth `state`) is signed and expires, so
  nobody can connect their calendar to another business.
"""

import base64
import hashlib
import hmac
import json
import time
from typing import Any

from cryptography.fernet import Fernet, InvalidToken

from app.core.config import get_settings


class SecretError(Exception):
    """A value couldn't be decrypted or verified: wrong key, tampered with, or expired."""


def _key(purpose: str) -> bytes:
    settings = get_settings()
    base = settings.token_encryption_key or settings.jwt_secret
    return hashlib.sha256(f"staffly:{purpose}:{base}".encode()).digest()


def _fernet() -> Fernet:
    return Fernet(base64.urlsafe_b64encode(_key("encrypt")))


def encrypt(text: str) -> str:
    return _fernet().encrypt(text.encode()).decode()


def decrypt(token: str) -> str:
    try:
        return _fernet().decrypt(token.encode()).decode()
    except InvalidToken:
        raise SecretError("The stored secret can't be read: the encryption key changed") from None


def _b64(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).decode().rstrip("=")


def _unb64(text: str) -> bytes:
    return base64.urlsafe_b64decode(text + "=" * (-len(text) % 4))


def sign(data: dict[str, Any], *, max_age: int) -> str:
    """`data` as a URL-safe string that `unsign` accepts for `max_age` seconds."""
    body = _b64(json.dumps({**data, "exp": int(time.time()) + max_age}, separators=(",", ":")).encode())
    mac = _b64(hmac.new(_key("sign"), body.encode(), hashlib.sha256).digest())
    return f"{body}.{mac}"


def unsign(value: str) -> dict[str, Any]:
    body, _, mac = value.partition(".")
    expected = _b64(hmac.new(_key("sign"), body.encode(), hashlib.sha256).digest())
    if not mac or not hmac.compare_digest(mac, expected):
        raise SecretError("The link isn't valid")
    data = json.loads(_unb64(body))
    if data.pop("exp", 0) < time.time():
        raise SecretError("The link has expired: try again")
    return data
