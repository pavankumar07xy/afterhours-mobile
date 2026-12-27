create or replace function private.current_user_is_active()
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from auth.users u
    where u.id = (select auth.uid()) and u.deleted_at is null
  );
$$;
revoke all on function private.current_user_is_active() from public, anon;
grant execute on function private.current_user_is_active() to authenticated;
-- Restrictive guards also reject previously issued JWTs for deleted accounts.
do $$
declare t record;
begin
  for t in select tablename from pg_tables where schemaname='public' loop
    execute format('create policy "Active accounts only" on public.%I as restrictive for all to authenticated using ((select private.current_user_is_active())) with check ((select private.current_user_is_active()))', t.tablename);
  end loop;
end $$;
create policy "Active accounts access project files" on storage.objects
as restrictive for all to authenticated
using (bucket_id <> 'project-deliverables' or (select private.current_user_is_active()))
with check (bucket_id <> 'project-deliverables' or (select private.current_user_is_active()));
