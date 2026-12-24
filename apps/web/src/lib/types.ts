export type Sex = 'male' | 'female'

export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'heavy' | 'athlete'

export type GoalType =
  | 'mildLoss'
  | 'moderateLoss'
  | 'aggressiveLoss'
  | 'recomposition'
  | 'leanGain'
  | 'maintenance'

export type Symptom =
  | 'nausea'
  | 'constipation'
  | 'reflux'
  | 'fatigue'
  | 'poorIntake'
  | 'hypoglycemia'

export type DietPattern =
  | 'highProtein'
  | 'mediterranean'
  | 'lowerCarb'
  | 'vegetarian'
  | 'vegan'
  | 'glp1SmallMeals'
  | 'diabetesFriendly'

export type ConditionFocus =
  | 'weightLoss'
  | 'diabetes'
  | 'heartFailure'
  | 'heartRhythm'
  | 'ckd'

export interface UserGoals {
  targetWeightLbs: number | null
  targetBodyFatPercent: number | null
  targetDays: number | null
}

export interface BaselineData {
  weightLbs: number
  bodyFatPercent: number
  waistInches: number
  leanMassLbs: number
  bmi: number
  date: string
}

export interface UserProfile {
  // Kept in step with dateOfBirth (see lib/age.ts); older accounts may have
  // only an age until they add their date of birth on the Profile page.
  age: number
  dateOfBirth: string | null // 'YYYY-MM-DD'
  sex: Sex
  heightInches: number
  weightLbs: number
  bodyFatPercent: number | null // null = not known (N/A)
  waistInches: number
  activityLevel: ActivityLevel
  goal: GoalType
  userGoals: UserGoals
  conditionFocus: ConditionFocus[]
  onGlp1: boolean
  symptoms: Symptom[]
  conditions: string[]
}

export interface MetabolicPrescription {
  bmr: number
  tdee: number
  targetCalories: number
  proteinGrams: number
  carbGrams: number
  fatGrams: number
  proteinPerKg: number
  leanMassLbs: number | null // null when body fat isn't known
  leanMassKg: number | null
  weightKg: number
  adjustedBodyWeightKg: number | null
  bmi: number
  bmiClass: string
  bodyFatClass: string | null
  obesityClass: string
  dietPattern: DietPattern
  stepGoal: number
  sleepHours: { min: number; max: number }
  hydrationMl: number
  exerciseMinPerWeek: number
  resistanceDaysPerWeek: number
  alerts: Alert[]
}

export interface Alert {
  level: 'high' | 'medium' | 'info'
  message: string
}

export interface MacroDistribution {
  proteinPercent: number
  carbPercent: number
  fatPercent: number
}
