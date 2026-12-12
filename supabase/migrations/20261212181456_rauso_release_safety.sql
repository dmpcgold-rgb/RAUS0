-- Additive release-safety migration. Test on a separate Supabase project first.
begin;
create schema if not exists rauso_release_private;
revoke all on schema rauso_release_private from public, anon, authenticated;

create table public.rauso_blocks (
  blocker_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  blocked_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);
alter table public.rauso_blocks enable row level security;
revoke all on public.rauso_blocks from public, anon, authenticated;
grant select, delete on public.rauso_blocks to authenticated;
grant insert (blocked_id) on public.rauso_blocks to authenticated;
create policy rauso_blocks_read_own on public.rauso_blocks for select to authenticated
  using (blocker_id = (select auth.uid()));
create policy rauso_blocks_insert_own on public.rauso_blocks for insert to authenticated
  with check (blocker_id = (select auth.uid()));
create policy rauso_blocks_delete_own on public.rauso_blocks for delete to authenticated
  using (blocker_id = (select auth.uid()));

-- Trigger acts even for old clients. Reverse block is checked privately, with no public lookup.
create function rauso_release_private.guard_direct_contact() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.rauso_blocks b
    where (b.blocker_id = new.sender_id and b.blocked_id = new.recipient_id)
       or (b.blocker_id = new.recipient_id and b.blocked_id = new.sender_id)) then
    raise exception 'Kontakt ist nicht verfügbar' using errcode = '42501';
  end if;
  return new;
end;
$$;
revoke all on function rauso_release_private.guard_direct_contact() from public, anon, authenticated;
create trigger rauso_check_direct_message before insert on public.rauso_messages
  for each row execute function rauso_release_private.guard_direct_contact();
create trigger rauso_check_friend_request before insert or update of status, sender_id, recipient_id on public.rauso_friendships
  for each row execute function rauso_release_private.guard_direct_contact();

-- Restrictive policies compose with existing ownership checks. Historic records aren't changed.
create policy rauso_public_launch_insert on public.rauso_outings as restrictive
  for insert to authenticated with check (visibility = 'public' and coalesce(ride_role,'none') = 'none');
create policy rauso_public_launch_update on public.rauso_outings as restrictive
  for update to authenticated using (true)
  with check (visibility = 'public' and coalesce(ride_role,'none') = 'none');

create table public.rauso_safety_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references auth.users(id) on delete set null default auth.uid(),
  target_id uuid not null,
  kind text not null check (kind in ('profile','direct_message','group_message','outing','incident')),
  subject_id uuid,
  reason text not null check (char_length(btrim(reason)) between 5 and 1500),
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  check (reporter_id is distinct from target_id or kind = 'incident')
);
alter table public.rauso_safety_reports enable row level security;
revoke all on public.rauso_safety_reports from public, anon, authenticated;
grant insert (target_id, kind, subject_id, reason) on public.rauso_safety_reports to authenticated;
grant select, update on public.rauso_safety_reports to service_role;
create policy rauso_safety_report_private_submission on public.rauso_safety_reports
  for insert to authenticated with check (
    reporter_id = (select auth.uid()) and (
      (kind = 'profile' and subject_id is null and exists (
        select 1 from public.rauso_profiles p where p.id = target_id))
      or (kind = 'direct_message' and exists (
        select 1 from public.rauso_messages m where m.id = subject_id and m.sender_id = target_id
        and m.recipient_id = (select auth.uid())))
      or (kind = 'group_message' and exists (
        select 1 from public.rauso_outing_messages m where m.id = subject_id and m.sender_id = target_id))
      or (kind = 'outing' and exists (
        select 1 from public.rauso_outings o where o.id = subject_id and o.author_id = target_id))
      or (kind = 'incident' and target_id = (select auth.uid()) and
        (subject_id is null or exists (select 1 from public.rauso_outings o where o.id = subject_id)))
    )
  );

-- This records a request only. An operator must fulfill and verify actual deletion.
create table public.rauso_account_deletion_requests (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  requested_at timestamptz not null default now()
);
alter table public.rauso_account_deletion_requests enable row level security;
revoke all on public.rauso_account_deletion_requests from public, anon, authenticated;
grant insert (user_id) on public.rauso_account_deletion_requests to authenticated;
grant select, delete on public.rauso_account_deletion_requests to service_role;
create policy rauso_request_own_account_deletion on public.rauso_account_deletion_requests
  for insert to authenticated with check (user_id = (select auth.uid()));
commit;
