-- Isolated CI fixture after contact-request-conversations.sql. Never run on a deployed project.
select set_config('request.jwt.claim.role','service_role',false);
alter table public.contact_requests add column if not exists phone text;
alter table public.contact_requests add column if not exists source text;
alter table public.influencer_profiles add column if not exists public_listing boolean default false;
update public.influencer_profiles set public_listing=true;
\ir ../supabase/migrations/20261208120000_managed_influencer_collaboration.sql
\ir ../supabase/migrations/20261208120000_managed_influencer_collaboration.sql
select public.submit_influencer_collaboration('10000000-0000-0000-0000-000000000001','55555555-aaaa-aaaa-aaaa-555555555555','{"request_id":"55555555-aaaa-aaaa-aaaa-555555555555","contactName":"Requester","businessName":"Business","email":"client@example.com","phone":"555","helpChoose":false}','[{"id":"11111111-1111-1111-1111-111111111111","full_name":"Creator"}]','Campaign details');
select public.submit_influencer_collaboration('10000000-0000-0000-0000-000000000001','55555555-aaaa-aaaa-aaaa-555555555555','{"request_id":"55555555-aaaa-aaaa-aaaa-555555555555","contactName":"Requester","businessName":"Business","email":"client@example.com","phone":"555","helpChoose":false}','[{"id":"11111111-1111-1111-1111-111111111111","full_name":"Creator"}]','Campaign details');
do $$ begin
 if (select count(*) from public.contact_requests where id='55555555-aaaa-aaaa-aaaa-555555555555')<>1 then raise exception 'Retry duplicated contact request';end if;
 if (select communication_id from public.influencer_collaboration_briefs limit 1) is not null then raise exception 'Submission contacted creators';end if;
 begin perform public.submit_influencer_collaboration('10000000-0000-0000-0000-000000000001',gen_random_uuid(),'{"contactName":"Requester","businessName":"Business","email":"foreign@example.com","helpChoose":false}','[{"id":"33333333-3333-3333-3333-333333333333","full_name":"Other market"}]','Details');raise exception 'Foreign creator accepted';exception when raise_exception then if SQLERRM='Foreign creator accepted' then raise;end if;end;
 update public.influencer_profiles set receive_collaborations=false where id='22222222-2222-2222-2222-222222222222';
 begin perform public.submit_influencer_collaboration('10000000-0000-0000-0000-000000000001',gen_random_uuid(),'{"contactName":"Requester","businessName":"Business","email":"optout@example.com","helpChoose":false}','[{"id":"22222222-2222-2222-2222-222222222222","full_name":"Opted out"}]','Details');raise exception 'Opt-out ignored';exception when raise_exception then if SQLERRM='Opt-out ignored' then raise;end if;end;
end $$;
set role anon;
do $$ begin
 begin perform * from public.influencer_collaboration_briefs;raise exception 'Anonymous brief read';exception when insufficient_privilege then null;end;
 begin perform public.submit_influencer_collaboration('10000000-0000-0000-0000-000000000001',gen_random_uuid(),'{}','[]','Details');raise exception 'Anonymous bypassed server';exception when insufficient_privilege then null;end;
end $$;
reset role;
set role authenticated;
do $$ begin
 begin update public.influencer_collaboration_briefs set communication_id=null;raise exception 'Client edited private brief';exception when insufficient_privilege then null;end;
end $$;
reset role;
do $$ declare first_id uuid;second_id uuid;before_count integer;begin
 select count(*) into before_count from public.influencer_conversations;
 begin perform public.prepare_influencer_collaboration('10000000-0000-0000-0000-000000000001','55555555-aaaa-aaaa-aaaa-555555555555','aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',array['11111111-1111-1111-1111-111111111111']::uuid[],'Opportunity','<p>Brief</p>','{}');raise exception 'Non-super prepared invitation';exception when insufficient_privilege then null;end;
 first_id:=public.prepare_influencer_collaboration('10000000-0000-0000-0000-000000000001','55555555-aaaa-aaaa-aaaa-555555555555','dddddddd-dddd-dddd-dddd-dddddddddddd',array['11111111-1111-1111-1111-111111111111']::uuid[],'Opportunity','<p>Brief</p>','{}');
 second_id:=public.prepare_influencer_collaboration('10000000-0000-0000-0000-000000000001','55555555-aaaa-aaaa-aaaa-555555555555','dddddddd-dddd-dddd-dddd-dddddddddddd',array['11111111-1111-1111-1111-111111111111']::uuid[],'Opportunity','<p>Brief</p>','{}');
 if first_id<>second_id or (select state from public.influencer_communications where id=first_id)<>'draft' then raise exception 'Draft preparation not idempotent';end if;
 if (select count(*) from public.influencer_conversations)<>before_count then raise exception 'Draft preparation sent outreach';end if;
 perform public.queue_influencer_communication(first_id,'10000000-0000-0000-0000-000000000001');
 if not exists(select 1 from public.influencer_conversations where communication_id=first_id) then raise exception 'Approved send did not use tracked conversations';end if;
end $$;
select public.submit_influencer_collaboration('10000000-0000-0000-0000-000000000001','66666666-aaaa-aaaa-aaaa-666666666666','{"contactName":"Requester","businessName":"Business","email":"recommend@example.com","helpChoose":true}','[]','Help me choose');
do $$ begin
 if (select jsonb_array_length(selected_profiles) from public.influencer_collaboration_briefs where request_id='66666666-aaaa-aaaa-aaaa-666666666666')<>0 then raise exception 'Recommendations required a selection';end if;
end $$;
