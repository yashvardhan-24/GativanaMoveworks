from __future__ import annotations

import re
import uuid
from pathlib import Path

import httpx
from fastapi import HTTPException, status

from app.config import Settings

ALLOWED_CONTENT_TYPES: dict[str, str] = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
}

MAGIC_PREFIXES: dict[str, tuple[bytes, ...]] = {
    "image/jpeg": (b"\xff\xd8\xff",),
    "image/png": (b"\x89PNG\r\n\x1a\n",),
    "image/webp": (b"RIFF",),
}


def sanitize_filename(name: str) -> str:
    cleaned = re.sub(r"[^a-zA-Z0-9._-]", "_", Path(name).name)
    return (cleaned or "upload")[:120]


def validate_upload_bytes(content_type: str, data: bytes, max_bytes: int) -> str:
    if content_type not in ALLOWED_CONTENT_TYPES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only JPEG, PNG, or WebP images are permitted.",
        )
    if len(data) == 0 or len(data) > max_bytes:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"File must be between 1 byte and {max_bytes // (1024 * 1024)} MB.",
        )
    prefixes = MAGIC_PREFIXES[content_type]
    if not any(data.startswith(prefix) for prefix in prefixes):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File content does not match the declared image type.",
        )
    if content_type == "image/webp" and data[8:12] != b"WEBP":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid WebP image header.",
        )
    return ALLOWED_CONTENT_TYPES[content_type]


def build_object_key(ext: str) -> str:
    return f"enquiries/{uuid.uuid4().hex}{ext}"


def _supabase_storage_headers(api_key: str, content_type: str | None = None) -> dict[str, str]:
    headers: dict[str, str] = {"apikey": api_key}
    # Legacy service_role JWTs (eyJ...) require Bearer Authorization; new sb_secret_ keys use apikey header.
    if api_key.startswith("eyJ"):
        headers["Authorization"] = f"Bearer {api_key}"
    if content_type:
        headers["Content-Type"] = content_type
        headers["x-upsert"] = "false"
    return headers


async def store_private_file(object_key: str, content_type: str, data: bytes, settings: Settings) -> None:
    if settings.storage_mode == "supabase":
        if not settings.supabase_url or not settings.supabase_service_role_key:
            raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="Storage is not configured.")
        url = f"{settings.supabase_url.rstrip('/')}/storage/v1/object/{settings.supabase_storage_bucket}/{object_key}"
        headers = _supabase_storage_headers(settings.supabase_service_role_key, content_type)
        async with httpx.AsyncClient(timeout=15.0) as client:
            resp = await client.post(url, headers=headers, content=data)
            if resp.status_code >= 400:
                raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail="Could not store attachment.")
        return

    base = Path(settings.local_upload_dir).resolve()
    target = (base / object_key).resolve()
    if not str(target).startswith(str(base)):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid upload path.")
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_bytes(data)


async def create_signed_download_url(object_key: str, settings: Settings, expires_in: int = 300) -> str | None:
    if settings.storage_mode == "supabase":
        if not settings.supabase_url or not settings.supabase_service_role_key:
            return None
        url = (
            f"{settings.supabase_url.rstrip('/')}/storage/v1/object/sign/"
            f"{settings.supabase_storage_bucket}/{object_key}"
        )
        headers = _supabase_storage_headers(settings.supabase_service_role_key)
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.post(url, headers=headers, json={"expiresIn": expires_in})
            if resp.status_code >= 400:
                return None
            signed_path = resp.json().get("signedURL")
            if not signed_path:
                return None
            return f"{settings.supabase_url.rstrip('/')}/storage/v1{signed_path}"

    # Local dev files are served exclusively via authenticated staff endpoint
    return None


def read_local_private_file(object_key: str, settings: Settings) -> Path:
    base = Path(settings.local_upload_dir).resolve()
    target = (base / object_key).resolve()
    if not str(target).startswith(str(base)) or not target.is_file():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Attachment not found.")
    return target
