-- 0002_rpc_and_outbox.sql
-- Atomic transactional helpers for enquiry creation and safe outbox leasing.

create or replace function create_enquiry_with_outbox(
  p_reference text,
  p_enquiry_type enquiry_type,
  p_service_id uuid,
  p_size text,
  p_origin_text text,
  p_destination_text text,
  p_move_date date,
  p_name text,
  p_phone text,
  p_email text,
  p_message text,
  p_consent_version text,
  p_idempotency_key text
)
returns table (enquiry_id uuid, reference text, status enquiry_status, deduplicated boolean)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_existing enquiries%rowtype;
  v_new_id uuid;
begin
  if p_idempotency_key is not null then
    select * into v_existing from enquiries where idempotency_key = p_idempotency_key;
    if found then
      return query select v_existing.id, v_existing.reference, v_existing.status, true;
      return;
    end if;
  end if;

  insert into enquiries (
    reference, enquiry_type, service_id, size, origin_text, destination_text,
    move_date, name, phone, email, message, consent_version, idempotency_key
  ) values (
    p_reference, p_enquiry_type, p_service_id, p_size, p_origin_text, p_destination_text,
    p_move_date, p_name, p_phone, p_email, p_message, coalesce(p_consent_version, 'v1'), p_idempotency_key
  )
  returning id into v_new_id;

  insert into enquiry_events (enquiry_id, event_type, metadata)
  values (
    v_new_id,
    'enquiry.created',
    jsonb_build_object('enquiry_type', p_enquiry_type, 'reference', p_reference)
  );

  insert into outbox (event_type, entity_id, payload, dedupe_key)
  values (
    'enquiry.created',
    v_new_id,
    jsonb_build_object('enquiry_id', v_new_id, 'reference', p_reference, 'enquiry_type', p_enquiry_type),
    'enquiry.created:' || v_new_id::text
  )
  on conflict (dedupe_key) do nothing;

  return query select v_new_id, p_reference, 'new'::enquiry_status, false;
end;
$$;

create or replace function lease_outbox_batch(p_limit integer default 25, p_lease_seconds integer default 120)
returns setof outbox
language sql
security definer
set search_path = public
as $$
  with candidates as (
    select id
    from outbox
    where (
      (status = 'pending' and next_attempt_at <= now())
      or (status = 'processing' and locked_until is not null and locked_until <= now())
    )
    order by next_attempt_at asc, created_at asc
    limit greatest(1, least(p_limit, 100))
    for update skip locked
  )
  update outbox o
  set status = 'processing',
      attempt_count = o.attempt_count + 1,
      locked_until = now() + make_interval(secs => p_lease_seconds),
      updated_at = now()
  from candidates c
  where o.id = c.id
  returning o.*;
$$;
