-- Keep unpublished official media private and allow selected, published media in the two existing hero placements.
begin;
alter table public.venue_gallery
  add column media_type text not null default 'photo' check (media_type in ('photo','video')),
  add column placements text[] not null default '{}',
  add column featured_order integer not null default 0,
  add constraint venue_gallery_placements_valid check (placements <@ array['customer_home_hero','booking_top_banner']::text[]),
  add constraint venue_gallery_featured_published check (cardinality(placements)=0 or is_published is true);

drop policy public_read on public.venue_gallery;
create policy public_read on public.venue_gallery for select to anon,authenticated
using (is_published is true or private.has_permission('venue'));

update storage.buckets set public=false,file_size_limit=52428800,
  allowed_mime_types=array['image/jpeg','image/png','image/webp','video/mp4']
where id='venue-gallery';

drop policy image_read on storage.objects;
create policy image_read on storage.objects for select to authenticated using(
  (bucket_id in ('avatars','gameplay-photos') and ((storage.foldername(name))[1]=auth.uid()::text or private.has_permission('customers')))
  or (bucket_id='venue-gallery' and private.has_permission('venue'))
  or (bucket_id='exports' and private.has_permission('reports'))
);

create function private.venue_gallery_public_path(p_path text) returns boolean
language sql stable security definer set search_path='' as $$
  select exists(select 1 from public.venue_gallery where storage_path=p_path and is_published is true);
$$;
revoke all on function private.venue_gallery_public_path(text) from public;
grant execute on function private.venue_gallery_public_path(text) to anon,authenticated;
create policy venue_gallery_public_object_read on storage.objects for select to anon,authenticated
using (bucket_id='venue-gallery' and private.venue_gallery_public_path(name));
commit;
