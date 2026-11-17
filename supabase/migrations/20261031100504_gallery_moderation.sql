-- Gallery moderation and placement. Apply to development first; production requires review.
begin;

alter table public.gameplay_photos
  add column media_type text not null default 'photo' check (media_type in ('photo','video')),
  add column mime_type text not null default 'image/jpeg',
  add column file_size bigint not null default 0 check (file_size >= 0 and file_size <= 52428800),
  add column status text not null default 'pending' check (status in ('pending','approved','rejected','revoked')),
  add column share_public boolean not null default false,
  add column reviewed_by uuid references public.profiles(id),
  add column reviewed_at timestamptz,
  add column rejection_reason text,
  add column placements text[] not null default '{}',
  add column featured_order integer not null default 0,
  add column removed_at timestamptz,
  add constraint gallery_placements_valid check (placements <@ array['customer_home_hero','booking_top_banner']::text[]),
  add constraint gallery_featured_eligible check (cardinality(placements)=0 or (status='approved' and share_public and removed_at is null));

create index gameplay_photos_moderation on public.gameplay_photos(status,created_at desc);
create index gameplay_photos_public on public.gameplay_photos(featured_order,created_at desc) where status='approved' and share_public and removed_at is null;

drop policy photos_upload on public.gameplay_photos;
create policy photos_upload on public.gameplay_photos for insert to authenticated
with check (
  customer_id=(select auth.uid()) and uploaded_by=(select auth.uid())
  and status='pending' and reviewed_by is null and reviewed_at is null
  and cardinality(placements)=0 and removed_at is null
  and mime_type in ('image/jpeg','image/png','image/webp','video/mp4')
  and ((media_type='photo' and mime_type like 'image/%' and file_size<=10485760)
    or (media_type='video' and mime_type='video/mp4' and file_size<=52428800))
  and exists(select 1 from public.profiles where id=(select auth.uid()) and role='customer' and not is_blocked)
  and (booking_id is null or exists(select 1 from public.bookings where id=booking_id and user_id=(select auth.uid()) and status<>'cancelled'))
  and split_part(storage_path,'/',1)=(select auth.uid())::text
);
drop policy photos_delete on public.gameplay_photos;
create policy photos_delete on public.gameplay_photos for delete to authenticated
using ((select private.has_permission('customers')));

update storage.buckets set file_size_limit=52428800,
  allowed_mime_types=array['image/jpeg','image/png','image/webp','video/mp4']
where id='gameplay-photos' and public=false;

create function private.gallery_public_path(p_path text) returns boolean
language sql stable security definer set search_path='' as $$
  select exists(select 1 from public.gameplay_photos
    where storage_path=p_path and status='approved' and share_public and removed_at is null);
$$;
revoke all on function private.gallery_public_path(text) from public;
grant execute on function private.gallery_public_path(text) to anon,authenticated;
create policy gallery_public_object_read on storage.objects for select to anon,authenticated
using (bucket_id='gameplay-photos' and private.gallery_public_path(name));

create function public.public_gallery_media() returns jsonb
language sql stable security definer set search_path='' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id',id,'caption',caption,'media_type',media_type,'storage_path',storage_path,
    'created_at',created_at,'placements',placements,'featured_order',featured_order)
    order by featured_order,created_at desc,id),'[]'::jsonb)
  from public.gameplay_photos
  where status='approved' and share_public and removed_at is null;
$$;
revoke all on function public.public_gallery_media() from public;
grant execute on function public.public_gallery_media() to anon,authenticated;

create function public.review_gameplay_media(p_id uuid,p_decision text,p_reason text default null)
returns public.gameplay_photos language plpgsql security definer set search_path='' as $$
declare item public.gameplay_photos;
begin
  if (select auth.uid()) is null or not private.has_permission('customers') then raise exception 'Gallery moderation is restricted'; end if;
  if p_decision not in ('approved','rejected') then raise exception 'Invalid moderation decision'; end if;
  select * into item from public.gameplay_photos where id=p_id for update;
  if not found then raise exception 'Media not found'; end if;
  if item.status<>'pending' or item.removed_at is not null then raise exception 'This upload is no longer pending'; end if;
  update public.gameplay_photos set status=p_decision,reviewed_by=(select auth.uid()),reviewed_at=now(),
    rejection_reason=case when p_decision='rejected' then nullif(left(btrim(coalesce(p_reason,'')),200),'') else null end,
    placements='{}' where id=p_id returning * into item;
  return item;
end;$$;
revoke all on function public.review_gameplay_media(uuid,text,text) from public;
grant execute on function public.review_gameplay_media(uuid,text,text) to authenticated;

create function public.set_gameplay_placements(p_id uuid,p_placements text[])
returns public.gameplay_photos language plpgsql security definer set search_path='' as $$
declare item public.gameplay_photos;
begin
  if (select auth.uid()) is null or not private.has_permission('customers') then raise exception 'Gallery placement is restricted'; end if;
  if p_placements is null or not (p_placements <@ array['customer_home_hero','booking_top_banner']::text[]) then raise exception 'Invalid placement'; end if;
  select * into item from public.gameplay_photos where id=p_id for update;
  if not found then raise exception 'Media not found'; end if;
  if item.status<>'approved' or not item.share_public or item.removed_at is not null then raise exception 'Approved media with sharing permission is required'; end if;
  update public.gameplay_photos set placements=p_placements where id=p_id returning * into item;
  return item;
end;$$;
revoke all on function public.set_gameplay_placements(uuid,text[]) from public;
grant execute on function public.set_gameplay_placements(uuid,text[]) to authenticated;

create function public.revoke_gameplay_media(p_id uuid) returns public.gameplay_photos
language plpgsql security definer set search_path='' as $$
declare item public.gameplay_photos;
begin
  if (select auth.uid()) is null or not private.has_permission('customers') then raise exception 'Gallery management is restricted'; end if;
  select * into item from public.gameplay_photos where id=p_id for update;
  if not found then raise exception 'Media not found'; end if;
  update public.gameplay_photos set status='revoked',placements='{}',reviewed_by=(select auth.uid()),reviewed_at=now()
    where id=p_id returning * into item;
  return item;
end;$$;
revoke all on function public.revoke_gameplay_media(uuid) from public;
grant execute on function public.revoke_gameplay_media(uuid) to authenticated;

create function public.set_own_gameplay_consent(p_id uuid,p_consent boolean)
returns public.gameplay_photos language plpgsql security definer set search_path='' as $$
declare item public.gameplay_photos;
begin
  select * into item from public.gameplay_photos where id=p_id for update;
  if not found or item.customer_id<>(select auth.uid()) or item.removed_at is not null then raise exception 'Media not found'; end if;
  update public.gameplay_photos set share_public=coalesce(p_consent,false),
    placements=case when p_consent then placements else '{}'::text[] end
    where id=p_id returning * into item;
  return item;
end;$$;
revoke all on function public.set_own_gameplay_consent(uuid,boolean) from public;
grant execute on function public.set_own_gameplay_consent(uuid,boolean) to authenticated;

create function public.remove_own_gameplay_media(p_id uuid) returns void
language plpgsql security definer set search_path='' as $$
declare item public.gameplay_photos;
begin
  select * into item from public.gameplay_photos where id=p_id for update;
  if not found or item.customer_id<>(select auth.uid()) then raise exception 'Media not found'; end if;
  update public.gameplay_photos set status='revoked',placements='{}',removed_at=now() where id=p_id;
end;$$;
revoke all on function public.remove_own_gameplay_media(uuid) from public;
grant execute on function public.remove_own_gameplay_media(uuid) to authenticated;

commit;
