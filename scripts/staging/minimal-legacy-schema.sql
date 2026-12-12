-- Test fixture only. No live data and not a production schema snapshot.
create table public.rauso_profiles(id uuid primary key references auth.users on delete cascade);
create table public.rauso_messages(id uuid primary key default gen_random_uuid(), sender_id uuid, recipient_id uuid);
create table public.rauso_friendships(sender_id uuid, recipient_id uuid, status text);
create table public.rauso_outings(id uuid primary key default gen_random_uuid(), author_id uuid, visibility text, ride_role text);
create table public.rauso_outing_messages(id uuid primary key, sender_id uuid, visible_to uuid);
alter table public.rauso_profiles enable row level security;
alter table public.rauso_messages enable row level security;
alter table public.rauso_friendships enable row level security;
alter table public.rauso_outings enable row level security;
alter table public.rauso_outing_messages enable row level security;
grant select,insert on public.rauso_profiles,public.rauso_messages,public.rauso_outings,public.rauso_friendships to authenticated;
grant select on public.rauso_outing_messages to authenticated;
create policy stage_profile_read on public.rauso_profiles for select to authenticated using (true);
create policy stage_profile_write on public.rauso_profiles for insert to authenticated with check (id=auth.uid());
create policy stage_direct_read on public.rauso_messages for select to authenticated using(auth.uid() in(sender_id,recipient_id));
create policy stage_direct_send on public.rauso_messages for insert to authenticated with check(auth.uid()=sender_id);
create policy stage_friendship_read on public.rauso_friendships for select to authenticated using(auth.uid() in(sender_id,recipient_id));
create policy stage_friendship_write on public.rauso_friendships for insert to authenticated with check(auth.uid()=sender_id);
create policy stage_outing_read on public.rauso_outings for select to authenticated using(visibility='public' or auth.uid()=author_id);
create policy stage_outing_write on public.rauso_outings for insert to authenticated with check(auth.uid()=author_id);
create policy stage_group_read on public.rauso_outing_messages for select to authenticated using(auth.uid()=visible_to);
insert into storage.buckets(id,name,public) values ('profile-photos','profile-photos',false);
create policy stage_storage_upload on storage.objects for insert to authenticated with check(
 bucket_id='profile-photos' and (storage.foldername(name))[1]=auth.uid()::text);
create policy stage_storage_read on storage.objects for select to authenticated using(
 bucket_id='profile-photos' and (storage.foldername(name))[1]=auth.uid()::text);
create policy stage_storage_remove on storage.objects for delete to authenticated using(
 bucket_id='profile-photos' and (storage.foldername(name))[1]=auth.uid()::text);
