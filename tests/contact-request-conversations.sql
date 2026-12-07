-- Isolated CI fixture, after influencer-communications.sql. Never run on a deployed project.
create table public.contact_requests(id uuid primary key,site_id uuid,name text,email text,interest text,message text,status text,updated_at timestamptz);
insert into public.contact_requests values
('11111111-aaaa-aaaa-aaaa-111111111111','10000000-0000-0000-0000-000000000001','Applicant','applicant@example.com','Volunteer','Original request','new',now()),
('22222222-aaaa-aaaa-aaaa-222222222222','20000000-0000-0000-0000-000000000002','Other','other@example.com','Volunteer','Other market','new',now());
\ir ../supabase/migrations/20261206200000_contact_request_conversations.sql
\ir ../supabase/migrations/20261206200000_contact_request_conversations.sql
select public.enqueue_contact_reply('10000000-0000-0000-0000-000000000001','11111111-aaaa-aaaa-aaaa-111111111111','33333333-aaaa-aaaa-aaaa-333333333333','aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa','Welcome','<p>Hello applicant</p>','{"to":["applicant@example.com"],"subject":"Welcome"}',repeat('a',64));
select public.enqueue_contact_reply('10000000-0000-0000-0000-000000000001','11111111-aaaa-aaaa-aaaa-111111111111','33333333-aaaa-aaaa-aaaa-333333333333','aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa','Welcome','<p>Hello applicant</p>','{"to":["applicant@example.com"],"subject":"Welcome"}',repeat('b',64));
do $$ begin
 if (select count(*) from public.contact_request_messages)<>1 or (select count(*) from public.contact_request_reply_links)<>1 then raise exception 'Duplicate send created new message or link';end if;
 if (select status from public.contact_requests where email='applicant@example.com')<>'new' then raise exception 'Composing marked request responded';end if;
 begin perform public.enqueue_contact_reply('10000000-0000-0000-0000-000000000001','22222222-aaaa-aaaa-aaaa-222222222222',gen_random_uuid(),'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa','Welcome','Hi','{"to":["other@example.com"]}',repeat('c',64));raise exception 'Foreign market allowed';exception when raise_exception then if SQLERRM='Foreign market allowed' then raise;end if;end;
 begin perform public.read_contact_conversation('20000000-0000-0000-0000-000000000002',repeat('a',64));raise exception 'Foreign link allowed';exception when raise_exception then if SQLERRM='Foreign link allowed' then raise;end if;end;
end $$;
set role anon;
do $$ begin
 begin perform * from public.contact_request_messages;raise exception 'Anonymous history read';exception when insufficient_privilege then null;end;
 begin perform public.read_contact_conversation('10000000-0000-0000-0000-000000000001',repeat('a',64));raise exception 'Anonymous RPC access';exception when insufficient_privilege then null;end;
end $$;
reset role;
set role authenticated;
do $$ begin
 begin insert into public.contact_request_conversations(request_id,site_id) values('22222222-aaaa-aaaa-aaaa-222222222222','20000000-0000-0000-0000-000000000002');raise exception 'Client forged conversation';exception when insufficient_privilege then null;end;
end $$;
reset role;
do $$ declare row public.contact_request_messages;begin
 select * into row from public.claim_contact_reply('10000000-0000-0000-0000-000000000001');
 if row.id is null then raise exception 'Queue did not claim';end if;
 if exists(select 1 from public.claim_contact_reply('10000000-0000-0000-0000-000000000001')) then raise exception 'Active lease claimed twice';end if;
 perform public.finish_contact_reply('10000000-0000-0000-0000-000000000001',row.id,'provider-123');
 if (select status from public.contact_requests where id=row.request_id)<>'responded' then raise exception 'Accepted email did not mark responded';end if;
 if jsonb_array_length(public.read_contact_conversation('10000000-0000-0000-0000-000000000001',repeat('a',64))->'messages')<>1 then raise exception 'Public history missing sent message';end if;
end $$;
select public.reply_contact_conversation('10000000-0000-0000-0000-000000000001',repeat('a',64),'44444444-aaaa-aaaa-aaaa-444444444444','<p>I am interested.</p>');
select public.reply_contact_conversation('10000000-0000-0000-0000-000000000001',repeat('a',64),'44444444-aaaa-aaaa-aaaa-444444444444','<p>I am interested.</p>');
do $$ begin
 if (select count(*) from public.contact_request_messages where direction='inbound')<>1 then raise exception 'Duplicate public reply';end if;
 if not (select awaiting_team from public.contact_request_conversations limit 1) then raise exception 'Needs reply not tracked';end if;
 -- Finishing a previously composed outbound must not hide a newer reply.
 perform pg_sleep(0.01);
 update public.contact_request_messages set created_at=now()+interval '1 second' where direction='inbound';
 perform public.finish_contact_reply('10000000-0000-0000-0000-000000000001','33333333-aaaa-aaaa-aaaa-333333333333','provider-123');
 if not (select awaiting_team from public.contact_request_conversations limit 1) then raise exception 'Newer reply hidden';end if;
 update public.contact_requests set email='changed@example.com';
 begin perform public.read_contact_conversation('10000000-0000-0000-0000-000000000001',repeat('a',64));raise exception 'Old email link still allowed';exception when raise_exception then if SQLERRM='Old email link still allowed' then raise;end if;end;
 update public.contact_requests set email='applicant@example.com' where id='11111111-aaaa-aaaa-aaaa-111111111111';
 update public.contact_request_reply_links set expires_at=now()-interval '1 second';
 begin perform public.reply_contact_conversation('10000000-0000-0000-0000-000000000001',repeat('a',64),gen_random_uuid(),'Too late');raise exception 'Expired link allowed';exception when raise_exception then if SQLERRM='Expired link allowed' then raise;end if;end;
end $$;
-- Old provider deduplication windows must not be retried.
update public.contact_request_messages set delivery_state='sending',first_attempt_at=now()-interval '25 hours',lease_until=now()-interval '1 minute' where direction='outbound';
select * from public.claim_contact_reply('10000000-0000-0000-0000-000000000001');
do $$ begin if (select delivery_state from public.contact_request_messages where direction='outbound')<>'failed' then raise exception 'Unsafe old retry';end if;end $$;
