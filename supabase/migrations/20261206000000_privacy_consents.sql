-- ─────────────────────────────────────────────────────────────────────────────
-- Privacy policy agreement, asked after sign-up and before Onboarding.
--
-- Email sign-ups agree with a required checkbox on the sign-up form (recorded
-- by a trigger when the account is created). Google sign-ups agree on the
-- /consent screen before using the app; declining deletes the account right
-- away, and accounts that never answer are deleted after 7 days. Accounts that
-- existed before this feature are exempt and are never asked or deleted.
-- ─────────────────────────────────────────────────────────────────────────────

-- ── One row per account that agreed (or is exempt) ───────────────────────────
create table if not exists public.privacy_consents (
  user_id         uuid primary key references auth.users(id) on delete cascade,
  accepted_at     timestamptz not null default now(),
  policy_version  text not null,
  -- 'accepted'      = the user clicked "Agree and continue"
  -- 'existing_user' = account existed before consent was required (exempt;
  --                   never actually shown the agreement)
  source          text not null default 'accepted' check (source in ('accepted', 'existing_user'))
);

alter table public.privacy_consents enable row level security;

drop policy if exists "Users read their own consent" on public.privacy_consents;
create policy "Users read their own consent"
  on public.privacy_consents for select
  to authenticated
  using (auth.uid() = user_id);

-- Users can only record their own agreement, and only as 'accepted'.
drop policy if exists "Users record their own consent" on public.privacy_consents;
create policy "Users record their own consent"
  on public.privacy_consents for insert
  to authenticated
  with check (auth.uid() = user_id and source = 'accepted');

grant select, insert on public.privacy_consents to authenticated;

-- ── Exempt every account that exists right now ───────────────────────────────
insert into public.privacy_consents (user_id, accepted_at, policy_version, source)
select id, now(), 'existing-user-exempt', 'existing_user'
from auth.users
on conflict (user_id) do nothing;

-- ── Email sign-ups agree with a checkbox on the sign-up form ────────────────
-- They aren't signed in until they confirm their email, so the form passes
-- privacy_accepted_at / privacy_policy_version in the sign-up metadata and this
-- trigger records it when the account is created. (Google sign-ups don't have
-- it, so they're asked on the /consent screen instead.)
create or replace function public.record_signup_privacy_consent()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.raw_user_meta_data ? 'privacy_accepted_at' then
    insert into public.privacy_consents (user_id, accepted_at, policy_version, source)
    values (new.id, now(), coalesce(nullif(new.raw_user_meta_data->>'privacy_policy_version', ''), 'unknown'), 'accepted')
    on conflict (user_id) do nothing;
  end if;
  return new;
exception when others then
  -- Never block a sign-up over this; the /consent screen will ask instead.
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_privacy_consent on auth.users;
create trigger on_auth_user_created_privacy_consent
  after insert on auth.users
  for each row execute procedure public.record_signup_privacy_consent();

-- ── "Decline": a new user deletes their own account ──────────────────────────
-- Only works for an account that hasn't agreed and hasn't finished onboarding,
-- so it can't be used to delete an account that has real data.
create or replace function public.decline_privacy_and_delete_account()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'Not signed in';
  end if;
  if exists (select 1 from public.privacy_consents where user_id = uid) then
    raise exception 'This account has already agreed to the privacy policy';
  end if;
  if exists (
    select 1 from auth.users
    where id = uid and coalesce((raw_user_meta_data->>'onboarded')::boolean, false)
  ) then
    raise exception 'This account has finished onboarding';
  end if;
  delete from auth.users where id = uid; -- app data is removed by ON DELETE CASCADE
end;
$$;

revoke all on function public.decline_privacy_and_delete_account() from public, anon;
grant execute on function public.decline_privacy_and_delete_account() to authenticated;

-- ── Daily cleanup: delete accounts that never answered within 7 days ─────────
create or replace function public.delete_unconsented_accounts()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  removed integer;
begin
  delete from auth.users u
  where u.created_at < now() - interval '7 days'
    and not exists (select 1 from public.privacy_consents c where c.user_id = u.id)
    and not coalesce((u.raw_user_meta_data->>'onboarded')::boolean, false);
  get diagnostics removed = row_count;
  return removed;
end;
$$;

revoke all on function public.delete_unconsented_accounts() from public, anon, authenticated;

create extension if not exists pg_cron;

select cron.unschedule('delete-unconsented-accounts')
where exists (select 1 from cron.job where jobname = 'delete-unconsented-accounts');

select cron.schedule(
  'delete-unconsented-accounts',
  '0 9 * * *', -- every day at 09:00 UTC (4–5 AM New York time)
  $$ select public.delete_unconsented_accounts(); $$
);
