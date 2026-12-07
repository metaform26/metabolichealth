import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Activity, AlertCircle, Loader2 } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { hasPrivacyConsent, acceptPrivacyPolicy, declineAndDeleteAccount } from '@/lib/privacy-consent'
import { PrivacyPolicyContent, PRIVACY_EFFECTIVE_DATE } from '@/pages/Privacy'

// Shown once, after signing up (email or Google) and before Onboarding.
// Agree → continue into the app. Decline → the account is deleted.
export default function Consent() {
  const navigate = useNavigate()
  const [userId, setUserId] = useState<string | null>(null)
  const [busy, setBusy] = useState<'agree' | 'decline' | null>(null)
  const [confirmDecline, setConfirmDecline] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!session) { navigate('/login', { replace: true }); return }
      try {
        // Already agreed (or an existing, exempt account): nothing to do here.
        if (await hasPrivacyConsent(session.user.id)) { navigate('/dashboard', { replace: true }); return }
      } catch (err) {
        setError(`Couldn't check your agreement: ${err instanceof Error ? err.message : String(err)}`)
      }
      setUserId(session.user.id)
    })
  }, [navigate])

  async function agree() {
    if (!userId) return
    setBusy('agree')
    setError(null)
    try {
      await acceptPrivacyPolicy(userId)
      navigate('/dashboard', { replace: true }) // goes on to Onboarding if not done yet
    } catch (err) {
      setError(`Couldn't save your agreement: ${err instanceof Error ? err.message : String(err)}`)
      setBusy(null)
    }
  }

  async function decline() {
    setBusy('decline')
    setError(null)
    try {
      await declineAndDeleteAccount()
      navigate('/login?declined=1', { replace: true })
    } catch (err) {
      setError(`Couldn't delete your account: ${err instanceof Error ? err.message : String(err)}`)
      setBusy(null)
    }
  }

  if (!userId && !error) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-50">
        <div className="w-8 h-8 border-2 border-teal-700 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-10">
      <div className="mx-auto max-w-2xl">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-700">
            <Activity className="h-6 w-6 text-white" strokeWidth={2.5} />
          </div>
          <h1 className="text-2xl font-bold text-slate-900">Before you start</h1>
          <p className="mt-1 text-sm text-slate-500">
            Please review our Privacy Policy (effective {PRIVACY_EFFECTIVE_DATE}). You need to agree to it to use Metabolic Health.
          </p>
        </div>

        <div className="rounded-3xl border border-slate-100 bg-white shadow-sm">
          <div className="max-h-[50vh] space-y-8 overflow-y-auto p-6 sm:p-8">
            <PrivacyPolicyContent />
          </div>

          <div className="space-y-3 border-t border-slate-100 p-6 sm:p-8">
            {error && (
              <div className="flex gap-2 rounded-xl border border-red-100 bg-red-50 p-3 text-red-700">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <p className="text-xs">{error}</p>
              </div>
            )}

            {confirmDecline ? (
              <div className="space-y-3 rounded-xl border border-red-100 bg-red-50 p-4">
                <p className="text-sm text-red-700">
                  Declining deletes your new account. You can sign up again any time.
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmDecline(false)}
                    disabled={busy !== null}
                    className="flex-1 rounded-xl border border-slate-200 bg-white py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                  >
                    Go back
                  </button>
                  <button
                    type="button"
                    onClick={decline}
                    disabled={busy !== null}
                    className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-red-600 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
                  >
                    {busy === 'decline' && <Loader2 className="h-4 w-4 animate-spin" />}
                    Delete my account
                  </button>
                </div>
              </div>
            ) : (
              <>
                <button
                  type="button"
                  onClick={agree}
                  disabled={busy !== null || !userId}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-700 py-3 text-sm font-semibold text-white shadow-md shadow-teal-100 hover:bg-teal-800 disabled:opacity-60"
                >
                  {busy === 'agree' && <Loader2 className="h-4 w-4 animate-spin" />}
                  Agree and continue
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDecline(true)}
                  disabled={busy !== null || !userId}
                  className="w-full rounded-xl py-2.5 text-sm font-medium text-slate-500 hover:text-slate-700 disabled:opacity-60"
                >
                  Decline
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
