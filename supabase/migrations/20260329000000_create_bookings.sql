create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null check (char_length(btrim(name)) between 1 and 120),
  email text not null check (char_length(btrim(email)) between 3 and 254),
  phone text not null check (char_length(btrim(phone)) between 1 and 40),
  business_name text not null check (char_length(btrim(business_name)) between 1 and 160),
  service text not null check (char_length(btrim(service)) between 1 and 120),
  preferred_datetime text check (
    preferred_datetime is null
    or char_length(btrim(preferred_datetime)) <= 120
  ),
  project_details text not null check (
    char_length(btrim(project_details)) between 1 and 5000
  )
);

alter table public.bookings enable row level security;

grant insert on table public.bookings to anon;

create policy "Allow anonymous booking submissions"
  on public.bookings
  for insert
  to anon
  with check (true);
