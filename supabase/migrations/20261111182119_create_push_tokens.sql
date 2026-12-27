begin;

create table if not exists public.push_tokens (
  token text primary key
    check (
      token like 'ExponentPushToken[%'
      or token like 'ExpoPushToken[%'
    ),
  user_id uuid not null
    references auth.users(id) on delete cascade,
  platform text not null
    check (platform in ('android', 'ios')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists push_tokens_user_idx
  on public.push_tokens(user_id);

alter table public.push_tokens enable row level security;

revoke all on public.push_tokens from public, anon, authenticated;

grant select, insert, delete
  on public.push_tokens to authenticated;
grant update (updated_at)
  on public.push_tokens to authenticated;

drop policy if exists "Users read own tokens"
  on public.push_tokens;
create policy "Users read own tokens"
  on public.push_tokens
  for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "Users register own tokens"
  on public.push_tokens;
create policy "Users register own tokens"
  on public.push_tokens
  for insert to authenticated
  with check (user_id = (select auth.uid()));

drop policy if exists "Users update own token timestamp"
  on public.push_tokens;
create policy "Users update own token timestamp"
  on public.push_tokens
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "Users remove own tokens"
  on public.push_tokens;
create policy "Users remove own tokens"
  on public.push_tokens
  for delete to authenticated
  using (user_id = (select auth.uid()));

commit;
