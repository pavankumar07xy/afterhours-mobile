create table public.project_enquiries (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  full_name text not null check (char_length(btrim(full_name)) between 2 and 150),
  email text not null check (char_length(btrim(email)) between 3 and 254),
  phone text check (phone is null or char_length(btrim(phone)) <= 40),
  business_name text check (
    business_name is null or char_length(btrim(business_name)) <= 150
  ),
  service text not null check (service in ('Branding', 'Content', 'Marketing', 'Websites')),
  budget text not null check (
    budget in (
      'Not sure yet',
      'Under ₹10,000',
      '₹10,000–₹25,000',
      '₹25,000–₹50,000',
      '₹50,000+'
    )
  ),
  preferred_contact text not null check (preferred_contact in ('Email', 'Phone', 'WhatsApp')),
  project_description text not null check (
    char_length(btrim(project_description)) between 15 and 2000
  )
);

alter table public.project_enquiries enable row level security;

grant insert on table public.project_enquiries to anon;

create policy "Allow anonymous project enquiry submissions"
  on public.project_enquiries
  for insert
  to anon
  with check (true);
