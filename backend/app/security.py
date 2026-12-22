from __future__ import annotations

import hashlib
import hmac
import json
import logging
import secrets
from dataclasses import dataclass
from datetime import UTC, datetime, timedelta

import jwt
from fastapi import Depends, HTTPException, Request, status
from sqlalchemy.orm import Session

from app.config import Settings, get_settings
from app.db import get_db
from app.models import StaffRole

logger = logging.getLogger("gativana")

ROLE_RANK = {"viewer": 1, "coordinator": 2, "owner": 3}


def hash_password(password: str) -> str:
    salt = secrets.token_hex(16)
    derived = hashlib.scrypt(password.encode("utf-8"), salt=salt.encode("utf-8"), n=2**14, r=8, p=1)
    return f"scrypt${salt}${derived.hex()}"


def verify_password(password: str, stored_hash: str | None) -> bool:
    if not stored_hash or not stored_hash.startswith("scrypt$"):
        return False
    parts = stored_hash.split("$")
    if len(parts) != 3:
        return False
    _, salt, expected_hex = parts
    derived = hashlib.scrypt(password.encode("utf-8"), salt=salt.encode("utf-8"), n=2**14, r=8, p=1)
    return hmac.compare_digest(derived.hex(), expected_hex)


def generate_reference() -> str:
    date_part = datetime.now(UTC).strftime("%y%m%d")
    alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
    token = "".join(secrets.choice(alphabet) for _ in range(5))
    return f"GM-{date_part}-{token}"


def issue_local_token(staff: StaffRole, settings: Settings) -> str:
    now = datetime.now(UTC)
    payload = {
        "sub": staff.auth_user_id,
        "email": staff.email,
        "role": staff.role,
        "iat": int(now.timestamp()),
        "exp": int((now + timedelta(seconds=settings.session_ttl_seconds)).timestamp()),
    }
    return jwt.encode(payload, settings.local_jwt_secret, algorithm="HS256")


@dataclass(frozen=True)
class AuthenticatedStaff:
    auth_user_id: str
    email: str
    display_name: str
    role: str


_jwks_client: jwt.PyJWKClient | None = None


def _get_jwks_client(supabase_url: str) -> jwt.PyJWKClient:
    global _jwks_client
    if _jwks_client is None:
        jwks_url = f"{supabase_url.rstrip('/')}/auth/v1/.well-known/jwks.json"
        _jwks_client = jwt.PyJWKClient(jwks_url)
    return _jwks_client


def _extract_token(request: Request, settings: Settings) -> str | None:
    auth_header = request.headers.get("authorization", "")
    if auth_header.lower().startswith("bearer "):
        return auth_header[7:].strip() or None
    cookie_token = request.cookies.get(settings.session_cookie_name)
    return cookie_token.strip() if cookie_token else None


def verify_csrf_origin(request: Request, settings: Settings) -> None:
    """Enforce strict Origin check for cookie-authenticated mutating requests."""
    if request.method in {"GET", "HEAD", "OPTIONS"}:
        return
    if request.headers.get("authorization", "").lower().startswith("bearer "):
        return
    if settings.session_cookie_name not in request.cookies:
        return
    origin = request.headers.get("origin")
    if not origin:
        # Reject cookie mutations missing Origin in production
        if settings.is_production:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Missing Origin header")
        return
    normalized = origin.rstrip("/")
    if normalized not in settings.cors_origins:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Origin not allowed")


def get_current_staff(
    request: Request,
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> AuthenticatedStaff:
    verify_csrf_origin(request, settings)
    token = _extract_token(request, settings)
    if not token:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Authentication required")

    try:
        if settings.auth_mode == "supabase":
            if not settings.supabase_url:
                raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="Auth provider not configured")
            signing_key = _get_jwks_client(settings.supabase_url).get_signing_key_from_jwt(token)
            claims = jwt.decode(
                token,
                signing_key.key,
                algorithms=["RS256", "ES256"],
                audience="authenticated",
            )
            user_id = str(claims.get("sub", ""))
        else:
            claims = jwt.decode(token, settings.local_jwt_secret, algorithms=["HS256"])
            user_id = str(claims.get("sub", ""))
    except jwt.PyJWTError as exc:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or expired session") from exc

    staff = db.get(StaffRole, user_id)
    if not staff or not staff.active:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Staff access denied")

    return AuthenticatedStaff(
        auth_user_id=staff.auth_user_id,
        email=staff.email,
        display_name=staff.display_name,
        role=staff.role,
    )


def require_role(minimum_role: str):
    def _dependency(staff: AuthenticatedStaff = Depends(get_current_staff)) -> AuthenticatedStaff:
        if ROLE_RANK.get(staff.role, 0) < ROLE_RANK.get(minimum_role, 99):
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Insufficient role permissions")
        return staff

    return _dependency


def log_event(level: str, event: str, request_id: str | None = None, **fields: object) -> None:
    """Emit structured JSON log without unnecessary personal data."""
    payload = {"event": event, "request_id": request_id, **fields}
    line = json.dumps(payload, default=str)
    if level == "error":
        logger.error(line)
    elif level == "warning":
        logger.warning(line)
    else:
        logger.info(line)
