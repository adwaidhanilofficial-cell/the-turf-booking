-- Preserve existing published gallery entries; new uploads are explicitly saved as drafts.
alter table public.venue_gallery
  add column caption text not null default '' check(length(caption)<=200),
  add column alt_text text not null default 'Venue photograph' check(length(alt_text)<=200),
  add column tags text[] not null default '{}',
  add column is_published boolean not null default true;
create policy gallery_publication_guard on public.venue_gallery as restrictive for select to anon,authenticated
  using(is_published or (select private.has_permission('venue')));

create table public.admin_preferences(
 user_id uuid primary key references public.profiles(id) on delete cascade,
 show_unread_badge boolean not null default true,
 reduce_motion boolean not null default false,
 updated_at timestamptz not null default now()
);
alter table public.admin_preferences enable row level security;
revoke all on public.admin_preferences from anon,authenticated;
grant select,insert,update on public.admin_preferences to authenticated;
create policy own_admin_preferences on public.admin_preferences for all to authenticated
 using(user_id=(select auth.uid()) and exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role<>'customer' and not p.is_blocked))
 with check(user_id=(select auth.uid()) and exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role<>'customer' and not p.is_blocked));
