-- Add banner campaigns to the existing announcement model. Legacy message broadcasts are preserved.
alter table public.announcements
  add column content_kind text not null default 'message' check (content_kind in ('message','notice','promotion')),
  add column placements text[] not null default '{}',
  add column sponsor_name text not null default '',
  add column cta_kind text not null default 'none' check (cta_kind in ('none','external_url','internal_route','call','whatsapp')),
  add column cta_label text not null default '',
  add column cta_target text not null default '',
  add column image_path text not null default '',
  add column image_alt text not null default '',
  add column home_focal integer not null default 50 check (home_focal between 0 and 100),
  add column booking_focal integer not null default 50 check (booking_focal between 0 and 100),
  add column display_start_at timestamptz,
  add column display_end_at timestamptz,
  add column event_start_at timestamptz,
  add column event_end_at timestamptz,
  add column disclaimer text not null default '',
  add column importance text not null default 'normal' check (importance in ('normal','high')),
  add column hide_hero_cta boolean not null default false,
  add column maintenance_block_id uuid references public.maintenance_blocks(id),
  add column is_draft boolean not null default true,
  add column is_paused boolean not null default false,
  add column priority integer not null default 0 check (priority between 0 and 100),
  add column revision integer not null default 1,
  add column updated_at timestamptz not null default now(),
  add column deleted_at timestamptz,
  add constraint campaign_placements check (placements <@ array['customer_home_hero','booking_top_banner']::text[]),
  add constraint campaign_window check (display_end_at is null or (display_start_at is not null and display_end_at > display_start_at)),
  add constraint campaign_event_window check (event_end_at is null or (event_start_at is not null and event_end_at > event_start_at));

create function private.can_manage_campaigns() returns boolean language sql stable security definer set search_path='' as $$
  select auth.uid() is not null and exists(select 1 from public.profiles where id=(select auth.uid()) and role in ('admin','manager') and not is_blocked);
$$;
revoke all on function private.can_manage_campaigns() from public;
grant execute on function private.can_manage_campaigns() to authenticated,anon;
-- Public banner reads are deliberately exposed only through a column-limited invoker function.
create policy public_campaign_read on public.announcements for select to anon
  using(content_kind in ('notice','promotion') and not is_draft and not is_paused and deleted_at is null and display_start_at<=now() and (display_end_at is null or now()<display_end_at));
grant select(id,title,message,content_kind,placements,sponsor_name,cta_kind,cta_label,cta_target,image_path,image_alt,home_focal,booking_focal,display_start_at,display_end_at,event_start_at,event_end_at,disclaimer,hide_hero_cta,importance,priority,is_draft,is_paused,deleted_at,created_at) on public.announcements to anon;
-- Authenticated customers need the same eligible public data, without bypassing the restrictive write guard.
create policy campaign_write_guard on public.announcements as restrictive for insert to authenticated with check(content_kind='message' or (select private.can_manage_campaigns()));
create policy campaign_update_guard on public.announcements as restrictive for update to authenticated using(content_kind='message' or (select private.can_manage_campaigns())) with check(content_kind='message' or (select private.can_manage_campaigns()));
create policy campaign_delete_guard on public.announcements as restrictive for delete to authenticated using(content_kind='message' or (select private.can_manage_campaigns()));
create policy authenticated_campaign_read on public.announcements for select to authenticated
  using(content_kind in ('notice','promotion') and not is_draft and not is_paused and deleted_at is null and display_start_at<=now() and (display_end_at is null or now()<display_end_at));
-- A staff customer-management permission must not reveal draft partner creatives.
create policy campaign_read_guard on public.announcements as restrictive for select to authenticated
  using(content_kind='message' or (select private.can_manage_campaigns()) or (not is_draft and not is_paused and deleted_at is null and display_start_at<=now() and (display_end_at is null or now()<display_end_at)));

create function private.validate_campaign() returns trigger language plpgsql set search_path='' as $$
begin
  if tg_op='UPDATE' and old.content_kind<>'message' and new.content_kind='message' then raise exception 'Campaigns cannot become message broadcasts'; end if;
  if new.content_kind='message' then return new; end if;
  if not private.can_manage_campaigns() then raise exception 'Administrator or manager access required'; end if;
  if length(new.title)>100 or length(new.message)>200 or length(new.sponsor_name)>100 or length(new.image_alt)>200 or length(new.disclaimer)>2000 then raise exception 'Campaign text is too long'; end if;
  if new.image_path<>'' and (new.image_path !~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(png|jpg|jpeg|webp)$' or not exists(select 1 from storage.objects where bucket_id='ad-media' and name=new.image_path)) then raise exception 'Upload a valid banner image first'; end if;
  if new.cta_kind<>'none' and (not new.is_draft or new.cta_target<>'') then
    if not ((new.cta_kind='external_url' and new.cta_target ~ '^https://[A-Za-z0-9][A-Za-z0-9.-]*(:[0-9]+)?([/?#][^[:space:]\\]*)?$')
      or (new.cta_kind='internal_route' and new.cta_target ~ '^/(date-time/?|profile/?|policies/\?slug=[a-z-]+)?$')
      or (new.cta_kind in ('call','whatsapp') and new.cta_target ~ '^\+[1-9][0-9]{7,14}$')) then raise exception 'Invalid button destination'; end if;
  end if;
  if not new.is_draft then
    if cardinality(new.placements)=0 or length(btrim(new.title))<3 or length(btrim(new.message))<3 or new.display_start_at is null then raise exception 'Complete placement, title, description and display start before publishing'; end if;
    if new.content_kind='promotion' and (length(btrim(new.sponsor_name))=0 or new.image_path='' or new.cta_kind='none') then raise exception 'Promotions require partner, banner and button destination'; end if;
    if new.image_path<>'' and length(btrim(new.image_alt))=0 then raise exception 'Describe the banner image'; end if;
    if new.cta_kind<>'none' and length(btrim(new.cta_label)) not between 2 and 30 then raise exception 'Button label must have 2 to 30 characters'; end if;
    new.published_at=coalesce(new.published_at,now());
  end if;
  if tg_op='UPDATE' then new.created_by=old.created_by;new.created_at=old.created_at;new.revision=old.revision+1;
  else new.created_by=auth.uid();new.revision=1;end if;
  new.updated_at=now();
  return new;
end;$$;
create trigger validate_campaign before insert or update on public.announcements for each row execute function private.validate_campaign();

create function private.audit_campaign() returns trigger language plpgsql security definer set search_path='' as $$
begin
  if new.content_kind<>'message' then
    insert into public.staff_logs(actor_id,action,record_id) values(auth.uid(),case when new.deleted_at is not null then 'Campaign removed' when new.is_draft then 'Campaign draft saved' when new.is_paused then 'Campaign paused' else 'Campaign published or updated' end,new.id::text);
  end if;return new;
end;$$;
revoke all on function private.audit_campaign() from public,anon,authenticated;
create trigger audit_campaign after insert or update on public.announcements for each row execute function private.audit_campaign();
create index campaigns_display on public.announcements(display_start_at,display_end_at,priority desc) where content_kind<>'message' and not is_draft and not is_paused and deleted_at is null;

create function public.public_campaigns(p_placement text) returns jsonb language sql stable security invoker set search_path='' as $$
  select jsonb_build_object('server_now',now(),'items',coalesce(jsonb_agg(to_jsonb(a) order by (a.content_kind='notice' and a.importance='high') desc,a.priority desc,a.created_at,a.id),'[]'::jsonb)) from (
    select id,title,message,content_kind,placements,sponsor_name,cta_kind,cta_label,cta_target,image_path,image_alt,home_focal,booking_focal,display_start_at,display_end_at,event_start_at,event_end_at,disclaimer,hide_hero_cta,importance,priority,created_at
    from public.announcements where p_placement in ('customer_home_hero','booking_top_banner') and p_placement=any(placements) and content_kind in ('notice','promotion') and not is_draft and not is_paused and deleted_at is null and display_start_at<=now() and (display_end_at is null or now()<display_end_at)
    order by (content_kind='notice' and importance='high') desc,priority desc,created_at,id limit 20
  ) a;
$$;
revoke all on function public.public_campaigns(text) from public;
grant execute on function public.public_campaigns(text) to anon,authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('ad-media','ad-media',false,5242880,array['image/jpeg','image/png','image/webp']) on conflict(id) do nothing;
create policy ad_media_read on storage.objects for select to anon,authenticated using(bucket_id='ad-media' and ((select private.can_manage_campaigns()) or exists(select 1 from public.announcements a where a.image_path=name and a.content_kind<>'message' and not a.is_draft and not a.is_paused and a.deleted_at is null and a.display_start_at<=now() and (a.display_end_at is null or now()<a.display_end_at))));
create policy ad_media_upload on storage.objects for insert to authenticated with check(bucket_id='ad-media' and (select private.can_manage_campaigns()) and (storage.foldername(name))[1]=(select auth.uid())::text);
-- Immutable UUID object names: replacements create new objects, avoiding overwritten campaign art.
