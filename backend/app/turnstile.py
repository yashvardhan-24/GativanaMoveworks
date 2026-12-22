from __future__ import annotations

import httpx
from fastapi import HTTPException, Request, status

from app.config import Settings

TURNSTILE_VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify"


async def verify_bot_token(token: str | None, request: Request, settings: Settings) -> None:
    if settings.bot_protection_mode == "disabled":
        return

    if not settings.turnstile_secret_key:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Bot verification is not configured.",
        )

    if not token:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please complete the verification check before submitting.",
        )

    forwarded = request.headers.get("x-forwarded-for", "")
    remote_ip = forwarded.split(",")[0].strip() if forwarded else (request.client.host if request.client else None)

    data = {"secret": settings.turnstile_secret_key, "response": token}
    if remote_ip:
        data["remoteip"] = remote_ip

    try:
        async with httpx.AsyncClient(timeout=8.0) as client:
            response = await client.post(TURNSTILE_VERIFY_URL, data=data)
            response.raise_for_status()
            body = response.json()
    except httpx.HTTPError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Verification service temporarily unavailable.",
        ) from exc

    if not body.get("success"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Verification failed. Please refresh and try again.",
        )
