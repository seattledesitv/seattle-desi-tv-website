-- CI only; auth helpers, roles and public.admins are initialized by the press-release SQL suite.
create table public.events(
 id uuid primary key default gen_random_uuid(),
 site_id uuid not null default '10000000-0000-0000-0000-000000000001',
 title text not null default 'Test event',
 date date not null default current_date,
 end_date date,
 status text not null default 'pending',
 visibility text not null default 'public',
 featured boolean not null default false,
 featured_order integer not null default 0
);
alter table public.events enable row level security;
insert into public.events(id,date,end_date,status,featured,featured_order) values
('11111111-1111-1111-1111-111111111111',current_date+1,current_date+3,'approved',true,7),
('22222222-2222-2222-2222-222222222222',current_date+1,null,'pending',false,0),
('33333333-3333-3333-3333-333333333333',current_date-10,current_date-9,'approved',false,0);
insert into public.events(id,date,status,visibility) values
('44444444-4444-4444-4444-444444444444',current_date+1,'approved','unlisted');
insert into public.events(id,site_id,date,status) values
('66666666-6666-6666-6666-666666666666','20000000-0000-0000-0000-000000000002',current_date+1,'approved');
\ir ../supabase/migrations/20261206120000_add_event_pinning.sql
\ir ../supabase/migrations/20261206120000_add_event_pinning.sql
grant select,insert,update on public.events to authenticated;
create policy ci_event_owner_access on public.events for all to authenticated using(true) with check(true);
do $$ begin
 if exists(select 1 from public.events where is_pinned) then raise exception 'Existing events auto-pinned'; end if;
 if has_function_privilege('anon','public.set_event_pinned(uuid,uuid,boolean)','EXECUTE') then raise exception 'Anonymous RPC allowed'; end if;
end $$;
set role authenticated;
select set_config('request.jwt.claim.role','authenticated',false);
select set_config('request.jwt.claim.sub','bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',false);
do $$ begin
 begin
  perform public.set_event_pinned('11111111-1111-1111-1111-111111111111','10000000-0000-0000-0000-000000000001',true);
  raise exception 'Owner RPC allowed';
 exception when insufficient_privilege then null; end;
 begin
  update public.events set is_pinned=true where id='11111111-1111-1111-1111-111111111111';
  raise exception 'Direct owner pin allowed';
 exception when insufficient_privilege then null; end;
 begin
  insert into public.events(status,is_pinned) values('approved',true);
  raise exception 'Owner inserted pinned event';
 exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claim.sub','aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',false);
select public.set_event_pinned('11111111-1111-1111-1111-111111111111','10000000-0000-0000-0000-000000000001',true);
select public.set_event_pinned('33333333-3333-3333-3333-333333333333','10000000-0000-0000-0000-000000000001',true);
select public.set_event_pinned('66666666-6666-6666-6666-666666666666','20000000-0000-0000-0000-000000000002',true);
do $$ begin
 if not exists(select 1 from public.events where id='11111111-1111-1111-1111-111111111111' and is_pinned and featured and featured_order=7) then raise exception 'Pin changed Featured Hero state'; end if;
 if exists(select 1 from public.events where id='33333333-3333-3333-3333-333333333333' and status='approved' and visibility='public' and coalesce(end_date,date)>=current_date) then raise exception 'Pin revived expired event'; end if;
 begin
  perform public.set_event_pinned('22222222-2222-2222-2222-222222222222','10000000-0000-0000-0000-000000000001',true);
  raise exception 'Draft pin allowed';
 exception when invalid_parameter_value then null; end;
 begin
  perform public.set_event_pinned('44444444-4444-4444-4444-444444444444','10000000-0000-0000-0000-000000000001',true);
  raise exception 'Unlisted pin allowed';
 exception when invalid_parameter_value then null; end;
 begin
  perform public.set_event_pinned('11111111-1111-1111-1111-111111111111','20000000-0000-0000-0000-000000000002',false);
  raise exception 'Wrong-site update allowed';
 exception when no_data_found then null; end;
 begin
  perform public.set_event_pinned('11111111-1111-1111-1111-111111111111','10000000-0000-0000-0000-000000000001',null);
  raise exception 'Null pin allowed';
 exception when invalid_parameter_value then null; end;
end $$;
select public.set_event_pinned('11111111-1111-1111-1111-111111111111','10000000-0000-0000-0000-000000000001',false);
do $$ begin
 if not exists(select 1 from public.events where id='11111111-1111-1111-1111-111111111111' and not is_pinned and featured and featured_order=7) then raise exception 'Unpin failed or changed Hero'; end if;
end $$;
select public.set_event_pinned('11111111-1111-1111-1111-111111111111','10000000-0000-0000-0000-000000000001',true);
select set_config('request.jwt.claim.sub','bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',false);
do $$ begin
 begin
  update public.events set is_pinned=false where id='11111111-1111-1111-1111-111111111111';
  raise exception 'Owner unpin allowed';
 exception when insufficient_privilege then null; end;
 update public.events set title='Owner edit',status='pending' where id='11111111-1111-1111-1111-111111111111';
 if exists(select 1 from public.events where id='11111111-1111-1111-1111-111111111111' and status='approved') then raise exception 'Pin bypassed moderation'; end if;
end $$;
reset role;
\ir ../supabase/migrations/20261206120000_add_event_pinning.sql
do $$ begin
 if not exists(select 1 from public.events where id='66666666-6666-6666-6666-666666666666' and is_pinned) then raise exception 'Migration reset pin'; end if;
 if not(select relrowsecurity from pg_class where oid='public.events'::regclass) then raise exception 'RLS disabled'; end if;
end $$;
