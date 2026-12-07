import { useState, useEffect } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Eye, EyeOff, AlertCircle, CheckCircle, Activity } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { PRIVACY_POLICY_VERSION } from '@/lib/privacy-consent'

type Mode = 'signin' | 'signup' | 'forgot'

export default function Login() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  const [mode, setMode] = useState<Mode>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [agreed, setAgreed] = useState(false)
  const [fullName, setFullName] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  useEffect(() => {
    const err = searchParams.get('error')
    if (err === 'auth_callback_failed') setError('Authentication failed. Please try again.')
    if (err === 'not_admin') setError('You do not have admin access.')
    if (searchParams.get('confirmed') === '1') setSuccess('Email confirmed! Please sign in.')
    if (searchParams.get('declined') === '1') setSuccess('Your account was deleted. You can sign up again any time.')
  }, [searchParams])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setSuccess(null)
    setLoading(true)

    try {
      if (mode === 'forgot') {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/auth/reset-password`,
        })
        if (error) throw error
        setSuccess('Password reset link sent — check your email.')
        setLoading(false)
        return
      }

      if (mode === 'signup') {
        if (password !== confirmPassword) throw new Error("Passwords don't match. Please type the same password in both boxes.")
        if (!agreed) throw new Error('Please agree to the Privacy Policy to create an account.')
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            // The checkbox agreement; a database trigger records it in
            // privacy_consents when the account is created.
            data: { full_name: fullName, privacy_accepted_at: new Date().toISOString(), privacy_policy_version: PRIVACY_POLICY_VERSION },
            emailRedirectTo: `${window.location.origin}/auth/callback`,
          },
        })
        if (error) throw error
        // Supabase never creates a second account for an email that's already
        // registered. Instead it returns a placeholder user with no identities
        // (and sends nothing), so say so rather than "Account created".
        if (data.user && data.user.identities?.length === 0) {
          throw new Error('An account with this email already exists. Sign in instead — use "Forgot password?" if you don\'t remember it, or "Continue with Google" if you signed up with Google.')
        }
        setSuccess('Account created! Check your email to confirm, then sign in.')
        setMode('signin')
        setLoading(false)
        return
      }

      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) throw error
      navigate('/dashboard', { replace: true })
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Something went wrong.')
      setLoading(false)
    }
  }

  // Google sign-in. If the Google email matches an existing account, Supabase
  // links Google to that account (same user, same data) instead of creating a new one.
  async function handleGoogle() {
    setError(null)
    setSuccess(null)
    setLoading(true)
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    })
    // On success the browser is already on its way to Google.
    if (error) {
      setError(error.message)
      setLoading(false)
    }
  }

  const titles: Record<Mode, { heading: string; sub: string; cta: string }> = {
    signin: { heading: 'Welcome back', sub: 'Sign in to your metabolic health account', cta: 'Sign in' },
    signup: { heading: 'Create account', sub: 'Start your metabolic health journey', cta: 'Create account' },
    forgot: { heading: 'Reset password', sub: "We'll send a reset link to your email", cta: 'Send reset link' },
  }

  const { heading, sub, cta } = titles[mode]
  // Show the mismatch once they've started typing the second password.
  const passwordsMismatch = mode === 'signup' && confirmPassword.length > 0 && confirmPassword !== password
  const signupIncomplete = mode === 'signup' && (!agreed || confirmPassword !== password)

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="flex flex-col items-center mb-8">
          <div className="w-14 h-14 rounded-2xl bg-teal-700 flex items-center justify-center mb-3 shadow-lg shadow-teal-200">
            <Activity className="w-7 h-7 text-white" strokeWidth={2.5} />
          </div>
          <h1 className="text-2xl font-bold text-slate-900">{heading}</h1>
          <p className="text-sm text-slate-500 mt-1">{sub}</p>
        </div>

        {/* Card */}
        <div className="bg-white rounded-3xl shadow-xl shadow-slate-100 border border-slate-100 p-8">
          {/* Mode tabs */}
          {mode !== 'forgot' && (
            <div className="flex bg-slate-100 rounded-xl p-1 mb-6">
              {(['signin', 'signup'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => { setMode(m); setError(null); setSuccess(null); setConfirmPassword('') }}
                  className={`flex-1 text-sm font-semibold py-2 rounded-lg transition-all ${
                    mode === m
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  {m === 'signin' ? 'Sign in' : 'Sign up'}
                </button>
              ))}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'signup' && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Full name</label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Ava Morgan"
                  required
                  className="w-full border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent transition-all placeholder:text-slate-300"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Email address</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
                autoComplete="email"
                className="w-full border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent transition-all placeholder:text-slate-300"
              />
            </div>

            {mode !== 'forgot' && (
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-slate-700">Password</label>
                  {mode === 'signin' && (
                    <button
                      type="button"
                      onClick={() => { setMode('forgot'); setError(null) }}
                      className="text-xs text-teal-700 hover:text-teal-900 font-medium"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <input
                    type={showPw ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={mode === 'signup' ? 'Min. 8 characters' : '••••••••'}
                    required
                    minLength={mode === 'signup' ? 8 : undefined}
                    autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                    className="w-full border border-slate-200 rounded-xl px-4 py-3 pr-11 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent transition-all placeholder:text-slate-300"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    tabIndex={-1}
                  >
                    {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            )}

            {mode === 'signup' && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Confirm password</label>
                <input
                  type={showPw ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Type it again"
                  required
                  autoComplete="new-password"
                  className={`w-full border rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:border-transparent transition-all placeholder:text-slate-300 ${
                    passwordsMismatch ? 'border-red-300 focus:ring-red-400' : 'border-slate-200 focus:ring-teal-500'
                  }`}
                />
                {passwordsMismatch && <p className="mt-1.5 text-xs text-red-500">Passwords don't match.</p>}
              </div>
            )}

            {mode === 'signup' && (
              <label className="flex items-start gap-2.5 text-xs text-slate-600 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={agreed}
                  onChange={(e) => setAgreed(e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-teal-600 shrink-0"
                />
                <span>
                  I have read and agree to the{' '}
                  <Link to="/privacy" target="_blank" className="font-semibold text-teal-700 hover:underline">Privacy Policy</Link>.
                </span>
              </label>
            )}

            {error && (
              <div className="flex gap-2 p-3 bg-red-50 border border-red-100 rounded-xl text-red-700">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <p className="text-xs">{error}</p>
              </div>
            )}

            {success && (
              <div className="flex gap-2 p-3 bg-green-50 border border-green-100 rounded-xl text-green-700">
                <CheckCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <p className="text-xs">{success}</p>
              </div>
            )}

            <button
              type="submit"
              disabled={loading || signupIncomplete}
              className="w-full bg-teal-700 text-white font-semibold py-3 rounded-xl hover:bg-teal-800 active:scale-[0.98] transition-all disabled:opacity-60 disabled:cursor-not-allowed text-sm shadow-md shadow-teal-100 mt-1"
            >
              {loading ? 'Please wait…' : cta}
            </button>

            {mode === 'forgot' && (
              <button
                type="button"
                onClick={() => { setMode('signin'); setError(null); setSuccess(null) }}
                className="w-full text-sm text-slate-500 hover:text-slate-700 font-medium py-2"
              >
                ← Back to sign in
              </button>
            )}
          </form>

          {/* Google, below the email form */}
          {mode !== 'forgot' && (
            <>
              <div className="flex items-center gap-3 my-5">
                <div className="h-px flex-1 bg-slate-100" />
                <span className="text-xs font-medium text-slate-400">or</span>
                <div className="h-px flex-1 bg-slate-100" />
              </div>
              <button
                type="button"
                onClick={handleGoogle}
                disabled={loading}
                className="w-full flex items-center justify-center gap-3 border border-slate-200 bg-white text-slate-700 font-semibold py-3 rounded-xl hover:bg-slate-50 active:scale-[0.98] transition-all disabled:opacity-60 disabled:cursor-not-allowed text-sm"
              >
                <GoogleLogo />
                Continue with Google
              </button>
              {mode === 'signup' && (
                <p className="mt-2 text-center text-[11px] text-slate-400">
                  With Google, you’ll review and agree to our Privacy Policy right after signing in.
                </p>
              )}
            </>
          )}
        </div>

        <p className="text-center text-xs text-slate-400 mt-6">
          🔒 Encrypted storage · No data selling
        </p>
        <p className="text-center text-xs mt-2">
          <Link to="/privacy" className="text-slate-400 hover:text-teal-700 underline-offset-2 hover:underline">Privacy Policy</Link>
        </p>
      </div>
    </div>
  )
}

// Google's standard multicolor "G" mark, as required by Google's sign-in branding guidelines.
function GoogleLogo() {
  return (
    <svg className="w-4 h-4" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  )
}
