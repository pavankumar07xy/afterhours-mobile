-- Apply after the project_enquiries table and its initial security migration.
begin;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default ''
    check (char_length(full_name) <= 150),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

grant select, insert, update on public.profiles to authenticated;

drop policy if exists "Clients read own profile" on public.profiles;
create policy "Clients read own profile"
  on public.profiles
  for select
  to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "Clients create own profile" on public.profiles;
create policy "Clients create own profile"
  on public.profiles
  for insert
  to authenticated
  with check ((select auth.uid()) = id);

drop policy if exists "Clients update own profile" on public.profiles;
create policy "Clients update own profile"
  on public.profiles
  for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

alter table public.project_enquiries
  add column if not exists user_id uuid
  references auth.users(id) on delete set null;

create index if not exists idx_enquiries_user_id
  on public.project_enquiries(user_id);

drop policy if exists "Allow anonymous project enquiry submissions"
  on public.project_enquiries;
drop policy if exists "Public can submit enquiries"
  on public.project_enquiries;

create policy "Public can submit enquiries"
  on public.project_enquiries
  for insert
  to anon
  with check (status = 'new' and user_id is null);

grant insert (
  full_name,
  email,
  phone,
  business_name,
  service,
  budget,
  preferred_contact,
  project_description,
  user_id
)
on public.project_enquiries to authenticated;

grant select on public.project_enquiries to authenticated;

drop policy if exists "Clients submit own enquiries"
  on public.project_enquiries;
create policy "Clients submit own enquiries"
  on public.project_enquiries
  for insert
  to authenticated
  with check (user_id = (select auth.uid()) and status = 'new');

drop policy if exists "Clients read own enquiries"
  on public.project_enquiries;
create policy "Clients read own enquiries"
  on public.project_enquiries
  for select
  to authenticated
  using (user_id = (select auth.uid()));

commit;
