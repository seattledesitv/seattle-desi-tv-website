begin;
create table if not exists public.contact_request_conversations (
 request_id uuid primary key references public.contact_requests(id) on delete cascade,
 site_id uuid not null references public.sites(id),
 awaiting_team boolean not null default false,
 updated_at timestamptz not null default now(),
 unique(request_id,site_id)
);
create table if not exists public.contact_request_messages (
 id uuid primary key,
 request_id uuid not null,
 site_id uuid not null,
 direction text not null check(direction in ('outbound','inbound')),
 subject text not null,
 body_html text not null,
 created_by uuid,
 created_at timestamptz not null default now(),
 recipient_email text,
 delivery_state text not null check(delivery_state in ('queued','sending','sent','failed','received')),
 payload jsonb,
 provider_id text,
 error_message text,
 first_attempt_at timestamptz,
 lease_until timestamptz,
 next_attempt_at timestamptz not null default now(),
 attempts integer not null default 0,
 sent_at timestamptz,
 foreign key(request_id,site_id) references public.contact_request_conversations(request_id,site_id) on delete cascade
);
create index if not exists contact_request_messages_history_idx on public.contact_request_messages(site_id,request_id,created_at,id);
create index if not exists contact_request_messages_queue_idx on public.contact_request_messages(delivery_state,next_attempt_at) where direction='outbound';
create table if not exists public.contact_request_reply_links (
 token_hash text primary key check(length(token_hash)=64),
 request_id uuid not null,
 site_id uuid not null,
 recipient_email text not null,
 expires_at timestamptz not null default now()+interval '30 days',
 foreign key(request_id,site_id) references public.contact_request_conversations(request_id,site_id) on delete cascade
);
alter table public.contact_request_conversations enable row level security;
alter table public.contact_request_messages enable row level security;
alter table public.contact_request_reply_links enable row level security;
revoke all on public.contact_request_conversations,public.contact_request_messages,public.contact_request_reply_links from public,anon,authenticated;
grant all on public.contact_request_conversations,public.contact_request_messages,public.contact_request_reply_links to service_role;

create or replace function public.enqueue_contact_reply(target_site uuid,target_request uuid,message_id uuid,actor uuid,message_subject text,message_body text,email_payload jsonb,link_hash text)
returns uuid language plpgsql security definer set search_path=public,pg_temp as $$
declare contact public.contact_requests; existing public.contact_request_messages;
begin
 select * into contact from public.contact_requests where id=target_request and site_id=target_site for update;
 if not found then raise exception 'Contact request not found'; end if;
 select * into existing from public.contact_request_messages where id=message_id;
 if found then
  if existing.request_id<>target_request or existing.site_id<>target_site or existing.created_by is distinct from actor or existing.subject<>message_subject or existing.body_html<>message_body then raise exception 'Message ID already used';end if;
  return existing.id;
 end if;
 if coalesce(trim(contact.email),'')='' or lower(trim(contact.email))<>lower(trim(email_payload->'to'->>0)) then raise exception 'Contact email changed; refresh before sending';end if;
 if length(message_subject)<3 or length(message_subject)>200 or message_subject ~ E'[\r\n]' or length(message_body)>150000 then raise exception 'Invalid message';end if;
 insert into public.contact_request_conversations(request_id,site_id) values(target_request,target_site) on conflict(request_id) do nothing;
 insert into public.contact_request_messages(id,request_id,site_id,direction,subject,body_html,created_by,recipient_email,delivery_state,payload)
 values(message_id,target_request,target_site,'outbound',message_subject,message_body,actor,lower(trim(contact.email)),'queued',email_payload);
 insert into public.contact_request_reply_links(token_hash,request_id,site_id,recipient_email) values(link_hash,target_request,target_site,lower(trim(contact.email)));
 return message_id;
end $$;

create or replace function public.claim_contact_reply(target_site uuid,target_message uuid default null)
returns setof public.contact_request_messages language plpgsql security definer set search_path=public,pg_temp as $$
declare picked uuid;
begin
 update public.contact_request_messages set delivery_state='failed',error_message='Delivery confirmation window expired. Check provider logs before creating a new message.',lease_until=null
 where site_id=target_site and direction='outbound' and delivery_state in ('queued','sending') and first_attempt_at<now()-interval '23 hours' and (lease_until is null or lease_until<now());
 select id into picked from public.contact_request_messages
 where site_id=target_site and direction='outbound' and (target_message is null or id=target_message)
 and ((delivery_state='queued' and next_attempt_at<=now()) or (delivery_state='sending' and lease_until<now()))
 order by created_at,id for update skip locked limit 1;
 if picked is null then return;end if;
 return query update public.contact_request_messages set delivery_state='sending',first_attempt_at=coalesce(first_attempt_at,now()),lease_until=now()+interval '2 minutes',attempts=attempts+1 where id=picked returning *;
end $$;

create or replace function public.finish_contact_reply(target_site uuid,target_message uuid,email_id text)
returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare message public.contact_request_messages;
begin
 update public.contact_request_messages set delivery_state='sent',provider_id=email_id,sent_at=now(),lease_until=null,error_message=null where id=target_message and site_id=target_site and delivery_state in ('sending','sent') returning * into message;
 if not found then raise exception 'Message not claimed';end if;
 -- Preserve needs-reply if a contact replied after this outbound message was composed.
 update public.contact_request_conversations set awaiting_team=exists(select 1 from public.contact_request_messages where request_id=message.request_id and direction='inbound' and created_at>message.created_at),updated_at=now() where request_id=message.request_id and site_id=target_site;
 update public.contact_requests set status='responded',updated_at=now() where id=message.request_id and site_id=target_site and coalesce(status,'new') in ('new','reviewing');
end $$;

create or replace function public.read_contact_conversation(target_site uuid,link_hash text)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare link public.contact_request_reply_links; contact public.contact_requests;
begin
 select * into link from public.contact_request_reply_links where token_hash=link_hash and site_id=target_site and expires_at>now();
 if not found then raise exception 'This reply link is invalid or expired. Please ask the team for a new message.';end if;
 select * into contact from public.contact_requests where id=link.request_id and site_id=target_site and lower(trim(email))=link.recipient_email;
 if not found then raise exception 'This reply link is no longer available.';end if;
 return jsonb_build_object('request',jsonb_build_object('name',contact.name,'interest',contact.interest,'message',contact.message),'messages',coalesce((select jsonb_agg(jsonb_build_object('id',m.id,'direction',m.direction,'subject',m.subject,'body_html',m.body_html,'created_at',m.created_at) order by m.created_at,m.id) from public.contact_request_messages m where m.request_id=link.request_id and m.site_id=target_site and m.delivery_state in ('sent','received')),'[]'::jsonb),'expires_at',link.expires_at);
end $$;

create or replace function public.reply_contact_conversation(target_site uuid,link_hash text,message_id uuid,message_body text)
returns uuid language plpgsql security definer set search_path=public,pg_temp as $$
declare link public.contact_request_reply_links; existing public.contact_request_messages;
begin
 perform public.read_contact_conversation(target_site,link_hash);
 select * into link from public.contact_request_reply_links where token_hash=link_hash and site_id=target_site;
 perform 1 from public.contact_request_conversations where request_id=link.request_id and site_id=target_site for update;
 select * into existing from public.contact_request_messages where id=message_id;
 if found then
  if existing.request_id<>link.request_id or existing.site_id<>target_site or existing.direction<>'inbound' or existing.body_html<>message_body then raise exception 'Message ID already used';end if;
  return message_id;
 end if;
 if length(message_body)<1 or length(message_body)>30000 then raise exception 'Invalid reply';end if;
 if (select count(*) from public.contact_request_messages where request_id=link.request_id and direction='inbound' and created_at>now()-interval '1 hour')>=10 then raise exception 'Please wait before sending more replies.';end if;
 insert into public.contact_request_messages(id,request_id,site_id,direction,subject,body_html,delivery_state) values(message_id,link.request_id,target_site,'inbound','Website reply',message_body,'received');
 update public.contact_request_conversations set awaiting_team=true,updated_at=now() where request_id=link.request_id and site_id=target_site;
 return message_id;
end $$;

revoke all on function public.enqueue_contact_reply(uuid,uuid,uuid,uuid,text,text,jsonb,text),public.claim_contact_reply(uuid,uuid),public.finish_contact_reply(uuid,uuid,text),public.read_contact_conversation(uuid,text),public.reply_contact_conversation(uuid,text,uuid,text) from public,anon,authenticated;
grant execute on function public.enqueue_contact_reply(uuid,uuid,uuid,uuid,text,text,jsonb,text),public.claim_contact_reply(uuid,uuid),public.finish_contact_reply(uuid,uuid,text),public.read_contact_conversation(uuid,text),public.reply_contact_conversation(uuid,text,uuid,text) to service_role;
commit;
