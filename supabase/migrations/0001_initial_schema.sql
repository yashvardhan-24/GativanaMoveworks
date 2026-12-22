-- 0001_initial_schema.sql
-- Gativana MoveWorks production schema (Supabase Postgres)
-- UUID PKs, UTC timestamptz, integer paise for INR amounts.

create extension if not exists pgcrypto;

do $$
begin
  if not exists (select 1 from pg_type where typname = 'enquiry_type') then
    create type enquiry_type as enum ('move', 'contact');
  end if;
  if not exists (select 1 from pg_type where typname = 'enquiry_status') then
    create type enquiry_status as enum ('new', 'reviewing', 'quoted', 'accepted', 'declined', 'closed');
  end if;
  if not exists (select 1 from pg_type where typname = 'staff_role') then
    create type staff_role as enum ('owner', 'coordinator', 'viewer');
  end if;
  if not exists (select 1 from pg_type where typname = 'serviceability_status') then
    create type serviceability_status as enum ('confirmed', 'on_request', 'unavailable');
  end if;
  if not exists (select 1 from pg_type where typname = 'scan_status') then
    create type scan_status as enum ('pending', 'clean', 'quarantined');
  end if;
  if not exists (select 1 from pg_type where typname = 'outbox_status') then
    create type outbox_status as enum ('pending', 'processing', 'delivered', 'failed');
  end if;
  if not exists (select 1 from pg_type where typname = 'review_moderation_status') then
    create type review_moderation_status as enum ('pending', 'approved', 'rejected');
  end if;
end $$;

create table if not exists services (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  short_label text not null,
  summary text not null,
  description text not null,
  enabled boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists locations (
  id uuid primary key default gen_random_uuid(),
  city text not null,
  state text not null default '',
  region text not null,
  pin_prefix text,
  serviceable serviceability_status not null default 'on_request',
  created_at timestamptz not null default now(),
  unique (city, region)
);

create table if not exists staff_roles (
  auth_user_id uuid primary key,
  email text not null unique,
  display_name text not null default '',
  role staff_role not null default 'viewer',
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists enquiries (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  enquiry_type enquiry_type not null default 'move',
  service_id uuid references services(id) on delete set null,
  size text,
  origin_text text,
  destination_text text,
  move_date date,
  name text not null,
  phone text,
  email text,
  message text,
  consent_version text not null default 'v1',
  consent_at timestamptz not null default now(),
  status enquiry_status not null default 'new',
  assigned_to uuid references staff_roles(auth_user_id) on delete set null,
  idempotency_key text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint enquiries_contact_check check (
    (enquiry_type = 'move' and phone is not null and origin_text is not null and destination_text is not null)
    or (enquiry_type = 'contact' and email is not null and message is not null)
  )
);

create index if not exists idx_enquiries_status_created on enquiries (status, created_at desc);
create index if not exists idx_enquiries_assigned_to on enquiries (assigned_to);
create index if not exists idx_enquiries_service_id on enquiries (service_id);
create index if not exists idx_enquiries_reference on enquiries (reference);

create table if not exists enquiry_events (
  id uuid primary key default gen_random_uuid(),
  enquiry_id uuid not null references enquiries(id) on delete cascade,
  actor_id uuid references staff_roles(auth_user_id) on delete set null,
  event_type text not null,
  note text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_enquiry_events_enquiry_created on enquiry_events (enquiry_id, created_at desc);

create table if not exists quotes (
  id uuid primary key default gen_random_uuid(),
  enquiry_id uuid not null references enquiries(id) on delete cascade,
  revision integer not null,
  currency text not null default 'INR',
  low_paise bigint not null check (low_paise >= 0),
  high_paise bigint not null check (high_paise >= low_paise),
  line_items jsonb not null default '[]'::jsonb,
  assumptions text,
  valid_until date,
  approved_by uuid not null references staff_roles(auth_user_id),
  sent_at timestamptz,
  created_at timestamptz not null default now(),
  unique (enquiry_id, revision)
);

create index if not exists idx_quotes_enquiry_id on quotes (enquiry_id, revision desc);

create table if not exists rate_cards (
  id uuid primary key default gen_random_uuid(),
  service_id uuid not null references services(id) on delete cascade,
  version text not null,
  effective_from date not null,
  effective_to date,
  rules jsonb not null,
  approved_by uuid references staff_roles(auth_user_id),
  active boolean not null default false,
  created_at timestamptz not null default now(),
  unique (service_id, version)
);

create index if not exists idx_rate_cards_service_active on rate_cards (service_id, active);

create table if not exists attachments (
  id uuid primary key default gen_random_uuid(),
  enquiry_id uuid references enquiries(id) on delete cascade,
  object_key text not null unique,
  original_filename text not null,
  content_type text not null,
  size_bytes integer not null check (size_bytes > 0 and size_bytes <= 5242880),
  scan_status scan_status not null default 'pending',
  retention_expires_at timestamptz not null default (now() + interval '90 days'),
  created_at timestamptz not null default now()
);

create index if not exists idx_attachments_enquiry_id on attachments (enquiry_id);

create table if not exists outbox (
  id uuid primary key default gen_random_uuid(),
  event_type text not null,
  entity_id uuid not null,
  payload jsonb not null default '{}'::jsonb,
  dedupe_key text not null unique,
  status outbox_status not null default 'pending',
  attempt_count integer not null default 0,
  max_attempts integer not null default 5,
  next_attempt_at timestamptz not null default now(),
  locked_until timestamptz,
  last_error text,
  delivered_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_outbox_due on outbox (status, next_attempt_at);

create table if not exists reviews (
  id uuid primary key default gen_random_uuid(),
  display_name text not null,
  service_id uuid references services(id) on delete set null,
  rating integer not null check (rating between 1 and 5),
  body text not null,
  consent_granted boolean not null default false,
  moderation_status review_moderation_status not null default 'pending',
  published_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_reviews_public on reviews (moderation_status, consent_granted, published_at desc);

create table if not exists rate_limit_buckets (
  bucket_key text primary key,
  window_started_at timestamptz not null,
  request_count integer not null default 1
);

create or replace function set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_services_updated on services;
create trigger trg_services_updated before update on services for each row execute function set_updated_at();

drop trigger if exists trg_staff_roles_updated on staff_roles;
create trigger trg_staff_roles_updated before update on staff_roles for each row execute function set_updated_at();

drop trigger if exists trg_enquiries_updated on enquiries;
create trigger trg_enquiries_updated before update on enquiries for each row execute function set_updated_at();

drop trigger if exists trg_outbox_updated on outbox;
create trigger trg_outbox_updated before update on outbox for each row execute function set_updated_at();

-- Enforce lifecycle: new -> reviewing -> quoted -> accepted / declined / closed
create or replace function enforce_enquiry_status_transition()
returns trigger
language plpgsql
as $$
begin
  if old.status = new.status then
    return new;
  end if;

  if (old.status = 'new' and new.status in ('reviewing', 'declined', 'closed'))
     or (old.status = 'reviewing' and new.status in ('quoted', 'declined', 'closed'))
     or (old.status = 'quoted' and new.status in ('accepted', 'declined', 'closed'))
     or (old.status in ('accepted', 'declined') and new.status = 'closed') then
    return new;
  end if;

  raise exception 'Invalid enquiry status transition from % to %', old.status, new.status;
end;
$$;

drop trigger if exists trg_enquiry_status_transition on enquiries;
create trigger trg_enquiry_status_transition
  before update of status on enquiries
  for each row execute function enforce_enquiry_status_transition();

-- Immutable quote revisions (only sent_at may be stamped once)
create or replace function protect_quote_revision()
returns trigger
language plpgsql
as $$
begin
  if old.low_paise is distinct from new.low_paise
     or old.high_paise is distinct from new.high_paise
     or old.line_items is distinct from new.line_items
     or old.revision is distinct from new.revision
     or (old.sent_at is not null and old.sent_at is distinct from new.sent_at) then
    raise exception 'Quote revisions are immutable; create a new revision instead';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_quote_immutable on quotes;
create trigger trg_quote_immutable
  before update on quotes
  for each row execute function protect_quote_revision();
