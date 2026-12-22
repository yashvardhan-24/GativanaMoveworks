from __future__ import annotations

from functools import lru_cache
from typing import Literal

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_env: Literal["local", "preview", "production"] = "local"
    app_name: str = "Gativana MoveWorks API"

    database_url: str = "sqlite:///./gativana_dev.db"
    allowed_origins: str = "http://localhost:3000,http://127.0.0.1:3000"

    auth_mode: Literal["local", "supabase"] = "local"
    local_jwt_secret: str = "dev-only-insecure-change-me-before-deploy"
    session_cookie_name: str = "gativana_session"
    session_ttl_seconds: int = 28800

    seed_owner_email: str = "owner@example.com"
    seed_owner_password: str = "ChangeMe-Owner-123!"
    seed_coordinator_email: str = "coordinator@example.com"
    seed_coordinator_password: str = "ChangeMe-Coord-123!"
    seed_viewer_email: str = "viewer@example.com"
    seed_viewer_password: str = "ChangeMe-Viewer-123!"

    supabase_url: str = ""
    supabase_anon_key: str = ""
    supabase_service_role_key: str = ""
    supabase_storage_bucket: str = "enquiry-uploads"

    storage_mode: Literal["local", "supabase"] = "local"
    local_upload_dir: str = "./.private_uploads"
    max_upload_bytes: int = 5 * 1024 * 1024
    retention_days: int = 90

    bot_protection_mode: Literal["disabled", "turnstile"] = "disabled"
    turnstile_secret_key: str = ""

    rate_limit_enquiry_per_window: int = 8
    rate_limit_upload_per_window: int = 12
    rate_limit_window_seconds: int = 600

    email_provider: Literal["console", "smtp", "resend", "brevo"] = "console"
    email_from: str = "noreply@example.local"
    staff_alert_email: str = "ops@example.local"
    resend_api_key: str = ""
    brevo_api_key: str = ""
    smtp_host: str = ""
    smtp_port: int = 587
    smtp_username: str = ""
    smtp_password: str = ""
    smtp_use_tls: bool = True

    cron_secret: str = "change-me-cron-secret"
    outbox_instant_dispatch: bool = True
    outbox_max_attempts: int = 5
    outbox_base_backoff_seconds: int = 60
    outbox_lease_seconds: int = 120

    @field_validator("database_url")
    @classmethod
    def normalize_postgres_url(cls, value: str) -> str:
        # Render/Supabase sometimes provide postgres:// or postgresql://
        if value.startswith("postgres://"):
            return "postgresql+psycopg://" + value[len("postgres://") :]
        if value.startswith("postgresql://") and "+psycopg" not in value:
            return "postgresql+psycopg://" + value[len("postgresql://") :]
        return value

    @property
    def cors_origins(self) -> list[str]:
        return [
            origin.strip().strip("\"'").rstrip("/")
            for origin in self.allowed_origins.split(",")
            if origin.strip().strip("\"'")
        ]

    @property
    def is_production(self) -> bool:
        return self.app_env == "production"


@lru_cache
def get_settings() -> Settings:
    return Settings()
