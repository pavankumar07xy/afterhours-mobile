create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;
alter function public.is_afterhours_admin() set schema private;
revoke all on function private.is_afterhours_admin() from public, anon;
grant execute on function private.is_afterhours_admin() to authenticated;
-- Preserve the admin dashboard RPC without exposing a privileged function.
create function public.is_afterhours_admin() returns boolean
language sql stable security invoker set search_path = ''
as $$ select private.is_afterhours_admin(); $$;
revoke all on function public.is_afterhours_admin() from public, anon;
grant execute on function public.is_afterhours_admin() to authenticated;

revoke all on public.profiles, public.project_milestones, public.project_deliverables from public, anon, authenticated;
grant select, insert, update on public.profiles to authenticated;
grant select, insert, update, delete on public.project_milestones to authenticated;
grant select, insert, delete on public.project_deliverables to authenticated;
-- Restore app operations already authorized by existing enquiry RLS policies.
grant insert on public.project_enquiries to anon, authenticated;
grant update on public.project_enquiries to authenticated;

create index if not exists project_chat_reads_user_idx on public.project_chat_reads(user_id);
create index if not exists project_messages_sender_idx on public.project_messages(sender_id);

-- Merge only the known overlapping SELECT policies, retaining admin OR owner access.
drop policy "Admins read projects" on public.client_projects;
drop policy "Clients read assigned projects" on public.client_projects;
create policy "Participants read projects" on public.client_projects for select to authenticated
using ((select private.is_afterhours_admin()) or client_id = (select auth.uid()));
drop policy "Admins read client profiles" on public.profiles;
drop policy "Clients read own profile" on public.profiles;
create policy "Users and admins read profiles" on public.profiles for select to authenticated
using ((select private.is_afterhours_admin()) or id = (select auth.uid()));
drop policy "Admins read all enquiries" on public.project_enquiries;
drop policy "Clients read own enquiries" on public.project_enquiries;
create policy "Users and admins read enquiries" on public.project_enquiries for select to authenticated
using ((select private.is_afterhours_admin()) or user_id = (select auth.uid()));
