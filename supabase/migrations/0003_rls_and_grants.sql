-- 0003_rls_and_grants.sql
-- Least-privilege grants + Row Level Security for all exposed tables.

alter table services enable row level security;
alter table locations enable row level security;
alter table staff_roles enable row level security;
alter table enquiries enable row level security;
alter table enquiry_events enable row level security;
alter table quotes enable row level security;
alter table rate_cards enable row level security;
alter table attachments enable row level security;
alter table outbox enable row level security;
alter table reviews enable row level security;
alter table rate_limit_buckets enable row level security;

create or replace function current_staff_role()
returns staff_role
language sql
stable
security definer
set search_path = public
as $$
  select role
  from staff_roles
  where auth_user_id = auth.uid()
    and active = true
  limit 1;
$$;

-- Revoke broad defaults
revoke all on all tables in schema public from anon, authenticated;

-- Public catalog reads only
grant select on services, locations, reviews to anon, authenticated;

drop policy if exists services_public_read on services;
create policy services_public_read on services
  for select to anon, authenticated
  using (enabled = true or current_staff_role() is not null);

drop policy if exists locations_public_read on locations;
create policy locations_public_read on locations
  for select to anon, authenticated
  using (true);

drop policy if exists reviews_public_read on reviews;
create policy reviews_public_read on reviews
  for select to anon, authenticated
  using ((moderation_status = 'approved' and consent_granted = true) or current_staff_role() is not null);

-- Staff access (service_role bypasses RLS strictly inside the FastAPI backend)
grant select on staff_roles, enquiries, enquiry_events, quotes, rate_cards, attachments, outbox to authenticated;
grant insert, update on enquiries, enquiry_events, quotes, attachments to authenticated;
grant insert, update on services, staff_roles, rate_cards, reviews to authenticated;

drop policy if exists staff_roles_self_or_owner on staff_roles;
create policy staff_roles_self_or_owner on staff_roles
  for select to authenticated
  using (auth_user_id = auth.uid() or current_staff_role() = 'owner');

drop policy if exists staff_roles_owner_write on staff_roles;
create policy staff_roles_owner_write on staff_roles
  for all to authenticated
  using (current_staff_role() = 'owner')
  with check (current_staff_role() = 'owner');

drop policy if exists enquiries_staff_read on enquiries;
create policy enquiries_staff_read on enquiries
  for select to authenticated
  using (current_staff_role() is not null);

drop policy if exists enquiries_coordinator_update on enquiries;
create policy enquiries_coordinator_update on enquiries
  for update to authenticated
  using (current_staff_role() in ('owner', 'coordinator'))
  with check (current_staff_role() in ('owner', 'coordinator'));

drop policy if exists events_staff_read on enquiry_events;
create policy events_staff_read on enquiry_events
  for select to authenticated
  using (current_staff_role() is not null);

drop policy if exists events_coordinator_insert on enquiry_events;
create policy events_coordinator_insert on enquiry_events
  for insert to authenticated
  with check (current_staff_role() in ('owner', 'coordinator'));

drop policy if exists quotes_staff_read on quotes;
create policy quotes_staff_read on quotes
  for select to authenticated
  using (current_staff_role() is not null);

drop policy if exists quotes_coordinator_write on quotes;
create policy quotes_coordinator_write on quotes
  for insert to authenticated
  with check (current_staff_role() in ('owner', 'coordinator'));

drop policy if exists attachments_staff_read on attachments;
create policy attachments_staff_read on attachments
  for select to authenticated
  using (current_staff_role() is not null);

drop policy if exists outbox_staff_read on outbox;
create policy outbox_staff_read on outbox
  for select to authenticated
  using (current_staff_role() in ('owner', 'coordinator'));

-- Restrict RPCs to service_role only (FastAPI backend)
revoke all on function create_enquiry_with_outbox from public, anon, authenticated;
revoke all on function lease_outbox_batch from public, anon, authenticated;
grant execute on function create_enquiry_with_outbox to service_role;
grant execute on function lease_outbox_batch to service_role;
