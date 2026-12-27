-- Apply after 20261111000000_create_project_enquiries.sql.
-- Existing enquiries are retained.
begin;

alter table public.project_enquiries
  add column if not exists status text not null default 'new'
    check (status in ('new', 'contacted', 'in_progress', 'closed'));

alter table public.project_enquiries
  alter column budget set default 'Not sure yet';

alter table public.project_enquiries
  add constraint project_enquiries_email_format_check
    check (
      char_length(email) <= 254
      and email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
    ) not valid;

alter table public.project_enquiries enable row level security;

revoke all on table public.project_enquiries from public, anon, authenticated;

grant insert (
  full_name, email, phone, business_name, service, budget,
  preferred_contact, project_description
) on table public.project_enquiries to anon;

drop policy if exists "Allow anonymous project enquiry submissions"
  on public.project_enquiries;
drop policy if exists "Public can submit enquiries"
  on public.project_enquiries;

create policy "Public can submit enquiries"
  on public.project_enquiries for insert to anon
  with check (status = 'new');

commit;
