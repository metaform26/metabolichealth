
import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { Topbar } from '@/components/layout/topbar'
import { Card, CardHeader, CardTitle, CardEyebrow, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { StatCard } from '@/components/ui/stat-card'
import { Watch } from 'lucide-react'
import { useIsAdmin } from '@/lib/use-is-admin'
import {
  disconnectDexcom, formatGlucose, loadDexcom, startDexcomConnection, summarizeGlucose,
  type DexcomData,
} from '@/lib/dexcom'

interface Integration {
  id: string
  icon: string
  name: string
  description: string
  connected: boolean
  color: string
}

const INITIAL_INTEGRATIONS: Integration[] = [
  {
    id: 'healthkit',
    icon: 'H',
    name: 'Apple HealthKit',
    description: 'Steps, sleep, heart rate, workouts, active calories, and hydration.',
    connected: false,
    color: 'bg-rose-500',
  },
  {
    id: 'fitbit',
    icon: 'F',
    name: 'Fitbit',
    description: 'Wearable steps, sleep, heart rate, exercise sessions, and calories burned.',
    connected: false,
    color: 'bg-teal-500',
  },
  {
    id: 'scale',
    icon: 'S',
    name: 'Smart Scale',
    description: 'Weight, body fat percentage, lean mass, and trend history.',
    connected: false,
    color: 'bg-violet-500',
  },
  {
    id: 'wearables',
    icon: 'W',
    name: 'Other Wearables',
    description: 'Garmin, Oura, Whoop, Samsung Health, and compatible activity trackers.',
    connected: false,
    color: 'bg-blue-500',
  },
]

const EMPTY_METRICS = {
  steps: '—',
  sleep: '—',
  heartRate: '—',
  exerciseCalories: '—',
  weight: '—',
}

function formatTime(time: string): string {
  return new Date(time).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
}

// The Devices page is still being built, so only admins can preview it.
// (It used to be behind a password written into the page code, which anyone
// could read in the JavaScript bundle.)
export default function Devices() {
  const isAdmin = useIsAdmin()

  if (isAdmin === null) {
    return (
      <div className="flex h-full items-center justify-center bg-slate-50">
        <div className="w-8 h-8 border-2 border-teal-700 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (!isAdmin) {
    return (
      <div className="flex flex-col h-full overflow-hidden">
        <Topbar eyebrow="API & Device Integration" title="Connected Devices" />
        <div className="flex flex-1 items-center justify-center bg-slate-50 p-6">
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-teal-50">
              <Watch className="h-5 w-5 text-teal-700" />
            </div>
            <h2 className="text-lg font-bold text-slate-900">Devices are coming soon</h2>
            <p className="mt-1 text-sm text-slate-500">
              Connecting wearables and smart scales is still being built. Check back soon.
            </p>
          </div>
        </div>
      </div>
    )
  }

  return <DevicesContent />
}

function DevicesContent() {
  const [integrations, setIntegrations] = useState<Integration[]>(INITIAL_INTEGRATIONS)
  const location = useLocation()
  const [dexcom, setDexcom] = useState<DexcomData | null>(null)
  const [dexcomBusy, setDexcomBusy] = useState(true)
  const [dexcomError, setDexcomError] = useState<string | null>(
    (location.state as { dexcomError?: string } | null)?.dexcomError ?? null,
  )

  useEffect(() => {
    loadDexcom()
      .then(setDexcom, (e: Error) => setDexcomError((prev) => prev ?? e.message))
      .finally(() => setDexcomBusy(false))
  }, [])

  const glucose = summarizeGlucose(dexcom?.readings ?? [])
  const connectedCount = integrations.filter((i) => i.connected).length + (dexcom?.connected ? 1 : 0)

  async function handleDexcom(action: 'connect' | 'disconnect') {
    setDexcomBusy(true)
    setDexcomError(null)
    try {
      if (action === 'connect') {
        await startDexcomConnection() // leaves the page, so stay busy
        return
      }
      await disconnectDexcom()
      setDexcom(null)
    } catch (e) {
      setDexcomError((e as Error).message)
    }
    setDexcomBusy(false)
  }

  function toggleConnection(id: string) {
    setIntegrations((prev) => prev.map((i) => (i.id === id ? { ...i, connected: !i.connected } : i)))
  }

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <Topbar eyebrow="API & Device Integration" title="Connected Devices" />

      <main className="flex-1 overflow-y-auto p-5 lg:p-6 space-y-6">

        {/* Live Metrics */}
        <section>
          <div className="mb-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Live device data</p>
            <h2 className="text-lg font-bold text-slate-900">Today&apos;s Metrics</h2>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <StatCard label="Steps" value={EMPTY_METRICS.steps} sub="Today" />
            <StatCard label="Sleep" value={EMPTY_METRICS.sleep} sub="Last night" />
            <StatCard label="Heart Rate" value={EMPTY_METRICS.heartRate} sub="Resting avg" />
            <StatCard label="Exercise Cal." value={EMPTY_METRICS.exerciseCalories} sub="Active burn" accent />
            <StatCard label="Weight" value={EMPTY_METRICS.weight} sub="Smart scale" />
            <StatCard label="Glucose" value={glucose ? formatGlucose(glucose.latest) : '—'} sub={glucose ? `mg/dL · ${formatTime(glucose.latest.time)}` : 'CGM reading'} />
          </div>
        </section>

        {/* Integrations */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Device management</p>
              <h2 className="text-lg font-bold text-slate-900">Integrations</h2>
            </div>
            <Badge variant={connectedCount > 0 ? 'teal' : 'slate'}>
              {connectedCount} connected
            </Badge>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            <Card>
              <CardContent>
                <div className="flex items-start gap-4">
                  <div className="w-11 h-11 rounded-xl bg-amber-500 flex items-center justify-center text-white font-bold text-lg shrink-0">
                    G
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <h3 className="font-semibold text-slate-900 text-sm">Dexcom CGM</h3>
                      {dexcom?.connected && <span className="w-2 h-2 rounded-full bg-green-500 shrink-0" />}
                      {dexcom?.sandbox && <Badge variant="amber">Test data</Badge>}
                    </div>
                    <p className="text-xs text-slate-500 leading-relaxed">
                      {dexcom?.needsReconnect
                        ? 'Your Dexcom sign-in has expired. Reconnect to see your glucose again.'
                        : dexcom?.connected
                          ? glucose
                            ? `24 hours to ${formatTime(glucose.latest.time)}: average ${glucose.average} mg/dL, ${glucose.inRangePercent}% of readings in range (70–180).`
                            : 'Connected. No glucose readings yet.'
                          : 'Glucose readings and trends from a Dexcom sensor. Readings arrive about an hour late, so do not use them for treatment decisions.'}
                    </p>
                    {dexcomError && <p role="alert" className="mt-1.5 text-xs text-red-600">{dexcomError}</p>}
                  </div>
                  <button
                    onClick={() => handleDexcom(dexcom?.connected ? 'disconnect' : 'connect')}
                    disabled={dexcomBusy}
                    className={`shrink-0 text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors disabled:opacity-50 ${
                      dexcom?.connected
                        ? 'border border-slate-200 text-slate-600 hover:bg-red-50 hover:text-red-600 hover:border-red-200'
                        : 'bg-teal-700 text-white hover:bg-teal-800'
                    }`}
                  >
                    {dexcomBusy ? 'Loading…' : dexcom?.connected ? 'Disconnect' : dexcom?.needsReconnect ? 'Reconnect' : 'Connect'}
                  </button>
                </div>
              </CardContent>
            </Card>
            {integrations.map((integration) => (
              <Card key={integration.id}>
                <CardContent>
                  <div className="flex items-start gap-4">
                    <div className={`w-11 h-11 rounded-xl ${integration.color} flex items-center justify-center text-white font-bold text-lg shrink-0`}>
                      {integration.icon}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <h3 className="font-semibold text-slate-900 text-sm">{integration.name}</h3>
                        {integration.connected && (
                          <span className="w-2 h-2 rounded-full bg-green-500 shrink-0" />
                        )}
                      </div>
                      <p className="text-xs text-slate-500 leading-relaxed">{integration.description}</p>
                    </div>
                    <button
                      onClick={() => toggleConnection(integration.id)}
                      className={`shrink-0 text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors ${
                        integration.connected
                          ? 'bg-green-50 text-green-700 border border-green-200 hover:bg-red-50 hover:text-red-600 hover:border-red-200'
                          : 'bg-teal-700 text-white hover:bg-teal-800'
                      }`}
                    >
                      {integration.connected ? 'Connected' : 'Connect'}
                    </button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>


      </main>
    </div>
  )
}
