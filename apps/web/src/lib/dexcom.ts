import { supabase } from '@/lib/supabase'

// Browser side of the Dexcom connection. Tokens never reach the browser: every
// call goes through our server function (api/dexcom.js).

export interface GlucoseReading {
  time: string // ISO, UTC
  value: number // mg/dL
  trend: string | null
}

export interface DexcomData {
  connected: boolean
  needsReconnect: boolean
  sandbox: boolean
  readings: GlucoseReading[] // oldest first: the 24 hours up to the newest reading
}

async function call<T>(action: string, params: Record<string, string> = {}): Promise<T> {
  const { data: { session } } = await supabase.auth.getSession()
  if (!session) throw new Error('You are signed out. Please sign in again.')
  const res = await fetch('/api/dexcom', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
    body: JSON.stringify({ action, ...params }),
  })
  // Not JSON when the function isn't running, e.g. under plain `vite`.
  const data = await res.json().catch(() => null)
  if (!res.ok || !data) throw new Error(data?.error ?? 'The Dexcom service is not available.')
  return data as T
}

export const loadDexcom = () => call<DexcomData>('readings')
export const disconnectDexcom = () => call<{ ok: true }>('disconnect')
export const finishDexcomConnection = (code: string, state: string) =>
  call<{ ok: true }>('callback', { code, state })

/** Leaves the app for Dexcom's sign-in page. */
export async function startDexcomConnection(): Promise<void> {
  const { url } = await call<{ url: string }>('connect')
  window.location.assign(url)
}

// ─── Display ──────────────────────────────────────────────────────────────────

const TREND_ARROWS: Record<string, string> = {
  doubleUp: '⇈',
  singleUp: '↑',
  fortyFiveUp: '↗',
  flat: '→',
  fortyFiveDown: '↘',
  singleDown: '↓',
  doubleDown: '⇊',
}

/** Dexcom sensors measure 40–400 mg/dL; outside that they only report Low/High. */
export function formatGlucose({ value, trend }: GlucoseReading): string {
  const text = value < 40 ? 'Low' : value > 400 ? 'High' : String(Math.round(value))
  const arrow = trend ? TREND_ARROWS[trend] : undefined
  return arrow ? `${text} ${arrow}` : text
}

/** Average, and share of readings within the standard 70–180 mg/dL range. */
export function summarizeGlucose(readings: GlucoseReading[]) {
  if (readings.length === 0) return null
  const sum = readings.reduce((total, r) => total + r.value, 0)
  const inRange = readings.filter((r) => r.value >= 70 && r.value <= 180).length
  return {
    latest: readings[readings.length - 1],
    average: Math.round(sum / readings.length),
    inRangePercent: Math.round((inRange / readings.length) * 100),
  }
}
