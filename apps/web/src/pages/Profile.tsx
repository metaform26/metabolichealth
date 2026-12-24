import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { Topbar } from '@/components/layout/topbar'
import { Card, CardHeader, CardTitle, CardEyebrow, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { OnboardingPanel } from '@/components/onboarding/onboarding-panel'
import { supabase } from '@/lib/supabase'
import { ageFromDob, dobError } from '@/lib/age'
import { loadDisplayProfile, isEmbeddedImage } from '@/lib/display-profile'
import { AlertCircle, CheckCircle, Camera, ChevronLeft, AlertTriangle } from 'lucide-react'
import { checkTimeline, getMinBodyFat } from '@/components/onboarding/onboarding-panel'
import type { UserProfile, ActivityLevel, GoalType, Symptom, ConditionFocus } from '@/lib/types'

// Starting values for an account with no saved health profile yet.
const fallbackProfile: UserProfile = {
  age: 35,
  dateOfBirth: null,
  sex: 'female',
  heightInches: 65,
  weightLbs: 160,
  bodyFatPercent: 28,
  waistInches: 34,
  activityLevel: 'sedentary',
  goal: 'moderateLoss',
  userGoals: { targetWeightLbs: null, targetBodyFatPercent: null, targetDays: null },
  conditionFocus: [],
  onGlp1: false,
  symptoms: [],
  conditions: [],
}

// Profile pictures live in Supabase Storage (avatars/<user id>/avatar.jpg); only
// the short URL goes in user_metadata. A picture stored in user_metadata itself
// ends up in every login token and makes Supabase reject all requests.

async function uploadAvatar(userId: string, image: Blob): Promise<string> {
  const path = `${userId}/avatar.jpg`
  const { error } = await supabase.storage.from('avatars')
    .upload(path, image, { upsert: true, contentType: 'image/jpeg', cacheControl: '3600' })
  if (error) throw new Error(`Photo upload: ${error.message}`)
  const { data } = supabase.storage.from('avatars').getPublicUrl(path)
  // The file name never changes, so add a version to show the new picture right away.
  return `${data.publicUrl}?v=${Date.now()}`
}

const inputCls = 'w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent transition-all bg-white'

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-xs font-semibold text-slate-600 mb-1.5">{label}</label>
      {children}
    </div>
  )
}

export default function Profile() {
  const navigate = useNavigate()
  const [profile, setProfile] = useState<UserProfile>(fallbackProfile)
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null)
  const [avatarFile, setAvatarFile] = useState<Blob | null>(null) // picked, not uploaded yet
  const [loaded, setLoaded] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!session) throw new Error('you are signed out')
      setEmail(session.user.email ?? '')
      const display = await loadDisplayProfile(session.user)
      setFullName(display.name)
      const metaAvatar = (session.user.user_metadata?.avatar_url as string) ?? null
      if (isEmbeddedImage(metaAvatar)) {
        // A picture from before avatars moved to Storage: keep showing it and
        // move it to Storage on the next save, so the user doesn't lose it.
        setAvatarUrl(metaAvatar)
        fetch(metaAvatar!).then((r) => r.blob()).then(setAvatarFile).catch(() => setAvatarUrl(display.avatarUrl))
      } else {
        setAvatarUrl(display.avatarUrl)
      }

      const { data, error: healthError } = await supabase
        .from('user_health_profiles')
        .select('*')
        .eq('user_id', session.user.id)
        .maybeSingle()

      if (healthError) throw new Error(healthError.message)

      if (data) {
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
      setLoaded(true)
    }).catch((err) => {
      setLoadError(`Couldn't load your profile (${err instanceof Error ? err.message : 'unknown error'}). Nothing was changed — try reloading, or signing out and back in.`)
    })
  }, [])

  function handleAvatarUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => {
        const size = 256
        const canvas = document.createElement('canvas')
        canvas.width = size
        canvas.height = size
        const ctx = canvas.getContext('2d')
        if (!ctx) return
        const scale = Math.max(size / img.width, size / img.height)
        const w = img.width * scale
        const h = img.height * scale
        ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h)
        // Preview now; the file is uploaded when the user saves.
        setAvatarUrl(canvas.toDataURL('image/jpeg', 0.8))
        canvas.toBlob((blob) => setAvatarFile(blob), 'image/jpeg', 0.8)
      }
      img.src = reader.result as string
    }
    reader.readAsDataURL(file)
  }

  async function handleSave() {
    if (!loaded) return
    setSaving(true)
    setError(null)
    setSuccess(false)

    // Date of birth is optional here (older accounts only have an age), but must be valid
    if (profile.dateOfBirth) {
      const dobProblem = dobError(profile.dateOfBirth)
      if (dobProblem) {
        setError(`Date of birth: ${dobProblem}`)
        setSaving(false)
        return
      }
    }

    // Body fat minimum check
    const minBf = getMinBodyFat(profile.sex)
    if (profile.userGoals.targetBodyFatPercent !== null && profile.userGoals.targetBodyFatPercent < minBf) {
      setError(`Target body fat ${profile.userGoals.targetBodyFatPercent}% is below the safe minimum of ${minBf}% for ${profile.sex === 'male' ? 'men' : 'women'}. Please set a higher target.`)
      setSaving(false)
      return
    }

    // Timeline safety check
    const tw = profile.userGoals.targetWeightLbs ?? profile.weightLbs
    const tbf = profile.userGoals.targetBodyFatPercent ?? profile.bodyFatPercent
    const days = profile.userGoals.targetDays ?? 90
    if (tw !== profile.weightLbs || tbf !== profile.bodyFatPercent) {
      const check = checkTimeline(profile.weightLbs, tw, profile.bodyFatPercent, tbf, days, profile.goal)
      if (!check.safe) {
        setError(`Unsafe timeline: ${check.warning} Please increase the duration to at least ${check.minDays} days (${Math.round(check.minDays / 7)} weeks).`)
        setSaving(false)
        return
      }
    }

    try {
      // supabase-js keeps the session fresh on its own; just use the current one.
      // (This used to force a refresh and sign the user out everywhere if it failed.)
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) throw new Error('You are signed out — please sign in again.')

      const payload = {
        age: profile.age,
        date_of_birth: profile.dateOfBirth,
        sex: profile.sex,
        height_inches: profile.heightInches,
        weight_lbs: profile.weightLbs,
        body_fat_percent: profile.bodyFatPercent,
        waist_inches: profile.waistInches,
        activity_level: profile.activityLevel,
        goal: profile.goal,
        target_weight_lbs: profile.userGoals.targetWeightLbs,
        target_body_fat_percent: profile.userGoals.targetBodyFatPercent,
        target_days: profile.userGoals.targetDays,
        condition_focus: profile.conditionFocus,
        on_glp1: profile.onGlp1,
        symptoms: profile.symptoms,
        conditions: profile.conditions,
      }

      // Check whether a row already exists for this user
      const { data: existing } = await supabase
        .from('user_health_profiles')
        .select('user_id')
        .eq('user_id', session.user.id)
        .maybeSingle()

      const { error: dbError } = existing
        ? await supabase.from('user_health_profiles').update(payload).eq('user_id', session.user.id)
        : await supabase.from('user_health_profiles').insert({ user_id: session.user.id, ...payload })

      if (dbError) throw new Error(`DB: ${dbError.message ?? JSON.stringify(dbError)} | uid=${session.user.id} | op=${existing ? 'UPDATE' : 'INSERT'}`)

      // Only ever store a URL here, never the image itself.
      let savedAvatarUrl = isEmbeddedImage(avatarUrl) ? null : avatarUrl
      if (isEmbeddedImage(session.user.user_metadata?.avatar_url as string)) {
        // The old embedded picture makes the login token too big for Storage to
        // accept, so take it out of the account and get a fresh, small token first.
        const { error: clearError } = await supabase.auth.updateUser({ data: { avatar_url: null } })
        if (clearError) throw new Error(`Auth: ${clearError.message}`)
        const { error: refreshError } = await supabase.auth.refreshSession()
        if (refreshError) throw new Error(`Couldn't refresh your sign-in: ${refreshError.message}`)
      }
      if (avatarFile) savedAvatarUrl = await uploadAvatar(session.user.id, avatarFile)

      // profiles holds the user's own name and photo (Google sign-in overwrites
      // user_metadata). Save it first: updateUser below tells the top bar to refresh.
      const { error: nameError } = await supabase
        .from('profiles')
        .update({ full_name: fullName, avatar_url: savedAvatarUrl })
        .eq('user_id', session.user.id)
      if (nameError) throw new Error(`Profile: ${nameError.message}`)

      const { error: metaError } = await supabase.auth.updateUser({
        data: { full_name: fullName, avatar_url: savedAvatarUrl },
      })
      if (metaError) throw new Error(`Auth: ${metaError.message ?? JSON.stringify(metaError)}`)

      setAvatarFile(null)
      setAvatarUrl(savedAvatarUrl)

      setSuccess(true)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Something went wrong.')
    } finally {
      setSaving(false)
    }
  }

  // Don't show the form until the saved profile is in it: saving earlier would
  // overwrite the real profile with the starting values.
  if (!loaded) {
    return (
      <div className="flex flex-col h-full overflow-hidden">
        <Topbar eyebrow="Account" title="Profile" />
        <div className="flex flex-1 items-center justify-center p-6">
          {loadError ? (
            <div role="alert" className="flex gap-2 p-3 bg-red-50 border border-red-100 rounded-xl text-red-700">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <p className="text-xs">{loadError}</p>
            </div>
          ) : (
            <div role="status" aria-label="Loading your profile" className="w-8 h-8 border-2 border-teal-700 border-t-transparent rounded-full animate-spin" />
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <Topbar eyebrow="Account" title="Profile" />

      <main className="flex-1 min-w-0 p-5 lg:p-6 overflow-y-auto">
        <div className="max-w-2xl mx-auto space-y-5">
          <button
            onClick={() => navigate('/dashboard')}
            className="flex items-center gap-1 text-sm font-semibold text-teal-700 hover:text-teal-900 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
            Back to Goals
          </button>

          <Card>
            <CardHeader>
              <div>
                <CardEyebrow>Account</CardEyebrow>
                <CardTitle>Your details</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-4">
                <div
                  onClick={() => fileRef.current?.click()}
                  className="w-20 h-20 rounded-full bg-slate-100 border-2 border-dashed border-slate-200 flex items-center justify-center cursor-pointer hover:border-teal-300 hover:bg-teal-50/30 transition-all overflow-hidden shrink-0 relative"
                >
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleAvatarUpload}
                  />
                  {avatarUrl ? (
                    <img src={avatarUrl} alt="Profile" className="w-full h-full object-cover" />
                  ) : (
                    <Camera className="w-6 h-6 text-slate-400" />
                  )}
                </div>
                <div className="text-sm">
                  <p className="font-semibold text-slate-700">{avatarUrl ? 'Change photo' : 'Upload photo'}</p>
                  <p className="text-xs text-slate-400 mt-0.5">Click to upload a profile picture</p>
                </div>
              </div>
              <Field label="Full name">
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className={inputCls}
                />
              </Field>
              <Field label="Email">
                <input
                  type="email"
                  value={email}
                  disabled
                  className={`${inputCls} opacity-60 cursor-not-allowed`}
                />
              </Field>
            </CardContent>
          </Card>

          <Card>
            <OnboardingPanel profile={profile} onChange={setProfile} />
          </Card>

          {error && (
            <div className="flex gap-2 p-3 bg-red-50 border border-red-100 rounded-xl text-red-700">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <p className="text-xs">{error}</p>
            </div>
          )}

          {success && (
            <div className="flex gap-2 p-3 bg-green-50 border border-green-100 rounded-xl text-green-700">
              <CheckCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <p className="text-xs">Profile updated.</p>
            </div>
          )}

          <div className="flex justify-end pb-2">
            <Button onClick={handleSave} loading={saving}>Save changes</Button>
          </div>
        </div>
      </main>
    </div>
  )
}
