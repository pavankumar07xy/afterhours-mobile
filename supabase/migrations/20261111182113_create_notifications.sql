begin;

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid references public.client_projects(id) on delete cascade,
  type text not null check (
    type in ('message', 'project', 'milestone', 'deliverable')
  ),
  title text not null,
  body text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists notifications_user_date_idx
  on public.notifications(user_id, created_at desc);

alter table public.notifications enable row level security;

revoke all on public.notifications from public, anon, authenticated;

grant select on public.notifications to authenticated;
grant update (is_read) on public.notifications to authenticated;

drop policy if exists "Users read own notifications"
  on public.notifications;
create policy "Users read own notifications"
  on public.notifications
  for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "Users mark own notifications read"
  on public.notifications;
create policy "Users mark own notifications read"
  on public.notifications
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'notifications'
  ) then
    alter publication supabase_realtime
      add table public.notifications;
  end if;
end
$$;

commit;
