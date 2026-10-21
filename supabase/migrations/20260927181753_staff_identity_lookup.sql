create or replace function public.revoke_staff_invite(p_id uuid) returns void
language plpgsql security definer set search_path='' as $$
declare v public.staff_invites; target uuid;
begin
 if not private.has_permission('staff_management') then raise exception 'Not authorized'; end if;
 select * into strict v from public.staff_invites where id=p_id for update;
 select id into target from auth.users where lower(email)=lower(v.email);
 if target=auth.uid() then raise exception 'Cannot revoke your own access';end if;
 if target is not null then
   update public.profiles set is_blocked=true where id=target;
   delete from public.staff_permissions where user_id=target;
 end if;
 update public.staff_invites set status='revoked' where id=p_id;
 insert into public.staff_logs(action,record_id) values('staff invitation revoked',p_id::text);
end;$$;
revoke all on function public.revoke_staff_invite(uuid) from public,anon;
grant execute on function public.revoke_staff_invite(uuid) to authenticated;
