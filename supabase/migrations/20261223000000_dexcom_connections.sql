-- ─────────────────────────────────────────────────────────────────────────────
-- Dexcom CGM connections (used only by apps/web/api/dexcom.js).
--
-- These tables hold OAuth secrets, so the browser must never reach them: RLS is
-- on with no policies, and anon/authenticated have no grants. Only the server
-- function, using the service-role key, can read or write them.
-- Glucose readings are not stored; they are fetched from Dexcom when needed.
-- ─────────────────────────────────────────────────────────────────────────────

create table public.dexcom_connections (
  user_id           uuid primary key references auth.users(id) on delete cascade,
  environment       text not null check (environment in ('sandbox', 'us')),
  access_token      text not null,
  refresh_token     text not null,
  expires_at        timestamptz not null,
  -- Dexcom refresh tokens work once. Whoever sets this may refresh; other
  -- requests wait for the new token instead of spending the same one.
  refreshing_until  timestamptz,
  -- Set when Dexcom rejects the refresh token (revoked, expired, password reset).
  needs_reconnect   boolean not null default false,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

alter table public.dexcom_connections enable row level security;

create trigger set_dexcom_connections_updated_at
  before update on public.dexcom_connections
  for each row execute procedure public.set_updated_at();

-- One row per "Connect" click, deleted when Dexcom sends the user back. Ties the
-- returned code to the account that started the connection.
create table public.dexcom_oauth_states (
  state       text primary key,
  user_id     uuid not null references auth.users(id) on delete cascade,
  expires_at  timestamptz not null
);

alter table public.dexcom_oauth_states enable row level security;

revoke all on public.dexcom_connections, public.dexcom_oauth_states from public, anon, authenticated;
grant select, insert, update, delete on public.dexcom_connections, public.dexcom_oauth_states to service_role;
