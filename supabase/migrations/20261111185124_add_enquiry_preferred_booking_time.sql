alter table public.project_enquiries
  add column if not exists preferred_booking_at timestamptz;
comment on column public.project_enquiries.preferred_booking_at
  is 'Requested appointment time, not a confirmed reservation.';
