// Server side of the Dexcom CGM connection. Dexcom requires the client secret
// and user tokens to stay on a server, so the browser only ever sends its
// Supabase session token here and gets glucose readings back.
//
// POST { action }:
//   connect             → { url } to send the user to Dexcom's sign-in
//   callback            → finishes connecting, given { code, state }
//   readings            → connection status and the latest 24 hours of readings
//   disconnect          → forgets the user's Dexcom tokens
export const config = { runtime: 'edge' }

const SUPABASE_URL = process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL ?? ''
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY ?? process.env.VITE_SUPABASE_ANON_KEY ?? ''
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY ?? ''
const CLIENT_ID = process.env.DEXCOM_CLIENT_ID ?? ''
const CLIENT_SECRET = process.env.DEXCOM_CLIENT_SECRET ?? ''
const REDIRECT_URI = process.env.DEXCOM_REDIRECT_URI ?? ''
const ENVIRONMENT = process.env.DEXCOM_ENV || 'sandbox'

const HOSTS = { sandbox: 'https://sandbox-api.dexcom.com', us: 'https://api.dexcom.com' }
const DEXCOM = HOSTS[ENVIRONMENT]

const DAY_MS = 24 * 60 * 60 * 1000
const STATE_TTL_MS = 10 * 60 * 1000
const EXPIRY_MARGIN_MS = 60 * 1000
const REFRESH_LOCK_MS = 20 * 1000

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  })

// An error whose message is safe to show to the user.
class UserError extends Error {
  constructor(message, status) {
    super(message)
    this.status = status
  }
}

const iso = (ms) => new Date(ms).toISOString()
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

// ─── Supabase ─────────────────────────────────────────────────────────────────

async function getUserId(auth) {
  if (!auth.startsWith('Bearer ')) return null
  const res = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
    headers: { apikey: SUPABASE_ANON_KEY, Authorization: auth },
  })
  if (!res.ok) return null
  return (await res.json()).id ?? null
}

// Asked as the user (not the service role), so the database decides.
async function isAdmin(auth) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/is_admin`, {
    method: 'POST',
    headers: { apikey: SUPABASE_ANON_KEY, Authorization: auth, 'Content-Type': 'application/json' },
    body: '{}',
  })
  return res.ok && (await res.json()) === true
}

// Table access with the service-role key. Returns the affected rows.
async function db(method, table, { query = {}, body, prefer = '' } = {}) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}?${new URLSearchParams(query)}`, {
    method,
    headers: {
      apikey: SERVICE_ROLE_KEY,
      Authorization: `Bearer ${SERVICE_ROLE_KEY}`,
      'Content-Type': 'application/json',
      Prefer: ['return=representation', prefer].filter(Boolean).join(','),
    },
    body: body && JSON.stringify(body),
  })
  if (!res.ok) throw new Error(`Database ${method} ${table} failed (${res.status})`)
  return res.json()
}

async function loadConnection(userId) {
  const [row] = await db('GET', 'dexcom_connections', { query: { user_id: `eq.${userId}` } })
  return row ?? null
}

// ─── Dexcom tokens ────────────────────────────────────────────────────────────

const requestToken = (params) =>
  fetch(`${DEXCOM}/v3/oauth2/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: CLIENT_ID, client_secret: CLIENT_SECRET, ...params }),
    signal: AbortSignal.timeout(10_000),
  })

const tokenColumns = (t) => ({
  access_token: t.access_token,
  refresh_token: t.refresh_token,
  expires_at: iso(Date.now() + t.expires_in * 1000),
  refreshing_until: null,
  needs_reconnect: false,
})

const RECONNECT = Symbol('reconnect')

// Swaps the stored refresh token for a new pair. Returns an access token, or
// RECONNECT if the user has to sign in to Dexcom again. `stale` is the access
// token the caller can no longer use.
async function refresh(userId, stale) {
  const deadline = Date.now() + REFRESH_LOCK_MS / 2
  while (Date.now() < deadline) {
    // Take the lock only if nobody else holds it.
    const [row] = await db('PATCH', 'dexcom_connections', {
      query: {
        user_id: `eq.${userId}`,
        access_token: `eq.${stale}`,
        or: `(refreshing_until.is.null,refreshing_until.lt.${iso(Date.now())})`,
      },
      body: { refreshing_until: iso(Date.now() + REFRESH_LOCK_MS) },
    })
    if (row) return refreshLocked(row)

    // Either another request is refreshing, or it already has.
    const current = await loadConnection(userId)
    if (!current || current.needs_reconnect) return RECONNECT
    if (current.access_token !== stale) return current.access_token
    await sleep(500)
  }
  throw new UserError('Dexcom is taking too long to respond. Please try again.', 504)
}

async function refreshLocked(row) {
  // Matching on the old refresh token means a reconnect that happened in the
  // meantime is never overwritten.
  const save = (body) =>
    db('PATCH', 'dexcom_connections', {
      query: { user_id: `eq.${row.user_id}`, refresh_token: `eq.${row.refresh_token}` },
      body,
    })

  const res = await requestToken({ grant_type: 'refresh_token', refresh_token: row.refresh_token })
  if (!res.ok) {
    const { error } = await res.json().catch(() => ({}))
    // 400 means the refresh token is dead, unless it's our own credentials
    // that were rejected: reconnecting wouldn't fix that.
    if (res.status === 400 && error !== 'invalid_client' && error !== 'unauthorized_client') {
      await save({ needs_reconnect: true, refreshing_until: null })
      return RECONNECT
    }
    await save({ refreshing_until: null })
    throw new Error(`Dexcom token refresh failed (${res.status} ${error ?? ''})`)
  }

  const tokens = await res.json()
  // The old token is spent now, so losing this write would lose the connection.
  try {
    await save(tokenColumns(tokens))
  } catch {
    await sleep(500)
    await save(tokenColumns(tokens))
  }
  return tokens.access_token
}

// ─── Dexcom data ──────────────────────────────────────────────────────────────

// Dexcom's systemTime is UTC but often has no "Z" or offset.
const parseUtc = (t) => Date.parse(/(Z|[+-]\d{2}:?\d{2})$/i.test(t) ? t : `${t}Z`)

async function fetchReadings(get) {
  // Data arrives 1+ hours late (and sandbox data has its own dates), so take the
  // 24 hours ending at the newest reading rather than at the current time.
  const range = await get('dataRange')
  const newest = range.egvs?.end?.systemTime
  if (!newest) return []

  const end = parseUtc(newest) + 1000 // endDate is exclusive
  const dexcomDate = (ms) => iso(ms).slice(0, 19)
  const data = await get(
    `egvs?${new URLSearchParams({ startDate: dexcomDate(end - DAY_MS), endDate: dexcomDate(end) })}`,
  )
  return (data.records ?? [])
    .filter((r) => typeof r.value === 'number' && r.systemTime)
    .map((r) => ({ time: iso(parseUtc(r.systemTime)), value: r.value, trend: r.trend ?? null }))
    .sort((a, b) => a.time.localeCompare(b.time))
}

// ─── Actions ──────────────────────────────────────────────────────────────────

async function connect(userId) {
  const state = crypto.randomUUID() + crypto.randomUUID()
  await db('DELETE', 'dexcom_oauth_states', { query: { expires_at: `lt.${iso(Date.now())}` } })
  await db('POST', 'dexcom_oauth_states', {
    body: { state, user_id: userId, expires_at: iso(Date.now() + STATE_TTL_MS) },
  })
  const params = new URLSearchParams({
    client_id: CLIENT_ID,
    redirect_uri: REDIRECT_URI,
    response_type: 'code',
    scope: 'offline_access',
    state,
  })
  return json({ url: `${DEXCOM}/v3/oauth2/login?${params}` })
}

async function callback(userId, { code, state }) {
  if (typeof code !== 'string' || typeof state !== 'string') {
    throw new UserError('Invalid request', 400)
  }
  // Deleting the row both checks the state and makes it single-use.
  const [match] = await db('DELETE', 'dexcom_oauth_states', {
    query: { state: `eq.${state}`, user_id: `eq.${userId}`, expires_at: `gt.${iso(Date.now())}` },
  })
  if (!match) throw new UserError('This Dexcom sign-in has expired. Please connect again.', 400)

  const res = await requestToken({ grant_type: 'authorization_code', code, redirect_uri: REDIRECT_URI })
  if (!res.ok) {
    console.error('Dexcom code exchange failed', res.status)
    throw new UserError('Dexcom did not accept the sign-in. Please connect again.', 502)
  }
  await db('POST', 'dexcom_connections', {
    query: { on_conflict: 'user_id' },
    prefer: 'resolution=merge-duplicates',
    body: { user_id: userId, environment: ENVIRONMENT, ...tokenColumns(await res.json()) },
  })
  return json({ ok: true })
}

async function readings(userId) {
  const status = { connected: false, needsReconnect: false, sandbox: ENVIRONMENT === 'sandbox', readings: [] }
  const row = await loadConnection(userId)
  if (!row) return json(status)

  const reconnect = () => json({ ...status, needsReconnect: true })
  // Sandbox tokens don't work in production, or the other way round.
  if (row.needs_reconnect || row.environment !== ENVIRONMENT) return reconnect()

  let token = row.access_token
  if (Date.parse(row.expires_at) - EXPIRY_MARGIN_MS < Date.now()) {
    token = await refresh(userId, token)
    if (token === RECONNECT) return reconnect()
  }

  const get = async (path) => {
    const request = () =>
      fetch(`${DEXCOM}/v3/users/self/${path}`, {
        headers: { Authorization: `Bearer ${token}` },
        signal: AbortSignal.timeout(10_000),
      })
    let res = await request()
    if (res.status === 401) {
      const fresh = await refresh(userId, token)
      if (fresh === RECONNECT) throw RECONNECT
      token = fresh
      res = await request()
    }
    if (res.status === 429) throw new UserError('Dexcom is busy. Please try again later.', 429)
    if (!res.ok) throw new Error(`Dexcom ${path.split('?')[0]} failed (${res.status})`)
    return res.json()
  }

  try {
    return json({ ...status, connected: true, readings: await fetchReadings(get) })
  } catch (e) {
    if (e === RECONNECT) return reconnect()
    throw e
  }
}

async function disconnect(userId) {
  await db('DELETE', 'dexcom_connections', { query: { user_id: `eq.${userId}` } })
  return json({ ok: true })
}

export default async function handler(req) {
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405)
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY || !SERVICE_ROLE_KEY || !CLIENT_ID || !CLIENT_SECRET || !REDIRECT_URI || !DEXCOM) {
    return json({ error: 'Dexcom is not configured on the server' }, 500)
  }

  try {
    const auth = req.headers.get('authorization') ?? ''
    const userId = await getUserId(auth)
    if (!userId) return json({ error: 'Please sign in again' }, 401)

    const body = await req.json().catch(() => null)
    switch (body?.action) {
      case 'connect':
      case 'callback':
        // Admin preview only, like the Devices page. Remove this check to open
        // Dexcom to everyone (needs Dexcom production approval first).
        if (!(await isAdmin(auth))) return json({ error: 'Dexcom is not available yet' }, 403)
        return await (body.action === 'connect' ? connect(userId) : callback(userId, body))
      case 'readings':
        return await readings(userId)
      case 'disconnect':
        return await disconnect(userId)
      default:
        return json({ error: 'Invalid request' }, 400)
    }
  } catch (e) {
    if (e instanceof UserError) return json({ error: e.message }, e.status)
    console.error('Dexcom request failed:', e?.message)
    return json({ error: 'Could not reach Dexcom. Please try again.' }, 502)
  }
}
