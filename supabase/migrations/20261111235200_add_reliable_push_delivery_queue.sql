begin;

create table if not exists public.push_deliveries (
  id uuid primary key default gen_random_uuid(),
  notification_id uuid not null
    references public.notifications(id) on delete cascade,
  user_id uuid not null
    references auth.users(id) on delete cascade,
  token_hash text not null,
  token text,
  status text not null default 'pending'
    check (
      status in ('pending', 'sending', 'ticketed', 'provider_accepted', 'failed')
    ),
  attempt_count integer not null default 0
    check (attempt_count >= 0),
  next_attempt_at timestamptz not null default now(),
  locked_at timestamptz,
  ticket_id text unique,
  ticketed_at timestamptz,
  receipt_attempt_count integer not null default 0
    check (receipt_attempt_count >= 0),
  next_receipt_attempt_at timestamptz,
  receipt_locked_at timestamptz,
  receipt_checked_at timestamptz,
  last_error_code text
    check (last_error_code is null or char_length(last_error_code) <= 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint push_deliveries_notification_token_unique
    unique (notification_id, token_hash),
  constraint push_deliveries_token_hash_format
    check (token_hash ~ '^[0-9a-f]{64}$')
);

create index if not exists push_deliveries_pending_idx
  on public.push_deliveries(next_attempt_at, created_at)
  where status = 'pending';

create index if not exists push_deliveries_receipts_idx
  on public.push_deliveries(next_receipt_attempt_at, ticketed_at)
  where status = 'ticketed' and receipt_checked_at is null;

alter table public.push_deliveries enable row level security;
revoke all on public.push_deliveries from public, anon, authenticated;
grant select, insert, update, delete
  on public.push_deliveries to service_role;

create or replace function public.scrub_unregistered_push_token()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.push_deliveries as deliveries
  set token = null,
      status = case
        when deliveries.status in ('pending', 'sending') then 'failed'
        else deliveries.status
      end,
      locked_at = null,
      last_error_code = case
        when deliveries.status in ('pending', 'sending') then 'TokenUnregistered'
        else deliveries.last_error_code
      end,
      updated_at = pg_catalog.now()
  where deliveries.token = old.token
    and deliveries.user_id = old.user_id;

  return old;
end;
$$;

revoke all on function public.scrub_unregistered_push_token()
  from public, anon, authenticated;

drop trigger if exists scrub_unregistered_push_token
  on public.push_tokens;
create trigger scrub_unregistered_push_token
  after delete on public.push_tokens
  for each row
  execute function public.scrub_unregistered_push_token();

create or replace function public.claim_push_deliveries(p_limit integer default 100)
returns table (
  delivery_id uuid,
  notification_id uuid,
  user_id uuid,
  token text,
  attempt_count integer
)
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.push_deliveries as unregistered
  set status = 'failed',
      token = null,
      locked_at = null,
      last_error_code = 'TokenUnregistered',
      updated_at = pg_catalog.now()
  where unregistered.token is not null
    and unregistered.status in ('pending', 'sending')
    and not exists (
      select 1
      from public.push_tokens as registered
      where registered.token = unregistered.token
        and registered.user_id = unregistered.user_id
    );

  update public.push_deliveries as exhausted
  set status = 'failed',
      token = null,
      locked_at = null,
      last_error_code = 'RetryLimitExceeded',
      updated_at = pg_catalog.now()
  where exhausted.attempt_count >= 8
    and (
      (exhausted.status = 'pending'
        and exhausted.next_attempt_at <= pg_catalog.now())
      or
      (exhausted.status = 'sending'
        and exhausted.locked_at < pg_catalog.now() - interval '10 minutes')
    );

  return query
  with candidates as (
    select queued.id
    from public.push_deliveries as queued
    where queued.token is not null
      and queued.attempt_count < 8
      and exists (
        select 1
        from public.push_tokens as registered
        where registered.token = queued.token
          and registered.user_id = queued.user_id
      )
      and (
        (queued.status = 'pending'
          and queued.next_attempt_at <= pg_catalog.now())
        or
        (queued.status = 'sending'
          and queued.locked_at < pg_catalog.now() - interval '10 minutes')
      )
    order by queued.next_attempt_at, queued.created_at
    for update skip locked
    limit least(greatest(coalesce(p_limit, 100), 1), 100)
  ),
  claimed as (
    update public.push_deliveries as queued
    set status = 'sending',
        attempt_count = queued.attempt_count + 1,
        locked_at = pg_catalog.now(),
        updated_at = pg_catalog.now()
    from candidates
    where queued.id = candidates.id
    returning queued.id, queued.notification_id, queued.user_id,
      queued.token, queued.attempt_count
  )
  select claimed.id, claimed.notification_id, claimed.user_id,
    claimed.token, claimed.attempt_count
  from claimed;
end;
$$;

revoke all on function public.claim_push_deliveries(integer)
  from public, anon, authenticated;
grant execute on function public.claim_push_deliveries(integer)
  to service_role;

create or replace function public.claim_push_receipts(p_limit integer default 1000)
returns table (
  delivery_id uuid,
  user_id uuid,
  token text,
  ticket_id text,
  receipt_attempt_count integer,
  ticketed_at timestamptz
)
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.push_deliveries as expired
  set status = 'failed',
      token = null,
      receipt_locked_at = null,
      receipt_checked_at = pg_catalog.now(),
      last_error_code = 'ReceiptExpired',
      updated_at = pg_catalog.now()
  where expired.status = 'ticketed'
    and expired.receipt_checked_at is null
    and expired.ticketed_at < pg_catalog.now() - interval '24 hours';

  return query
  with candidates as (
    select queued.id
    from public.push_deliveries as queued
    where queued.status = 'ticketed'
      and queued.ticket_id is not null
      and queued.receipt_checked_at is null
      and queued.ticketed_at <= pg_catalog.now() - interval '15 minutes'
      and (
        queued.next_receipt_attempt_at is null
        or queued.next_receipt_attempt_at <= pg_catalog.now()
      )
      and (
        queued.receipt_locked_at is null
        or queued.receipt_locked_at < pg_catalog.now() - interval '10 minutes'
      )
    order by queued.ticketed_at
    for update skip locked
    limit least(greatest(coalesce(p_limit, 1000), 1), 1000)
  ),
  claimed as (
    update public.push_deliveries as queued
    set receipt_locked_at = pg_catalog.now(),
        receipt_attempt_count = queued.receipt_attempt_count + 1,
        updated_at = pg_catalog.now()
    from candidates
    where queued.id = candidates.id
    returning queued.id, queued.user_id, queued.token, queued.ticket_id,
      queued.receipt_attempt_count, queued.ticketed_at
  )
  select claimed.id, claimed.user_id, claimed.token, claimed.ticket_id,
    claimed.receipt_attempt_count, claimed.ticketed_at
  from claimed;
end;
$$;

revoke all on function public.claim_push_receipts(integer)
  from public, anon, authenticated;
grant execute on function public.claim_push_receipts(integer)
  to service_role;

commit;
