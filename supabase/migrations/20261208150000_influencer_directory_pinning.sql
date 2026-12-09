begin;
alter table public.influencer_profiles add column if not exists is_pinned boolean not null default false;
create index if not exists influencer_directory_pinned_order_idx on public.influencer_profiles(site_id,is_pinned desc,display_order,full_name,id);
create table if not exists public.influencer_directory_settings(
 site_id uuid primary key references public.sites(id) on delete cascade,
 sort_mode text not null default 'manual' check(sort_mode in ('manual','followers_desc','followers_asc','name','newest')),
 updated_by uuid,
 updated_at timestamptz not null default now()
);
alter table public.influencer_directory_settings enable row level security;
revoke all on public.influencer_directory_settings from public,anon,authenticated;
grant all on public.influencer_directory_settings to service_role;
-- The existing profile ownership trigger excludes is_pinned from member-editable fields.
commit;
