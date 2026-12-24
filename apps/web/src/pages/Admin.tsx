
import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useIsAdmin } from '@/lib/use-is-admin'
import { ShieldCheck } from 'lucide-react'
import { Topbar } from '@/components/layout/topbar'
import { Card, CardHeader, CardTitle, CardEyebrow, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { StatCard } from '@/components/ui/stat-card'
import { VideoLibrary } from '@/components/admin/video-library'
import { supabase } from '@/lib/supabase'

// ─── Admin access panel ───────────────────────────────────────────────────────
// Lists the accounts the database treats as admins (profiles.role = 'admin').
// Roles can only be changed in Supabase, never from the app, so a signed-in
// user can't promote themselves.
function AdminAccessPanel() {
  const [admins, setAdmins] = useState<{ user_id: string; full_name: string | null }[] | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    supabase
      .from('profiles')
      .select('user_id, full_name')
      .eq('role', 'admin')
      .order('full_name')
      .then(({ data, error }) => {
        if (error) setError(error.message)
        else setAdmins(data ?? [])
      })
  }, [])

  return (
    <Card>
      <CardHeader>
        <div>
          <CardEyebrow>Access control</CardEyebrow>
          <CardTitle>Admin Access</CardTitle>
        </div>
        {admins && (
          <Badge variant="teal">{admins.length} admin{admins.length !== 1 ? 's' : ''}</Badge>
        )}
      </CardHeader>
      <CardContent>
        <p className="text-xs text-slate-500 mb-4">
          These accounts have the admin role in the database. Admins can open this page and read every
          user's profile.
        </p>

        {error ? (
          <p className="text-xs text-red-600">Couldn't load admins: {error}</p>
        ) : !admins ? (
          <p className="text-xs text-slate-400">Loading…</p>
        ) : (
          <div className="space-y-2 mb-4">
            {admins.map((a) => (
              <div
                key={a.user_id}
                className="flex items-center gap-3 p-3 rounded-xl border border-slate-100 bg-slate-50"
              >
                <div className="w-7 h-7 rounded-full bg-teal-100 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-4 h-4 text-teal-700" />
                </div>
                <p className="flex-1 text-sm text-slate-900 font-medium truncate">{a.full_name || 'Unnamed account'}</p>
                <Badge variant="teal">Admin</Badge>
              </div>
            ))}
          </div>
        )}

        <p className="text-xs text-slate-400">
          To add or remove an admin, set that user's <code>role</code> to <code>admin</code> or{' '}
          <code>patient</code> in Supabase → Table Editor → profiles. Roles can't be changed from the app.
        </p>
      </CardContent>
    </Card>
  )
}

// ─── Main page ────────────────────────────────────────────────────────────────
export default function Admin() {
  const navigate = useNavigate()

  const isAdmin = useIsAdmin()

  // Non-admins are sent back to the dashboard. The admin role comes from the
  // database (is_admin()), and RLS enforces it for any real data on this page.
  useEffect(() => {
    if (isAdmin === false) navigate('/dashboard', { replace: true })
  }, [isAdmin, navigate])

  if (isAdmin !== true) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="w-8 h-8 border-2 border-teal-700 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <Topbar eyebrow="Clinician Portal" title="Admin Dashboard" />

      <main className="flex-1 overflow-y-auto p-5 lg:p-6 space-y-6">

        {/* Top stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <StatCard label="Avg Compliance" value="—" sub="No data yet" accent />
          <StatCard label="Active Patients" value="—" sub="No data yet" />
          <StatCard label="Paid Subscriptions" value="—" sub="No data yet" />
          <StatCard label="Monthly Revenue" value="—" sub="No data yet" />
        </div>

        {/* Patient selector + compliance */}
        <div className="grid lg:grid-cols-2 gap-5">
          <Card>
            <CardHeader>
              <div>
                <CardEyebrow>Clinician view</CardEyebrow>
                <CardTitle>Patient Profiles</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-slate-400">No patient data yet.</p>
            </CardContent>
          </Card>

          {/* Compliance report */}
          <Card>
            <CardHeader>
              <div>
                <CardEyebrow>Adherence tracking</CardEyebrow>
                <CardTitle>Compliance Report</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-slate-400">No adherence data yet.</p>
            </CardContent>
          </Card>
        </div>

        {/* Admin Inbox */}
        <Card>
          <CardHeader>
            <div>
              <CardEyebrow>Patient messages</CardEyebrow>
              <CardTitle>Admin Inbox</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-slate-400">No messages yet.</p>
          </CardContent>
        </Card>

        <VideoLibrary />

        {/* Admin Access Management */}
        <AdminAccessPanel />

      </main>
    </div>
  )
}
