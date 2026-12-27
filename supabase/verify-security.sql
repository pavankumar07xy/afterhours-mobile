-- Runs with rollback: does not retain fixture projects, messages, or notifications.
begin;
do $$
declare
 a uuid; c uuid; outsider uuid := gen_random_uuid(); p uuid := gen_random_uuid(); n integer; denied boolean;
begin
 select user_id into a from public.app_admins limit 1;
 select id into c from auth.users where id <> a and not exists(select 1 from public.app_admins x where x.user_id=auth.users.id) limit 1;
 if c is null then raise exception 'Client test identity required'; end if;
 insert into public.client_projects(id,client_id,title) values(p,c,'Security verification');
 perform set_config('request.jwt.claim.sub',a::text,true);
 execute 'set local role authenticated';
 if not public.is_afterhours_admin() then raise exception 'Admin RPC broken'; end if;
 insert into public.project_messages(project_id,sender_id,body) values(p,a,'Verification');
 insert into public.project_milestones(project_id,title) values(p,'Verify milestone');
 insert into public.project_deliverables(project_id,file_name,storage_path) values(p,'verification.txt',p::text||'/verification.txt');
 update public.client_projects set status='in_progress' where id=p;
 perform set_config('request.jwt.claim.sub',c::text,true);
 if public.is_afterhours_admin() then raise exception 'Client has admin access'; end if;
 select count(*) into n from public.project_messages where project_id=p;
 if n<>1 then raise exception 'Assigned client read broken'; end if;
 select count(*) into n from public.notifications where project_id=p;
 if n<>4 then raise exception 'Expected four activity notifications, got %',n; end if;
 update public.notifications set is_read=true where project_id=p;
 insert into public.push_tokens(token,user_id,platform) values('ExpoPushToken[security-verification]',c,'android');
 insert into public.project_messages(project_id,sender_id,body) values(p,c,'Client reply');
 select count(*) into n from public.notifications where project_id=p;
 if n<>4 then raise exception 'Client reply should not self-notify'; end if;
 denied:=false;
 begin
  update public.notifications set title='Tampered' where project_id=p;
 exception when insufficient_privilege then denied:=true; end;
 if not denied then raise exception 'Notification content mutable'; end if;
 denied:=false;
 begin
  insert into public.project_messages(project_id,sender_id,body) values(p,a,'Spoofed');
 exception when insufficient_privilege then denied:=true; end;
 if not denied then raise exception 'Sender spoofing permitted'; end if;
 perform set_config('request.jwt.claim.sub',outsider::text,true);
 select count(*) into n from public.client_projects where id=p;
 if n<>0 then raise exception 'Project isolation broken'; end if;
 select count(*) into n from public.project_messages where project_id=p;
 if n<>0 then raise exception 'Message isolation broken'; end if;
 select count(*) into n from public.notifications where project_id=p;
 if n<>0 then raise exception 'Notification isolation broken'; end if;
 select count(*) into n from public.push_tokens where token='ExpoPushToken[security-verification]';
 if n<>0 then raise exception 'Push token isolation broken'; end if;
 denied:=false;
 begin
  insert into public.project_messages(project_id,sender_id,body) values(p,outsider,'Unauthorized');
 exception when insufficient_privilege then denied:=true; end;
 if not denied then raise exception 'Unrelated user send allowed'; end if;
 execute 'reset role';
end $$;
rollback;
select 'PASS: admin RPC; client read/reply; four notification triggers; no self-notification; notification content immutable; sender spoofing denied; unrelated project/message/notification/token access denied. All test changes rolled back.' as result;
