-- Isolated fixture, after the event/press-release SQL tests.
create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz);
create table public.sites(id uuid primary key);
create schema if not exists storage;
create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint);
insert into public.sites values('10000000-0000-0000-0000-000000000001'),('20000000-0000-0000-0000-000000000002');
insert into auth.users values
('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa','admin@example.com',now()),
('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb','creator@example.com',now()),
('cccccccc-cccc-cccc-cccc-cccccccccccc','other@example.com',now()),
('dddddddd-dddd-dddd-dddd-dddddddddddd','super@example.com',now());
insert into public.admins values('dddddddd-dddd-dddd-dddd-dddddddddddd','super_admin');
create table public.influencer_profiles(
 id uuid primary key default gen_random_uuid(),site_id uuid not null references public.sites(id),user_id uuid,email text not null,full_name text not null,
 city text,bio text,instagram_url text,tiktok_url text,youtube_url text,website_url text,photo_url text,niche text,follower_count text,
 status text not null default 'pending',public_listing boolean default false,approved_by text,approved_at timestamptz,
 created_at timestamptz default now(),updated_at timestamptz default now()
);
insert into public.influencer_profiles(id,site_id,user_id,email,full_name,status) values
('11111111-1111-1111-1111-111111111111','10000000-0000-0000-0000-000000000001','bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb','creator@example.com','Creator','approved'),
('22222222-2222-2222-2222-222222222222','10000000-0000-0000-0000-000000000001','cccccccc-cccc-cccc-cccc-cccccccccccc','other@example.com','Other','approved'),
('33333333-3333-3333-3333-333333333333','20000000-0000-0000-0000-000000000002',null,'third@example.com','Other market','approved');
\ir ../supabase/migrations/20261206150000_influencer_profiles_and_communications.sql
\ir ../supabase/migrations/20261206150000_influencer_profiles_and_communications.sql
grant usage on schema public,auth to authenticated;
grant select,insert,update,delete on all tables in schema public to authenticated;
alter table public.influencer_profiles enable row level security;
create policy fixture_profile_access on public.influencer_profiles for all to authenticated using(true) with check(true);
set role authenticated;
select set_config('request.jwt.claim.role','authenticated',false);
select set_config('request.jwt.claim.sub','bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',false);
do $$ begin
 update public.influencer_profiles set photo_url='https://example.com/chosen.jpg',bio='Updated by owner' where id='11111111-1111-1111-1111-111111111111';
 begin update public.influencer_profiles set display_order=1 where id='11111111-1111-1111-1111-111111111111';raise exception 'Owner reordered profile';exception when insufficient_privilege then null;end;
 begin update public.influencer_profiles set status='hidden' where id='11111111-1111-1111-1111-111111111111';raise exception 'Owner changed approval';exception when insufficient_privilege then null;end;
 begin update public.influencer_profiles set approved_by='owner' where id='11111111-1111-1111-1111-111111111111';raise exception 'Owner changed approval metadata';exception when insufficient_privilege then null;end;
 begin update public.influencer_profiles set photo_url='https://example.com/wrong.jpg' where id='22222222-2222-2222-2222-222222222222';raise exception 'Owner edited another profile';exception when insufficient_privilege then null;end;
 begin perform public.queue_influencer_communication(gen_random_uuid(),'10000000-0000-0000-0000-000000000001');raise exception 'Owner queued emails';exception when insufficient_privilege then null;end;
end $$;
select set_config('request.jwt.claim.sub','aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',false);
do $$ begin
 if public.influencer_is_super_admin() then raise exception 'Normal admin gained communications access';end if;
 update public.influencer_profiles set display_order=2 where id='11111111-1111-1111-1111-111111111111';
end $$;
reset role;
select set_config('request.jwt.claim.role','service_role',false);
insert into public.influencer_profiles(id,site_id,email,full_name,status,receive_collaborations,email_suppressed) values
('55555555-5555-5555-5555-555555555555','10000000-0000-0000-0000-000000000001','optout@example.com','Opted out','approved',false,false),
('66666666-6666-6666-6666-666666666666','10000000-0000-0000-0000-000000000001','pending@example.com','Pending','pending',true,false),
('77777777-7777-7777-7777-777777777777','10000000-0000-0000-0000-000000000001','bounce@example.com','Suppressed','approved',true,true);
insert into public.influencer_communications(id,site_id,created_by,subject,body_html,kind,selected_ids) values
('44444444-4444-4444-4444-444444444444','10000000-0000-0000-0000-000000000001','dddddddd-dddd-dddd-dddd-dddddddddddd','Hello creators','<p>Private collaboration</p>','collaboration',array['11111111-1111-1111-1111-111111111111','22222222-2222-2222-2222-222222222222','33333333-3333-3333-3333-333333333333','55555555-5555-5555-5555-555555555555','66666666-6666-6666-6666-666666666666','77777777-7777-7777-7777-777777777777']::uuid[]);
do $$ declare n integer;begin
 n:=public.queue_influencer_communication('44444444-4444-4444-4444-444444444444','10000000-0000-0000-0000-000000000001');
 if n<>2 then raise exception 'Wrong recipient count or market leakage';end if;
 n:=public.queue_influencer_communication('44444444-4444-4444-4444-444444444444','10000000-0000-0000-0000-000000000001');
 if n<>0 or (select count(*) from public.influencer_conversations)<>2 then raise exception 'Duplicate send not idempotent';end if;
end $$;
insert into public.influencer_messages(site_id,conversation_id,direction,body_html)
select site_id,id,'note','Private negotiation note' from public.influencer_conversations;
set role authenticated;
select set_config('request.jwt.claim.role','authenticated',false);
select set_config('request.jwt.claim.sub','bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',false);
do $$ begin
 if (select count(*) from public.influencer_conversations)<>1 then raise exception 'Recipient thread isolation failed';end if;
 if (select count(*) from public.influencer_messages)<>1 then raise exception 'Private notes or other recipient messages leaked';end if;
 if (select count(*) from public.influencer_communications)<>0 then raise exception 'Bulk recipient list leaked';end if;
 begin insert into public.influencer_messages(site_id,conversation_id,direction,body_html) select site_id,id,'outbound','Forged' from public.influencer_conversations;raise exception 'Client forged outbound message';exception when insufficient_privilege then null;end;
end $$;
select set_config('request.jwt.claim.sub','aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',false);
do $$ begin if (select count(*) from public.influencer_conversations)<>0 then raise exception 'Normal admin read private threads';end if;end $$;
select set_config('request.jwt.claim.sub','dddddddd-dddd-dddd-dddd-dddddddddddd',false);
do $$ begin if (select count(*) from public.influencer_conversations)<>2 or (select count(*) from public.influencer_messages)<>4 then raise exception 'Super admin history incomplete';end if;end $$;
reset role;
select set_config('request.jwt.claim.role','service_role',false);
do $$ declare item public.influencer_email_outbox;next_item public.influencer_email_outbox;tid uuid;mid uuid;begin
 select * into item from public.claim_influencer_email('10000000-0000-0000-0000-000000000001');
 select * into next_item from public.claim_influencer_email('10000000-0000-0000-0000-000000000001');
 if item.id is null or next_item.id is null or item.id=next_item.id then raise exception 'Outbox lease did not isolate claims';end if;
 update public.influencer_email_outbox set first_attempt_at=now()-interval '25 hours',lease_until=now()-interval '1 minute' where id=item.id;
 perform public.claim_influencer_email('10000000-0000-0000-0000-000000000001');
 if (select state from public.influencer_email_outbox where id=item.id)<>'uncertain' then raise exception 'Unsafe retry after provider deduplication window';end if;
 select id into tid from public.influencer_conversations where profile_id='11111111-1111-1111-1111-111111111111';
 mid:=public.persist_influencer_reply(tid,'10000000-0000-0000-0000-000000000001','bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb','inbound','Interested','{}','interested','{}');
 if (select response_status from public.influencer_conversations where id=tid)<>'interested' or not exists(select 1 from public.influencer_messages where id=mid) then raise exception 'Reply transaction failed';end if;
end $$;
do $$ declare old_delivery uuid;first_retry uuid;second_retry uuid;begin
 select id into old_delivery from public.influencer_email_outbox where state='sending' limit 1;
 update public.influencer_email_outbox set state='failed' where id=old_delivery;
 first_retry:=public.retry_influencer_delivery(old_delivery,'10000000-0000-0000-0000-000000000001','dddddddd-dddd-dddd-dddd-dddddddddddd');
 second_retry:=public.retry_influencer_delivery(old_delivery,'10000000-0000-0000-0000-000000000001','dddddddd-dddd-dddd-dddd-dddddddddddd');
 if first_retry is null or first_retry<>second_retry then raise exception 'Explicit retry duplicated delivery';end if;
end $$;
\ir ../supabase/migrations/20261206150000_influencer_profiles_and_communications.sql
do $$ begin if (select count(*) from public.influencer_conversations)<>2 then raise exception 'Repeat migration lost history';end if;end $$;
