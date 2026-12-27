begin;

create table public.client_projects (
  id uuid primary key default gen_random_uuid(),
  client_id uuid references auth.users(id) on delete set null,
  title text not null check (char_length(btrim(title)) between 2 and 150),
  description text not null default '' check (char_length(description) <= 10000),
  status text not null default 'planning'
    check (status in ('planning', 'in_progress', 'review', 'completed')),
  created_at timestamptz not null default now()
);

create index client_projects_owner_created_idx on public.client_projects(client_id, created_at desc);
alter table public.client_projects enable row level security;
revoke all on public.client_projects from public, anon, authenticated;
grant select on public.client_projects to authenticated;
create policy "Clients read assigned projects" on public.client_projects
  for select to authenticated using (client_id = (select auth.uid()));

-- Projects are created/updated by trusted staff through the Supabase dashboard.
-- Mobile clients have no INSERT, UPDATE, or DELETE permissions.
commit;
