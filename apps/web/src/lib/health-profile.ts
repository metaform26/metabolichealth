import { supabase } from '@/lib/supabase'
import { setCached } from '@/lib/page-cache'
import { ageFromDob } from '@/lib/age'
import { calculatePrescription } from '@/lib/metabolic-engine'
import type { UserProfile, ActivityLevel, GoalType, Symptom, ConditionFocus } from '@/lib/types'

export const HEALTH_PROFILE_KEY = 'health-profile'

/** The user's saved health profile, or null if they haven't saved one yet. */
export async function loadHealthProfile(userId: string): Promise<UserProfile | null> {
  const { data, error } = await supabase
    .from('user_health_profiles')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle()
  if (error) throw new Error(error.message)
  if (!data) return null

  const profile: UserProfile = {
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
  }
  setCached(userId, HEALTH_PROFILE_KEY, profile)
  return profile
}

export interface DailyTargets {
  calories: number
  protein: number
  steps: number
  waterOz: number
}

const ML_PER_OZ = 29.5735

/** The daily targets from the same plan the Goals page shows. */
export function dailyTargets(profile: UserProfile): DailyTargets {
  const rx = calculatePrescription(profile)
  return {
    calories: rx.targetCalories,
    protein: rx.proteinGrams,
    steps: rx.stepGoal,
    waterOz: Math.round(rx.hydrationMl / ML_PER_OZ),
  }
}
