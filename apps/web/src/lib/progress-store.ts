import { supabase } from '@/lib/supabase'
import { setCached } from '@/lib/page-cache'
import type { Database } from '@/lib/database.types'

export interface CheckIn {
  id: string
  date: string
  weight: number
  waist: number
  bodyFat: number | null // null = not known (N/A)
}

// Measurements and goals from the user's health profile (set during onboarding
// and on the Profile page). Any of these can be missing.
export interface ProfileStats {
  heightInches: number | null
  weight: number | null
  waist: number | null
  bodyFat: number | null
  baselineWeight: number | null
  targetWeight: number | null
  targetBodyFat: number | null
}

export interface ProgressData {
  logs: CheckIn[]
  profile: ProfileStats | null
}

export const PROGRESS_KEY = 'progress'

export function rowToCheckIn(row: Database['public']['Tables']['progress_check_ins']['Row']): CheckIn {
  return {
    id: row.id,
    date: row.date,
    weight: Number(row.weight_lbs ?? 0),
    waist: Number(row.waist_inches ?? 0),
    bodyFat: row.body_fat_percent == null ? null : Number(row.body_fat_percent),
  }
}

const numOrNull = (v: number | null | undefined) => (v == null || Number.isNaN(Number(v)) ? null : Number(v))

export async function loadProgress(userId: string): Promise<ProgressData> {
  const [checkIns, health] = await Promise.all([
    supabase
      .from('progress_check_ins')
      .select('*')
      .eq('user_id', userId)
      .order('date', { ascending: true }),
    supabase
      .from('user_health_profiles')
      .select('height_inches, weight_lbs, waist_inches, body_fat_percent, baseline_weight_lbs, target_weight_lbs, target_body_fat_percent')
      .eq('user_id', userId)
      .maybeSingle(),
  ])
  if (checkIns.error) throw new Error(checkIns.error.message)
  if (health.error) throw new Error(health.error.message)
  const h = health.data
  const data: ProgressData = {
    logs: (checkIns.data ?? []).map(rowToCheckIn),
    profile: h && {
      heightInches: numOrNull(h.height_inches),
      weight: numOrNull(h.weight_lbs),
      waist: numOrNull(h.waist_inches),
      bodyFat: numOrNull(h.body_fat_percent),
      baselineWeight: numOrNull(h.baseline_weight_lbs),
      targetWeight: numOrNull(h.target_weight_lbs),
      targetBodyFat: numOrNull(h.target_body_fat_percent),
    },
  }
  setCached(userId, PROGRESS_KEY, data)
  return data
}
