begin;
create table if not exists public.influencer_collaboration_briefs (
 request_id uuid primary key references public.contact_requests(id) on delete cascade,
 site_id uuid not null references public.sites(id),
 brief jsonb not null check(jsonb_typeof(brief)='object'),
 selected_profiles jsonb not null default '[]' check(jsonb_typeof(selected_profiles)='array' and jsonb_array_length(selected_profiles)<=10),
 communication_id uuid references public.influencer_communications(id) on delete set null,
 created_at timestamptz not null default now(),
 notification_claimed_at timestamptz
);
create index if not exists influencer_collaboration_briefs_site_idx on public.influencer_collaboration_briefs(site_id,created_at);
alter table public.influencer_collaboration_briefs enable row level security;
revoke all on public.influencer_collaboration_briefs from public,anon,authenticated;
grant all on public.influencer_collaboration_briefs to service_role;

create or replace function public.submit_influencer_collaboration(target_site uuid,target_request uuid,brief_data jsonb,profile_snapshot jsonb,contact_message text)
returns uuid language plpgsql security definer set search_path=public,pg_temp as $$
declare existing public.influencer_collaboration_briefs;ids uuid[];contact_email text;
begin
 contact_email:=lower(trim(brief_data->>'email'));
 -- Serialize retries and rate checks for the same email in the same market.
 perform pg_advisory_xact_lock(hashtextextended(target_site::text||':'||contact_email,0));
 select * into existing from public.influencer_collaboration_briefs where request_id=target_request;
 if found then
  if existing.site_id<>target_site or existing.brief<>brief_data then raise exception 'This request reference is already in use. Refresh to start a new request.';end if;
  return target_request;
 end if;
 if jsonb_typeof(brief_data)<>'object' or contact_email is null or length(contact_email)>254 or contact_email!~'^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then raise exception 'Invalid collaboration brief';end if;
 if jsonb_typeof(profile_snapshot)<>'array' or jsonb_array_length(profile_snapshot)>10 then raise exception 'Invalid influencer selection';end if;
 select coalesce(array_agg((item->>'id')::uuid),'{}'::uuid[]) into ids from jsonb_array_elements(profile_snapshot) item;
 if cardinality(ids)=0 and coalesce((brief_data->>'helpChoose')::boolean,false)=false then raise exception 'Choose influencers or ask SDTV to recommend';end if;
 if (select count(distinct id) from public.influencer_profiles where site_id=target_site and id=any(ids) and status='approved' and public_listing and receive_collaborations and not email_suppressed)<>cardinality(ids) then raise exception 'Selected influencers are no longer available';end if;
 if (select count(*) from public.influencer_collaboration_briefs where site_id=target_site and lower(brief->>'email')=contact_email and created_at>now()-interval '1 hour')>=5 then raise exception 'Please wait before submitting another collaboration request.';end if;
 insert into public.contact_requests(id,site_id,name,email,phone,interest,message,source,status)
 values(target_request,target_site,(brief_data->>'contactName')||' - '||(brief_data->>'businessName'),contact_email,nullif(brief_data->>'phone',''),'Influencer Coverage - Business',contact_message,'influencer_coverage_request','new');
 insert into public.influencer_collaboration_briefs(request_id,site_id,brief,selected_profiles) values(target_request,target_site,brief_data,profile_snapshot);
 return target_request;
end $$;

create or replace function public.prepare_influencer_collaboration(target_site uuid,target_request uuid,actor uuid,recipients uuid[],draft_subject text,draft_body text,draft_details jsonb)
returns uuid language plpgsql security definer set search_path=public,pg_temp as $$
declare existing public.influencer_collaboration_briefs;draft_id uuid;
begin
 if not exists(select 1 from public.admins where user_id=actor and lower(trim(role))='super_admin') then raise exception 'Super admin access is required' using errcode='42501';end if;
 select * into existing from public.influencer_collaboration_briefs where request_id=target_request and site_id=target_site for update;
 if not found then raise exception 'Collaboration request not found';end if;
 if existing.communication_id is not null then return existing.communication_id;end if;
 if cardinality(recipients)<1 or cardinality(recipients)>10 then raise exception 'Choose 1 to 10 influencers';end if;
 if (select count(distinct id) from public.influencer_profiles where site_id=target_site and id=any(recipients) and status='approved' and receive_collaborations and not email_suppressed)<>cardinality(recipients) then raise exception 'One or more influencers are not eligible for invitations';end if;
 insert into public.influencer_communications(site_id,created_by,subject,body_html,kind,details,selected_ids)
 values(target_site,actor,draft_subject,draft_body,'collaboration',draft_details,recipients) returning id into draft_id;
 update public.influencer_collaboration_briefs set communication_id=draft_id where request_id=target_request and site_id=target_site;
 return draft_id;
end $$;
revoke all on function public.submit_influencer_collaboration(uuid,uuid,jsonb,jsonb,text),public.prepare_influencer_collaboration(uuid,uuid,uuid,uuid[],text,text,jsonb) from public,anon,authenticated;
grant execute on function public.submit_influencer_collaboration(uuid,uuid,jsonb,jsonb,text),public.prepare_influencer_collaboration(uuid,uuid,uuid,uuid[],text,text,jsonb) to service_role;
commit;
