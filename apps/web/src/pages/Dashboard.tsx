import { useState, useMemo, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Topbar } from '@/components/layout/topbar'
import { StatCard } from '@/components/ui/stat-card'
import { Card, CardHeader, CardTitle, CardEyebrow, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { AlertItem } from '@/components/ui/alert-item'
import { OnboardingPanel } from '@/components/onboarding/onboarding-panel'
import { MacroBars } from '@/components/dashboard/macro-bars'
import { PlanBlocks } from '@/components/dashboard/plan-blocks'
import { calculatePrescription } from '@/lib/metabolic-engine'
import { supabase } from '@/lib/supabase'
import { ageFromDob } from '@/lib/age'
import type { UserProfile, MetabolicPrescription, ActivityLevel, GoalType, Symptom, ConditionFocus } from '@/lib/types'

// Nothing is calculated until the user's own profile has loaded, so the page
// never shows numbers that aren't theirs.
export default function Dashboard() {
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [status, setStatus] = useState<'loading' | 'missing' | 'failed'>('loading')

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!session) return
      const { data, error } = await supabase
        .from('user_health_profiles')
        .select('*')
        .eq('user_id', session.user.id)
        .maybeSingle()
      if (error) throw new Error(error.message)
      if (!data) {
        setStatus('missing')
      } else {
        setProfile({
          age: data.date_of_birth ? ageFromDob(data.date_of_birth) : data.age,
          dateOfBirth: data.date_of_birth ?? null,
          sex: data.sex as 'male' | 'female',
          heightInches: data.height_inches,
          weightLbs: data.weight_lbs,
          bodyFatPercent: data.body_fat_percent,
          waistInches: data.waist_inches ?? 34,
          activityLevel: data.activity_level as ActivityLevel,
          goal: data.goal as GoalType,
          userGoals: {
            targetWeightLbs: data.target_weight_lbs ?? null,
            targetBodyFatPercent: data.target_body_fat_percent ?? null,
            targetDays: data.target_days ?? null,
          },
          conditionFocus: (data.condition_focus ?? []) as ConditionFocus[],
          onGlp1: data.on_glp1,
          symptoms: (data.symptoms ?? []) as Symptom[],
          conditions: data.conditions ?? [],
        })
      }
    }).catch((err) => {
      console.error("Couldn't load the health profile:", err)
      setStatus('failed')
    })
  }, [])

  if (profile) return <Goals initialProfile={profile} />

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <Topbar eyebrow="Metabolic Goals" title="Your Personalized Goal" />
      <div className="flex flex-1 items-center justify-center p-6 text-center text-sm text-slate-500">
        {status === 'loading' ? (
          <div role="status" aria-label="Loading your goals" className="w-8 h-8 border-2 border-teal-700 border-t-transparent rounded-full animate-spin" />
        ) : status === 'missing' ? (
          <p>
            Add your details on the{' '}
            <Link to="/profile" className="font-semibold text-teal-700 hover:underline">Profile page</Link>{' '}
            to see your goals.
          </p>
        ) : (
          <p role="alert">Your goals couldn’t be loaded. Please refresh the page to try again.</p>
        )}
      </div>
    </div>
  )
}

function Goals({ initialProfile }: { initialProfile: UserProfile }) {
  const [profile, setProfile] = useState(initialProfile)
  const [showOnboarding, setShowOnboarding] = useState(false)

  const rx: MetabolicPrescription = useMemo(() => calculatePrescription(profile), [profile])

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <Topbar eyebrow="Metabolic Goals" title="Your Personalized Goal" />

      <div className="flex flex-1 min-h-0 overflow-hidden">
        {showOnboarding && (
          <aside className="w-full lg:w-80 xl:w-96 shrink-0 border-r border-slate-100 bg-white overflow-y-auto">
            <OnboardingPanel
              profile={profile}
              onChange={setProfile}
              onClose={() => setShowOnboarding(false)}
            />
          </aside>
        )}

        <main className="flex-1 min-w-0 p-5 lg:p-6 space-y-5 overflow-y-auto">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <StatCard label="BMR" value={`${rx.bmr.toLocaleString()} kcal`} sub="Harris-Benedict estimate" />
            <StatCard label="TDEE" value={`${rx.tdee.toLocaleString()} kcal`} sub="Activity adjusted" />
            <StatCard label="Daily Calories" value={`${rx.targetCalories.toLocaleString()} kcal`} sub="Goal adjusted" accent />
            <StatCard label="Protein Target" value={`${rx.proteinGrams}g`} sub={`${rx.proteinPerKg}g/kg · goal adjusted`} />
          </div>

          <Card>
            <CardHeader>
              <div>
                <CardEyebrow>Current metabolic parameters</CardEyebrow>
                <CardTitle>Body Assessment</CardTitle>
              </div>
              <Badge variant="slate">{rx.obesityClass}</Badge>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { label: 'BMI', value: rx.bmi.toFixed(1), sub: rx.bmiClass },
                  { label: 'Body Fat', value: profile.bodyFatPercent == null ? 'N/A' : `${profile.bodyFatPercent}%`, sub: rx.bodyFatClass ?? 'Not known' },
                  { label: 'Lean Mass', value: rx.leanMassLbs == null ? 'N/A' : `${rx.leanMassLbs.toFixed(1)} lbs`, sub: rx.leanMassKg == null ? 'Needs body fat %' : `${rx.leanMassKg} kg` },
                  { label: 'Weight', value: `${profile.weightLbs} lbs`, sub: `${rx.weightKg} kg` },
                ].map(({ label, value, sub }) => (
                  <div key={label} className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-400 mb-2">{label}</p>
                    <p className="text-xl font-bold text-slate-900 leading-none">{value}</p>
                    <p className="text-xs text-slate-400 font-medium mt-1.5">{sub}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <div className="grid sm:grid-cols-2 gap-5">
            <Card>
              <CardHeader>
                <CardTitle>Macro Plan</CardTitle>
                <Badge variant="teal">{rx.dietPattern.replace(/([A-Z])/g, ' $1').trim()}</Badge>
              </CardHeader>
              <CardContent>
                <MacroBars
                  protein={rx.proteinGrams}
                  carbs={rx.carbGrams}
                  fat={rx.fatGrams}
                  calories={rx.targetCalories}
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Wellness Alerts</CardTitle>
                <Badge variant={rx.alerts.length > 0 ? 'red' : 'green'}>
                  {rx.alerts.length > 0 ? `${rx.alerts.length} active` : 'All clear'}
                </Badge>
              </CardHeader>
              <CardContent>
                {rx.alerts.length === 0 ? (
                  <p className="text-sm text-slate-400">No alerts for current profile.</p>
                ) : (
                  <div className="space-y-2">
                    {rx.alerts.map((alert, i) => (
                      <AlertItem key={i} alert={alert} />
                    ))}
                  </div>
                )}
                <p className="mt-3 text-xs leading-relaxed text-slate-400">
                  General wellness information based on what you entered, not medical advice. No one monitors these alerts.
                </p>
              </CardContent>
            </Card>
          </div>

          <PlanBlocks rx={rx} onGlp1={profile.onGlp1} />
        </main>
      </div>
    </div>
  )
}
