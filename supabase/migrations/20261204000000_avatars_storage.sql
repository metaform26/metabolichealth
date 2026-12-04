-- ─────────────────────────────────────────────────────────────────────────────
-- Store profile pictures in Supabase Storage instead of the login token.
--
-- The Profile page used to save the picture itself (a ~40 KB base64 data URL)
-- in auth user_metadata.avatar_url. user_metadata is copied into every access
-- token, so those users' tokens grew to ~50 KB and the Supabase gateway
-- rejected every request with a bare "400 Bad Request".
--
-- Now each user uploads to avatars/<their user id>/avatar.jpg and only the
-- short public URL is kept in user_metadata.
-- ─────────────────────────────────────────────────────────────────────────────

-- ── Bucket: public, so <img> tags can load pictures by URL ───────────────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- ── Users can only write inside their own folder (avatars/<uid>/...) ─────────
drop policy if exists "Users read their own avatar files" on storage.objects;
create policy "Users read their own avatar files"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "Users upload their own avatar" on storage.objects;
create policy "Users upload their own avatar"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "Users replace their own avatar" on storage.objects;
create policy "Users replace their own avatar"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "Users delete their own avatar" on storage.objects;
create policy "Users delete their own avatar"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

-- ── Repair: remove pictures embedded in user_metadata ────────────────────────
-- Affected users get a normal-sized token after signing in again, then
-- re-upload their picture.
update auth.users
set raw_user_meta_data = raw_user_meta_data - 'avatar_url'
where raw_user_meta_data->>'avatar_url' like 'data:%';

update public.profiles
set avatar_url = null
where avatar_url like 'data:%';
