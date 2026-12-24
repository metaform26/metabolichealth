import { BrowserRouter, Routes, Route, Navigate, Outlet, useNavigate } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { Sidebar } from '@/components/layout/sidebar'
import { MobileNav } from '@/components/layout/mobile-nav'
import Login from '@/pages/Login'
import AuthCallback from '@/pages/AuthCallback'
import ResetPassword from '@/pages/ResetPassword'
import Onboarding from '@/pages/Onboarding'
import Dashboard from '@/pages/Dashboard'
import Profile from '@/pages/Profile'
import Membership from '@/pages/Membership'
import Tracking from '@/pages/Tracking'
import Progress from '@/pages/Progress'
import Explore from '@/pages/Explore'
import Devices from '@/pages/Devices'
import DexcomCallback from '@/pages/DexcomCallback'
import Admin from '@/pages/Admin'
import AppOverview from '@/pages/AppOverview'
import Privacy from '@/pages/Privacy'
import Consent from '@/pages/Consent'
import { prefetchPages } from '@/lib/prefetch'
import { hasPrivacyConsent } from '@/lib/privacy-consent'

function ProtectedLayout() {
  const navigate = useNavigate()
  const [checking, setChecking] = useState(true)

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!session) {
        navigate('/login', { replace: true })
      } else if (!(await hasPrivacyConsent(session.user.id).catch(() => true))) {
        // New accounts agree to the privacy policy before anything else.
        // (If the check itself fails, don't lock existing users out.)
        navigate('/consent', { replace: true })
      } else if (!session.user.user_metadata?.onboarded) {
        navigate('/onboarding', { replace: true })
      } else {
        prefetchPages(session.user.id)
      }
      setChecking(false)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) navigate('/login', { replace: true })
    })

    return () => subscription.unsubscribe()
  }, [navigate])

  if (checking) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-50">
        <div className="w-8 h-8 border-2 border-teal-700 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden pb-20 lg:pb-0">
        <Outlet />
      </div>
      <MobileNav />
    </div>
  )
}

// Onboarding sits outside ProtectedLayout, so it gets its own check: signed in,
// and agreed to the privacy policy.
function RequireConsent({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate()
  const [ok, setOk] = useState(false)
  useEffect(() => {
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!session) { navigate('/login', { replace: true }); return }
      if (!(await hasPrivacyConsent(session.user.id).catch(() => true))) { navigate('/consent', { replace: true }); return }
      setOk(true)
    })
  }, [navigate])
  if (!ok) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-50">
        <div className="w-8 h-8 border-2 border-teal-700 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }
  return <>{children}</>
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/auth/callback" element={<AuthCallback />} />
        <Route path="/auth/reset-password" element={<ResetPassword />} />
        <Route path="/consent" element={<Consent />} />
        <Route path="/onboarding" element={<RequireConsent><Onboarding /></RequireConsent>} />
        <Route element={<ProtectedLayout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/membership" element={<Membership />} />
          <Route path="/tracking" element={<Tracking />} />
          <Route path="/progress" element={<Progress />} />
          <Route path="/explore" element={<Explore />} />
          <Route path="/devices" element={<Devices />} />
          <Route path="/devices/dexcom/callback" element={<DexcomCallback />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="/overview" element={<AppOverview />} />
        </Route>
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
