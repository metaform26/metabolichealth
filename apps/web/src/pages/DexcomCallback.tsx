import { useEffect, useRef } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { finishDexcomConnection } from '@/lib/dexcom'

// Dexcom sends the user back here after sign-in, with a code that works once
// and expires after a minute.
export default function DexcomCallback() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const started = useRef(false)

  useEffect(() => {
    if (started.current) return // the code can't be sent twice
    started.current = true

    const done = (dexcomError?: string) => navigate('/devices', { replace: true, state: { dexcomError } })
    const code = searchParams.get('code')
    const state = searchParams.get('state')

    if (searchParams.get('error') === 'access_denied') {
      done('Dexcom was not connected because access was declined.')
    } else if (!code || !state) {
      done('Dexcom sign-in did not finish. Please connect again.')
    } else {
      finishDexcomConnection(code, state).then(() => done(), (e: Error) => done(e.message))
    }
  }, [navigate, searchParams])

  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 bg-slate-50">
      <div className="w-8 h-8 border-2 border-teal-700 border-t-transparent rounded-full animate-spin" />
      <p className="text-sm text-slate-500">Connecting Dexcom…</p>
    </div>
  )
}
