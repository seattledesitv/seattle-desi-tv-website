-- Isolated CI fixture after managed-influencer-requests.sql.
select set_config('request.jwt.claim.role','service_role',false);
\ir ../supabase/migrations/20261208150000_influencer_directory_pinning.sql
\ir ../supabase/migrations/20261208150000_influencer_directory_pinning.sql
insert into public.influencer_directory_settings(site_id,sort_mode) values('10000000-0000-0000-0000-000000000001','followers_desc'),('20000000-0000-0000-0000-000000000002','manual');
update public.influencer_profiles set is_pinned=true where id='11111111-1111-1111-1111-111111111111';
select set_config('request.jwt.claim.role','authenticated',false);
select set_config('request.jwt.claim.sub','bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',false);
set role authenticated;
do $$ begin
 begin update public.influencer_profiles set is_pinned=false where id='11111111-1111-1111-1111-111111111111';raise exception 'Owner changed pin';exception when insufficient_privilege then null;end;
 begin update public.influencer_directory_settings set sort_mode='manual';raise exception 'Client changed market defaults';exception when insufficient_privilege then null;end;
 -- Editing ordinary profile fields remains supported.
 update public.influencer_profiles set bio='Owner can still edit biography' where id='11111111-1111-1111-1111-111111111111';
end $$;
reset role;
select set_config('request.jwt.claim.sub','aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',false);
set role authenticated;
update public.influencer_profiles set is_pinned=false where id='11111111-1111-1111-1111-111111111111';
reset role;
do $$ begin
 if (select is_pinned from public.influencer_profiles where id='11111111-1111-1111-1111-111111111111') then raise exception 'Admin could not change pin';end if;
 if (select sort_mode from public.influencer_directory_settings where site_id='20000000-0000-0000-0000-000000000002')<>'manual' then raise exception 'Other market default changed';end if;
 begin update public.influencer_directory_settings set sort_mode='invalid';raise exception 'Invalid sort accepted';exception when check_violation then null;end;
end $$;
