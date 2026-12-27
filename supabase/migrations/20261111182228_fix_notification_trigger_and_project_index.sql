create or replace function private.notify_project_activity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_user uuid;
  project_title text;
  notification_title text;
  notification_body text;
  notification_type text;
  related_project uuid;
begin
  if tg_table_name = 'project_messages' then
    related_project := new.project_id;
    notification_type := 'message';
    notification_title := 'New project message';
    notification_body := 'Your project has a new message.';

  elsif tg_table_name = 'client_projects' then
    if new.status is not distinct from old.status then
      return new;
    end if;

    related_project := new.id;
    notification_type := 'project';
    notification_title := 'Project status updated';
    notification_body :=
      'Your project is now ' ||
      replace(new.status, '_', ' ') || '.';

  elsif tg_table_name = 'project_milestones' then
    if tg_op = 'UPDATE'
       and new.status is not distinct from old.status then
      return new;
    end if;

    related_project := new.project_id;
    notification_type := 'milestone';
    notification_title := 'Milestone updated';
    notification_body :=
      new.title || ' â€” ' ||
      replace(new.status, '_', ' ');

  elsif tg_table_name = 'project_deliverables' then
    related_project := new.project_id;
    notification_type := 'deliverable';
    notification_title := 'New deliverable available';
    notification_body := 'A new file has been shared.';

  else
    return new;
  end if;

  select p.client_id, p.title
    into target_user, project_title
    from public.client_projects p
    where p.id = related_project;

  if target_user is null then
    return new;
  end if;

  if tg_table_name = 'project_messages' then
    if new.sender_id = target_user then
      return new;
    end if;
  end if;

  insert into public.notifications (
    user_id, project_id, type, title, body
  )
  values (
    target_user,
    related_project,
    notification_type,
    notification_title,
    project_title || ': ' || notification_body
  );

  return new;
end;
$$;

revoke all on function private.notify_project_activity()
  from public, anon, authenticated;

drop trigger if exists notify_new_message
  on public.project_messages;
create trigger notify_new_message
  after insert on public.project_messages
  for each row
  execute function private.notify_project_activity();

drop trigger if exists notify_project_status
  on public.client_projects;
create trigger notify_project_status
  after update of status on public.client_projects
  for each row
  execute function private.notify_project_activity();

drop trigger if exists notify_milestone_change
  on public.project_milestones;
create trigger notify_milestone_change
  after insert or update of status
  on public.project_milestones
  for each row
  execute function private.notify_project_activity();

drop trigger if exists notify_deliverable_added
  on public.project_deliverables;
create trigger notify_deliverable_added
  after insert on public.project_deliverables
  for each row
  execute function private.notify_project_activity();
create index if not exists notifications_project_idx on public.notifications(project_id);
