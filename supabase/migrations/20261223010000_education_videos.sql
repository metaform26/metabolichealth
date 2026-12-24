-- ─────────────────────────────────────────────────────────────────────────────
-- Education videos: YouTube links added by admins on the Admin page, watched by
-- signed-in users on Explore. The videos themselves stay on YouTube.
-- ─────────────────────────────────────────────────────────────────────────────

create table public.education_videos (
  id           uuid primary key default gen_random_uuid(),
  youtube_id   text not null unique check (youtube_id ~ '^[A-Za-z0-9_-]{11}$'),
  title        text not null check (char_length(btrim(title)) between 1 and 120),
  category     text not null check (char_length(btrim(category)) between 1 and 60),
  description  text not null check (char_length(btrim(description)) between 1 and 1000),
  created_at   timestamptz not null default now()
);

alter table public.education_videos enable row level security;

create policy "Signed-in users view education videos"
  on public.education_videos for select
  to authenticated
  using (true);

create policy "Admins add education videos"
  on public.education_videos for insert
  to authenticated
  with check (public.is_admin());

create policy "Admins delete education videos"
  on public.education_videos for delete
  to authenticated
  using (public.is_admin());

revoke all on public.education_videos from anon, authenticated;
grant select, insert, delete on public.education_videos to authenticated;
