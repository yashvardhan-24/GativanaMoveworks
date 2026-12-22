from __future__ import annotations

import hashlib
from datetime import UTC, datetime, timedelta

from fastapi import HTTPException, Request, status
from sqlalchemy.orm import Session

from app.models import RateLimitBucket


def _client_key(request: Request, scope: str) -> str:
    forwarded = request.headers.get("x-forwarded-for", "")
    client_ip = forwarded.split(",")[0].strip() if forwarded else (request.client.host if request.client else "unknown")
    # Hash IP so raw IP addresses are not stored in the DB table
    digest = hashlib.sha256(client_ip.encode("utf-8")).hexdigest()[:24]
    return f"{scope}:{digest}"


def enforce_rate_limit(
    db: Session,
    request: Request,
    *,
    scope: str,
    limit: int,
    window_seconds: int,
) -> None:
    now = datetime.now(UTC)
    key = _client_key(request, scope)
    bucket = db.get(RateLimitBucket, key)

    if bucket is None:
        db.add(RateLimitBucket(bucket_key=key, window_started_at=now, request_count=1))
        db.commit()
        return

    started = bucket.window_started_at
    if started.tzinfo is None:
        started = started.replace(tzinfo=UTC)

    if now - started >= timedelta(seconds=window_seconds):
        bucket.window_started_at = now
        bucket.request_count = 1
        db.commit()
        return

    if bucket.request_count >= limit:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many requests. Please wait a few minutes and try again.",
        )

    bucket.request_count += 1
    db.commit()
