-- Pins control event-list priority independently from Featured Hero.
begin;
alter table public.events add column if not exists is_pinned boolean not null default false;

create or replace function public.guard_event_pinning()
returns trigger language plpgsql security definer set search_path = public, pg_temp
as $$
begin
  if (tg_op = 'INSERT' and new.is_pinned)
     or (tg_op = 'UPDATE' and new.is_pinned is distinct from old.is_pinned) then
    if coalesce(auth.role(), '') <> 'service_role'
       and not exists (select 1 from public.admins a where a.user_id = auth.uid() and lower(a.role) like '%admin%') then
      raise exception 'Admin access is required to pin events.' using errcode = '42501';
    end if;
    if new.is_pinned and (new.status is distinct from 'approved' or new.visibility is distinct from 'public') then
      raise exception 'Only approved public events can be pinned.' using errcode = '22023';
    end if;
  end if;
  return new;
end;
$$;
revoke all on function public.guard_event_pinning() from public;
drop trigger if exists guard_event_pinning on public.events;
create trigger guard_event_pinning before insert or update on public.events
for each row execute function public.guard_event_pinning();

create or replace function public.set_event_pinned(event_id uuid, target_site_id uuid, pin_value boolean)
returns void language plpgsql security definer set search_path = public, pg_temp
as $$
begin
  if coalesce(auth.role(), '') <> 'service_role'
     and not exists (select 1 from public.admins a where a.user_id = auth.uid() and lower(a.role) like '%admin%') then
    raise exception 'Admin access is required to pin events.' using errcode = '42501';
  end if;
  if pin_value is null then raise exception 'A pin value is required.' using errcode = '22023'; end if;
  update public.events e set is_pinned = pin_value where e.id = event_id and e.site_id = target_site_id;
  if not found then raise exception 'Event not found for this site.' using errcode = 'P0002'; end if;
end;
$$;
revoke all on function public.set_event_pinned(uuid, uuid, boolean) from public;
grant execute on function public.set_event_pinned(uuid, uuid, boolean) to authenticated, service_role;
comment on column public.events.is_pinned is 'Admin-selected events-list priority; independent of homepage featured/featured_order. Does not override approval, visibility or expiry.';
commit;
