# Gativana MoveWorks — Production Lead-Generation Platform

Production monorepo built to replace the static HTML/CSS/JS prototype in the parent directory (kept untouched as visual reference) using a **100% free-tier compatible stack** with a **Python FastAPI** backend and **Next.js App Router** frontend.

## Architecture (Free-Tier Stack)

| Layer | Implementation | Free Production Target |
| --- | --- | --- |
| Frontend | Next.js App Router, React, TypeScript, CSS Modules | Vercel Hobby (free) |
| Backend API | Python FastAPI, Pydantic v2, SQLAlchemy 2.0 | Render Free / Koyeb Free / Oracle Always Free |
| Database | SQLAlchemy models + Supabase SQL migrations (`0001`–`0003`) | Supabase Free Postgres (500 MB) / SQLite locally |
| Staff Auth | Supabase Auth JWT (JWKS) + `staff_roles` RBAC + local dev JWT mode | Supabase Auth Free (50,000 MAU, TOTP MFA) |
| File Storage | Private bucket adapter (Supabase Storage or local private dir) | Supabase Storage Free (1 GB private bucket) |
| Rate Limiting | Built-in DB sliding-window bucket (zero Redis cost) | Included in Postgres / SQLite |
| Bot Protection | Cloudflare Turnstile adapter (disabled in local dev by default) | Cloudflare Turnstile Free |
| Outbox Worker | `outbox` table + retrying CLI worker (`python -m app.workers.outbox`) | GitHub Actions schedule (free) or `pg_cron` |
| Email Delivery | Provider adapter (`console` sink, `smtp`, or `resend`) | Resend Free (3,000/mo) / Brevo Free (300/day) / SMTP |
| Monitoring | `GET /api/health` + structured JSON logs with `x-request-id` | UptimeRobot Free / Better Stack Free |

## Repository Layout

```text
gativana-web/
  backend/              Python FastAPI API, DB layer, auth, pricing, storage, outbox worker, pytest suite
  frontend/             Next.js App Router public site, /admin portal, shared CSS tokens & components
  supabase/migrations/  Postgres schema, atomic RPCs, RLS policies & minimal grants
  supabase/seed.sql     Synthetic dev/preview seed (services flagged disabled until business sign-off)
  .github/workflows/    Free CI pipeline and scheduled outbox worker template
```

## Local Quick Start (Zero Paid Keys Required)

### 1. Backend (FastAPI + SQLite out of the box)

```powershell
cd backend
uv venv .venv
uv pip install -e ".[dev]"
Copy-Item .env.example .env
.\.venv\Scripts\python.exe -m app.seed
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

Run tests:

```powershell
.\.venv\Scripts\python.exe -m pytest -v
```

Process queued outbox notifications manually (or run `--loop`):

```powershell
.\.venv\Scripts\python.exe -m app.workers.outbox --once
```

### 2. Frontend (Next.js App Router)

```powershell
cd frontend
npm install
Copy-Item .env.example .env.local
npm run dev
```

Verify types, lint, and production build:

```powershell
npm run typecheck
npm run lint
npm run build
```

## Local Admin Login (Offline Dev Only)

When `AUTH_MODE=local` and `APP_ENV=local`, `python -m app.seed` creates synthetic local staff accounts using the passwords in `backend/.env` (never committed). In production, set `AUTH_MODE=supabase` and `APP_ENV=production` so FastAPI verifies Supabase Auth JWTs and enforces `staff_roles` + MFA.

## Free-Tier Deployment Guide

1. **Supabase (Free):** Create a project, run `supabase/migrations/0001_initial_schema.sql`, `0002_rpc_and_outbox.sql`, and `0003_rls_and_grants.sql`, create a **private** Storage bucket named `enquiry-uploads`, and invite staff users under Authentication.
2. **Backend (Render Free / Koyeb Free):** Deploy `backend/` with `uvicorn app.main:app --host 0.0.0.0 --port $PORT`, set `DATABASE_URL` (Supabase Postgres connection string), `AUTH_MODE=supabase`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `STORAGE_MODE=supabase`, `EMAIL_PROVIDER=resend` (or `smtp`), `TURNSTILE_SECRET_KEY`, and `CRON_SECRET`.
3. **Frontend (Vercel Hobby):** Deploy `frontend/` with `NEXT_PUBLIC_API_BASE_URL` pointing at your FastAPI URL, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, and approved business contact env vars.
4. **Outbox Worker (GitHub Actions Free):** Configure `BACKEND_BASE_URL` and `CRON_SECRET` as repository secrets to trigger `.github/workflows/outbox-worker.yml`.
5. **Uptime (UptimeRobot Free):** Monitor `GET <backend-url>/api/health` every 5 minutes.

## Pre-Launch Business Sign-Off Checklist

- Confirm legal business name, trademark, domain, phone, email, and operating address (`lib/site-config.ts` / env vars).
- Enable only confirmed services in `services` table (`enabled = true`) before launch.
- Confirm route serviceability list in `locations` table (`confirmed` vs `on_request`).
- Approve privacy policy, terms, and data/photo retention period (default `90` days in config).
- Keep `/api/estimate` returning `manual_quote_required` until a signed-off rate card is activated.
- Enable public reviews only after consent and moderation approval.
- Verify backup export and restore drill before connecting the production domain.
