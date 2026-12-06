begin;

alter table public.influencer_profiles add column if not exists display_order integer not null default 1000;
alter table public.influencer_profiles add column if not exists receive_announcements boolean not null default true;
alter table public.influencer_profiles add column if not exists receive_collaborations boolean not null default true;
alter table public.influencer_profiles add column if not exists email_suppressed boolean not null default false;
create index if not exists influencer_directory_order_idx on public.influencer_profiles(site_id,display_order,full_name,id);

create or replace function public.influencer_is_super_admin() returns boolean
language sql stable security definer set search_path=public,pg_temp as $$
 select exists(select 1 from public.admins where user_id=auth.uid() and lower(trim(role))='super_admin');
$$;
create or replace function public.influencer_owns_profile(profile_id uuid) returns boolean
language sql stable security definer set search_path=public,pg_temp as $$
 select exists(select 1 from public.influencer_profiles p where p.id=profile_id and
  (p.user_id=auth.uid() or (p.user_id is null and exists(select 1 from auth.users u where u.id=auth.uid() and u.email_confirmed_at is not null and lower(u.email)=lower(p.email)))));
$$;
revoke all on function public.influencer_is_super_admin(),public.influencer_owns_profile(uuid) from public;
grant execute on function public.influencer_is_super_admin(),public.influencer_owns_profile(uuid) to authenticated,service_role;

create or replace function public.guard_influencer_profile_changes() returns trigger
language plpgsql security definer set search_path=public,pg_temp as $$
declare admin_access boolean;
begin
 admin_access := auth.role()='service_role' or exists(select 1 from public.admins where user_id=auth.uid() and lower(role) like '%admin%');
 if admin_access then return new; end if;
 if tg_op='INSERT' then
   if new.user_id is distinct from auth.uid() or not exists(select 1 from auth.users u where u.id=auth.uid() and u.email_confirmed_at is not null and lower(u.email)=lower(new.email)) then raise exception 'Verified profile ownership is required' using errcode='42501'; end if;
   if new.status is distinct from 'pending' or new.display_order<>1000 or new.email_suppressed or new.approved_by is not null or new.approved_at is not null then raise exception 'Profile approval and ordering require an administrator' using errcode='42501'; end if;
 else
   if not public.influencer_owns_profile(old.id) then raise exception 'Profile ownership is required' using errcode='42501'; end if;
   if (to_jsonb(new)-array['full_name','city','bio','instagram_url','tiktok_url','youtube_url','website_url','photo_url','niche','follower_count','public_listing','receive_announcements','receive_collaborations','updated_at']) is distinct from (to_jsonb(old)-array['full_name','city','bio','instagram_url','tiktok_url','youtube_url','website_url','photo_url','niche','follower_count','public_listing','receive_announcements','receive_collaborations','updated_at']) then raise exception 'Account, approval and ordering fields require an administrator' using errcode='42501'; end if;
 end if;
 return new;
end; $$;
revoke all on function public.guard_influencer_profile_changes() from public;
drop trigger if exists guard_influencer_profile_changes on public.influencer_profiles;
create trigger guard_influencer_profile_changes before insert or update on public.influencer_profiles for each row execute function public.guard_influencer_profile_changes();

create table if not exists public.influencer_communications (
 id uuid primary key default gen_random_uuid(), site_id uuid not null references public.sites(id), created_by uuid not null references auth.users(id),
 subject text not null, body_html text not null, kind text not null check(kind in ('announcement','collaboration','rate_request','policy')),
 details jsonb not null default '{}', attachment_ids uuid[] not null default '{}', deadline timestamptz,
 state text not null default 'draft' check(state in ('draft','sent')), selected_ids uuid[] not null default '{}',
 created_at timestamptz not null default now(), sent_at timestamptz
);
create table if not exists public.influencer_conversations (
 id uuid primary key default gen_random_uuid(), communication_id uuid not null references public.influencer_communications(id),
 site_id uuid not null references public.sites(id), profile_id uuid not null references public.influencer_profiles(id),
 recipient_email text not null, recipient_name text not null, subject text not null, kind text not null,
 details jsonb not null default '{}', deadline timestamptz, reply_token uuid not null default gen_random_uuid() unique,
 response_status text not null default 'awaiting_reply' check(response_status in ('awaiting_reply','replied','interested','declined','needs_details','rate_submitted','acknowledged')),
 response_data jsonb not null default '{}', acknowledged_at timestamptz, read_at timestamptz, last_message_at timestamptz not null default now(),
 created_at timestamptz not null default now(), unique(communication_id,profile_id)
);
create table if not exists public.influencer_messages (
 id uuid primary key default gen_random_uuid(), conversation_id uuid not null references public.influencer_conversations(id),
 site_id uuid not null references public.sites(id), sender_user_id uuid references auth.users(id),
 direction text not null check(direction in ('outbound','inbound','note')), body_html text not null,
 attachment_ids uuid[] not null default '{}', source text not null default 'portal', provider_id text unique,
 created_at timestamptz not null default now()
);
create table if not exists public.influencer_email_outbox (
 id uuid primary key default gen_random_uuid(), message_id uuid not null unique references public.influencer_messages(id),
 site_id uuid not null references public.sites(id), recipient_email text not null, subject text not null,
 state text not null default 'queued' check(state in ('queued','sending','sent','delivered','bounced','complained','failed','uncertain','cancelled')),
 provider_id text unique, attempts integer not null default 0, first_attempt_at timestamptz, lease_until timestamptz,
 error_message text, payload jsonb, retried_as uuid, created_at timestamptz not null default now(), sent_at timestamptz, delivered_at timestamptz
);
create table if not exists public.influencer_communication_assets (
 id uuid primary key default gen_random_uuid(), site_id uuid not null references public.sites(id), created_by uuid references auth.users(id),
 conversation_id uuid references public.influencer_conversations(id), storage_path text not null unique, filename text not null, content_type text not null,
 created_at timestamptz not null default now()
);
create table if not exists public.influencer_email_events (
 id text primary key, event_type text not null, provider_id text, occurred_at timestamptz not null, created_at timestamptz not null default now()
);
create index if not exists influencer_conversations_site_recent_idx on public.influencer_conversations(site_id,last_message_at desc);
create index if not exists influencer_conversations_profile_idx on public.influencer_conversations(profile_id);
create index if not exists influencer_messages_thread_idx on public.influencer_messages(conversation_id,created_at);
create index if not exists influencer_outbox_pending_idx on public.influencer_email_outbox(site_id,state,created_at);

create or replace function public.influencer_can_read_conversation(thread_id uuid) returns boolean
language sql stable security definer set search_path=public,pg_temp as $$
 select exists(select 1 from public.influencer_conversations c where c.id=thread_id and (public.influencer_is_super_admin() or public.influencer_owns_profile(c.profile_id)));
$$;
revoke all on function public.influencer_can_read_conversation(uuid) from public;
grant execute on function public.influencer_can_read_conversation(uuid) to authenticated,service_role;

alter table public.influencer_communications enable row level security;
alter table public.influencer_conversations enable row level security;
alter table public.influencer_messages enable row level security;
alter table public.influencer_email_outbox enable row level security;
alter table public.influencer_communication_assets enable row level security;
alter table public.influencer_email_events enable row level security;
drop policy if exists influencer_campaign_read on public.influencer_communications;
create policy influencer_campaign_read on public.influencer_communications for select to authenticated using(public.influencer_is_super_admin());
drop policy if exists influencer_conversation_read on public.influencer_conversations;
create policy influencer_conversation_read on public.influencer_conversations for select to authenticated using(public.influencer_can_read_conversation(id));
drop policy if exists influencer_message_read on public.influencer_messages;
create policy influencer_message_read on public.influencer_messages for select to authenticated using(public.influencer_can_read_conversation(conversation_id) and (direction<>'note' or public.influencer_is_super_admin()));
drop policy if exists influencer_outbox_read on public.influencer_email_outbox;
create policy influencer_outbox_read on public.influencer_email_outbox for select to authenticated using(public.influencer_is_super_admin());
drop policy if exists influencer_asset_read on public.influencer_communication_assets;
create policy influencer_asset_read on public.influencer_communication_assets for select to authenticated using(public.influencer_is_super_admin() or (conversation_id is not null and public.influencer_can_read_conversation(conversation_id)));
-- Intentionally no client insert/update/delete policies: authenticated server routes authorize all mutations.

insert into storage.buckets(id,name,public,file_size_limit) values('influencer-private','influencer-private',false,10485760) on conflict(id) do nothing;
-- No storage object policies: private files are served only through authorized, short-lived signed URLs.

create or replace function public.queue_influencer_communication(campaign_id uuid, target_site_id uuid) returns integer
language plpgsql security definer set search_path=public,pg_temp as $$
declare campaign public.influencer_communications; person public.influencer_profiles; thread_id uuid; message_id uuid; total integer:=0;
begin
 if auth.role() is distinct from 'service_role' then raise exception 'Server only' using errcode='42501'; end if;
 select * into campaign from public.influencer_communications where id=campaign_id and site_id=target_site_id for update;
 if not found then raise exception 'Communication not found'; end if;
 if campaign.state='sent' then return 0; end if;
 for person in select distinct on (lower(email)) * from public.influencer_profiles where site_id=target_site_id and id=any(campaign.selected_ids) and status='approved' and not email_suppressed and case when campaign.kind in ('collaboration','rate_request') then receive_collaborations else receive_announcements end order by lower(email),id loop
  insert into public.influencer_conversations(communication_id,site_id,profile_id,recipient_email,recipient_name,subject,kind,details,deadline)
   values(campaign.id,target_site_id,person.id,person.email,person.full_name,campaign.subject,campaign.kind,campaign.details,campaign.deadline) returning id into thread_id;
  insert into public.influencer_messages(conversation_id,site_id,sender_user_id,direction,body_html,attachment_ids)
   values(thread_id,target_site_id,campaign.created_by,'outbound',campaign.body_html,campaign.attachment_ids) returning id into message_id;
  insert into public.influencer_email_outbox(message_id,site_id,recipient_email,subject) values(message_id,target_site_id,person.email,campaign.subject);
  total:=total+1;
 end loop;
 if total=0 then raise exception 'No eligible recipients remain. Check approvals and contact preferences.'; end if;
 update public.influencer_communications set state='sent',sent_at=now() where id=campaign.id;
 return total;
end; $$;

create or replace function public.claim_influencer_email(target_site_id uuid) returns setof public.influencer_email_outbox
language plpgsql security definer set search_path=public,pg_temp as $$
declare item public.influencer_email_outbox;
begin
 if auth.role() is distinct from 'service_role' then raise exception 'Server only' using errcode='42501'; end if;
 -- Resend idempotency expires after 24 hours. Never automatically retry an ambiguous send after that window.
 update public.influencer_email_outbox set state='uncertain',error_message='Delivery uncertain after retry window; inspect provider before resending.' where site_id=target_site_id and state='sending' and first_attempt_at<now()-interval '23 hours';
 select * into item from public.influencer_email_outbox where site_id=target_site_id and (state='queued' or (state='sending' and lease_until<now())) order by created_at for update skip locked limit 1;
 if not found then return; end if;
 update public.influencer_email_outbox set state='sending',attempts=attempts+1,first_attempt_at=coalesce(first_attempt_at,now()),lease_until=now()+interval '2 minutes' where id=item.id returning * into item;
 return next item;
end; $$;
revoke all on function public.queue_influencer_communication(uuid,uuid),public.claim_influencer_email(uuid) from public,anon,authenticated;
grant execute on function public.queue_influencer_communication(uuid,uuid),public.claim_influencer_email(uuid) to service_role;
comment on table public.influencer_communications is 'Super-admin outreach drafts and immutable recipient snapshots; one private conversation per recipient.';

create or replace function public.persist_influencer_reply(target_thread uuid,target_site_id uuid,actor_id uuid,reply_direction text,reply_body text,reply_attachments uuid[],next_response text,response_details jsonb) returns uuid
language plpgsql security definer set search_path=public,pg_temp as $$
declare thread public.influencer_conversations; message_id uuid;
begin
 if auth.role() is distinct from 'service_role' then raise exception 'Server only' using errcode='42501'; end if;
 select * into thread from public.influencer_conversations where id=target_thread and site_id=target_site_id for update;
 if not found then raise exception 'Conversation not found'; end if;
 insert into public.influencer_messages(site_id,conversation_id,sender_user_id,direction,body_html,attachment_ids)
 values(target_site_id,target_thread,actor_id,reply_direction,reply_body,reply_attachments) returning id into message_id;
 update public.influencer_conversations set last_message_at=now(),
 response_status=case when reply_direction='inbound' then next_response else response_status end,
 response_data=case when reply_direction='inbound' then response_details else response_data end,
 acknowledged_at=case when reply_direction='inbound' and next_response='acknowledged' then now() else acknowledged_at end
 where id=target_thread;
 if reply_direction='outbound' then insert into public.influencer_email_outbox(message_id,site_id,recipient_email,subject)
 values(message_id,target_site_id,thread.recipient_email,'Re: '||thread.subject); end if;
 return message_id;
end; $$;
revoke all on function public.persist_influencer_reply(uuid,uuid,uuid,text,text,uuid[],text,jsonb) from public,anon,authenticated;
grant execute on function public.persist_influencer_reply(uuid,uuid,uuid,text,text,uuid[],text,jsonb) to service_role;


create or replace function public.retry_influencer_delivery(delivery_id uuid,target_site_id uuid,actor_id uuid) returns uuid
language plpgsql security definer set search_path=public,pg_temp as $$
declare item public.influencer_email_outbox; original public.influencer_messages; next_message uuid; next_delivery uuid;
begin
 if auth.role() is distinct from 'service_role' then raise exception 'Server only' using errcode='42501'; end if;
 select * into item from public.influencer_email_outbox where id=delivery_id and site_id=target_site_id for update;
 if not found or item.state<>'failed' then raise exception 'Only a confirmed failed delivery can be retried'; end if;
 if item.retried_as is not null then return item.retried_as; end if;
 select * into original from public.influencer_messages where id=item.message_id;
 insert into public.influencer_messages(site_id,conversation_id,sender_user_id,direction,body_html,attachment_ids,source)
 values(target_site_id,original.conversation_id,actor_id,'outbound',original.body_html,original.attachment_ids,'retry') returning id into next_message;
 insert into public.influencer_email_outbox(site_id,message_id,recipient_email,subject) values(target_site_id,next_message,item.recipient_email,item.subject) returning id into next_delivery;
 update public.influencer_email_outbox set retried_as=next_delivery where id=item.id;
 return next_delivery;
end; $$;
revoke all on function public.retry_influencer_delivery(uuid,uuid,uuid) from public,anon,authenticated;
grant execute on function public.retry_influencer_delivery(uuid,uuid,uuid) to service_role;

commit;
