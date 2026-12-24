
import { useState, useEffect, useMemo, useRef, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { Topbar } from '@/components/layout/topbar'
import { Card, CardHeader, CardTitle, CardEyebrow, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Select } from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import { NumberInput } from '@/components/ui/number-input'
import { Modal } from '@/components/ui/modal'
import { GlucoseEntry } from '@/components/tracking/glucose-entry'
import { Camera, Pencil, Trash2, Dumbbell, CheckSquare, History, ChevronLeft, Search, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { supabase } from '@/lib/supabase'
import type { UserProfile } from '@/lib/types'
import { getCached, setCached } from '@/lib/page-cache'
import { LoadingPill } from '@/components/ui/loading-pill'
import { HEALTH_PROFILE_KEY, loadHealthProfile, dailyTargets, type DailyTargets } from '@/lib/health-profile'
import { searchFoods, type FoodResult } from '@/lib/usda'
import { searchOpenFoodFacts } from '@/lib/openfoodfacts'
import { analyzeMealPhoto, type MealAnalysis } from '@/lib/gemini'
import {
  type MealLog, type HistoryEntry, type DailyGlucose, type DailyTotals, type DayData, EMPTY_GLUCOSE, dayKey,
  localDateString, loadDay, loadHistory, saveTotals,
  insertMeal, updateMeal, deleteMeal, importBrowserData,
} from '@/lib/tracking-store'

// ─── Data ─────────────────────────────────────────────────────────────────────


const MEAL_PRESETS: { type: string; meal: string; serving: string; calories: number; protein: number }[] = [
  { type: 'Breakfast', meal: 'Eggs and toast',         serving: '280 g',  calories: 420, protein: 25 },
  { type: 'Breakfast', meal: 'Oatmeal with berries',   serving: '320 g',  calories: 390, protein: 18 },
  { type: 'Breakfast', meal: 'Greek yogurt parfait',   serving: '300 g',  calories: 340, protein: 29 },
  { type: 'Breakfast', meal: 'Breakfast burrito',      serving: '330 g',  calories: 620, protein: 34 },
  { type: 'Lunch',     meal: 'Chicken and rice bowl',  serving: '430 g',  calories: 640, protein: 46 },
  { type: 'Lunch',     meal: 'Turkey wrap',            serving: '360 g',  calories: 520, protein: 39 },
  { type: 'Lunch',     meal: 'Salad with protein',     serving: '410 g',  calories: 430, protein: 34 },
  { type: 'Lunch',     meal: 'Soup and side',          serving: '420 g',  calories: 430, protein: 24 },
  { type: 'Dinner',    meal: 'Salmon vegetables plate',serving: '440 g',  calories: 610, protein: 45 },
  { type: 'Dinner',    meal: 'Pasta or rice meal',     serving: '480 g',  calories: 720, protein: 30 },
  { type: 'Dinner',    meal: 'Stir fry',               serving: '430 g',  calories: 570, protein: 40 },
  { type: 'Dinner',    meal: 'Curry bowl',             serving: '460 g',  calories: 690, protein: 34 },
  { type: 'Snack',     meal: 'Protein shake',          serving: '330 mL', calories: 210, protein: 30 },
  { type: 'Snack',     meal: 'Fruit and protein snack',serving: '240 g',  calories: 280, protein: 22 },
  { type: 'Snack',     meal: 'Cottage cheese snack',   serving: '220 g',  calories: 220, protein: 24 },
  { type: 'Snack',     meal: 'Edamame cup',            serving: '160 g',  calories: 190, protein: 17 },
]

interface DietChartEntry {
  meal: string
  food: string
  qty: string
  cal: number
  protein: number
  carbs: number
  fat: number
  fiber: number
}

const DIET_CHARTS: Record<string, DietChartEntry[]> = {
  highProtein: [
    { meal: 'Breakfast', food: 'Greek yogurt (3/4 cup) + berries (1/2 cup) + chia (1 tbsp)', qty: '280 g', cal: 320, protein: 28, carbs: 32, fat: 8, fiber: 5 },
    { meal: 'Breakfast', food: 'Egg white veggie omelet (4 whites + 1 cup veggies)', qty: '310 g', cal: 330, protein: 35, carbs: 10, fat: 14, fiber: 3 },
    { meal: 'Lunch',     food: 'Chicken breast (5 oz) + quinoa (3/4 cup) + greens', qty: '430 g', cal: 520, protein: 42, carbs: 48, fat: 12, fiber: 6 },
    { meal: 'Lunch',     food: 'Turkey (4 oz) lettuce wraps + hummus (2 tbsp)', qty: '330 g', cal: 390, protein: 34, carbs: 18, fat: 20, fiber: 4 },
    { meal: 'Dinner',    food: 'Lean turkey chili (1.5 cups) + kidney beans', qty: '420 g', cal: 470, protein: 42, carbs: 36, fat: 14, fiber: 10 },
    { meal: 'Dinner',    food: 'Shrimp (6 oz) + mixed vegetables (1.5 cups)', qty: '390 g', cal: 450, protein: 39, carbs: 28, fat: 18, fiber: 6 },
    { meal: 'Snack',     food: 'Cottage cheese (1 cup) + walnuts (1 tbsp)', qty: '220 g', cal: 220, protein: 24, carbs: 8, fat: 10, fiber: 0 },
    { meal: 'Snack',     food: 'Whey protein shake (1 scoop) + berries (1/2 cup)', qty: '360 mL', cal: 260, protein: 32, carbs: 18, fat: 3, fiber: 2 },
  ],
  mediterranean: [
    { meal: 'Breakfast', food: 'Feta (1 oz) + egg white scramble (4 whites) + tomato', qty: '290 g', cal: 340, protein: 30, carbs: 12, fat: 18, fiber: 2 },
    { meal: 'Breakfast', food: 'Greek yogurt (3/4 cup) + honey (1 tsp) + almonds (1 tbsp)', qty: '280 g', cal: 320, protein: 24, carbs: 32, fat: 12, fiber: 2 },
    { meal: 'Lunch',     food: 'Chicken breast (5 oz) Greek salad + olive oil (1 tbsp)', qty: '430 g', cal: 490, protein: 40, carbs: 18, fat: 28, fiber: 4 },
    { meal: 'Lunch',     food: 'Whole wheat wrap + hummus (3 tbsp) + veggies', qty: '360 g', cal: 430, protein: 22, carbs: 48, fat: 16, fiber: 8 },
    { meal: 'Dinner',    food: 'Salmon fillet (6 oz) + roasted vegetables + lemon', qty: '440 g', cal: 580, protein: 44, carbs: 16, fat: 36, fiber: 4 },
    { meal: 'Dinner',    food: 'Grilled chicken (5 oz) + tabbouleh (1 cup)', qty: '420 g', cal: 510, protein: 42, carbs: 38, fat: 18, fiber: 5 },
    { meal: 'Snack',     food: 'Tzatziki (1/4 cup) + cucumber + bell pepper slices', qty: '200 g', cal: 180, protein: 10, carbs: 14, fat: 8, fiber: 3 },
    { meal: 'Snack',     food: 'Feta (1.5 oz) + olives (8) + cherry tomatoes', qty: '100 g', cal: 200, protein: 8, carbs: 6, fat: 16, fiber: 1 },
  ],
  lowerCarb: [
    { meal: 'Breakfast', food: 'Egg bites (3) + spinach (1 cup) + cheese (1 oz)', qty: '260 g', cal: 340, protein: 30, carbs: 6, fat: 22, fiber: 2 },
    { meal: 'Breakfast', food: 'Chia pudding (3 tbsp chia + almond milk) + protein powder', qty: '240 g', cal: 310, protein: 27, carbs: 14, fat: 16, fiber: 10 },
    { meal: 'Lunch',     food: 'Chicken breast (6 oz) + avocado (1/2) + mixed greens', qty: '410 g', cal: 470, protein: 45, carbs: 10, fat: 28, fiber: 8 },
    { meal: 'Lunch',     food: 'Turkey burger patty (5 oz) + lettuce wrap + tomato', qty: '380 g', cal: 520, protein: 44, carbs: 8, fat: 34, fiber: 2 },
    { meal: 'Dinner',    food: 'Salmon fillet (6 oz) + asparagus (1 cup) + butter (1 tsp)', qty: '420 g', cal: 580, protein: 46, carbs: 8, fat: 40, fiber: 4 },
    { meal: 'Dinner',    food: 'Steak (5 oz) + fajita peppers & onions (1.5 cups)', qty: '410 g', cal: 560, protein: 47, carbs: 14, fat: 34, fiber: 4 },
    { meal: 'Snack',     food: 'Tuna (3 oz) + cucumber slices + mustard', qty: '150 g', cal: 170, protein: 22, carbs: 4, fat: 6, fiber: 1 },
    { meal: 'Snack',     food: 'Whey protein shake (1 scoop) + water', qty: '330 mL', cal: 210, protein: 30, carbs: 6, fat: 4, fiber: 0 },
  ],
  vegetarian: [
    { meal: 'Breakfast', food: 'Firm tofu scramble (6 oz) + bell pepper + onion', qty: '340 g', cal: 360, protein: 30, carbs: 16, fat: 20, fiber: 4 },
    { meal: 'Breakfast', food: 'Greek yogurt (1 cup) + granola (1/4 cup) + berries', qty: '300 g', cal: 340, protein: 29, carbs: 36, fat: 8, fiber: 4 },
    { meal: 'Lunch',     food: 'Lentils (1 cup cooked) + quinoa (3/4 cup) + greens', qty: '460 g', cal: 540, protein: 32, carbs: 72, fat: 10, fiber: 16 },
    { meal: 'Lunch',     food: 'Edamame (1 cup) + hummus (3 tbsp) + veggies', qty: '360 g', cal: 410, protein: 26, carbs: 34, fat: 18, fiber: 10 },
    { meal: 'Dinner',    food: 'Tempeh (5 oz) stir fry + broccoli (1 cup) + soy sauce', qty: '420 g', cal: 510, protein: 36, carbs: 32, fat: 26, fiber: 6 },
    { meal: 'Dinner',    food: 'Paneer tikka (4 oz) + mixed salad (2 cups)', qty: '430 g', cal: 560, protein: 38, carbs: 24, fat: 36, fiber: 4 },
    { meal: 'Snack',     food: 'Roasted chickpeas (1/3 cup)', qty: '55 g', cal: 180, protein: 10, carbs: 22, fat: 6, fiber: 6 },
    { meal: 'Snack',     food: 'Chia pudding (2 tbsp chia) + protein powder + almond milk', qty: '240 g', cal: 260, protein: 24, carbs: 16, fat: 12, fiber: 8 },
  ],
  glp1SmallMeals: [
    { meal: 'Breakfast', food: 'Soft-boiled eggs (2 large)', qty: '130 g', cal: 180, protein: 14, carbs: 2, fat: 12, fiber: 0 },
    { meal: 'Breakfast', food: 'Greek yogurt (1/2 cup) plain', qty: '150 g', cal: 170, protein: 17, carbs: 10, fat: 6, fiber: 0 },
    { meal: 'Lunch',     food: 'Chicken broth (1 cup) + shredded chicken (3 oz)', qty: '280 g', cal: 280, protein: 28, carbs: 8, fat: 14, fiber: 1 },
    { meal: 'Lunch',     food: 'Turkey roll-ups (3 oz) + mustard + lettuce', qty: '130 g', cal: 190, protein: 22, carbs: 4, fat: 8, fiber: 1 },
    { meal: 'Dinner',    food: 'Salmon (3 oz) + steamed broccoli (1/2 cup)', qty: '250 g', cal: 320, protein: 30, carbs: 6, fat: 18, fiber: 3 },
    { meal: 'Dinner',    food: 'Egg white scramble (4 whites) + spinach (1 cup)', qty: '220 g', cal: 240, protein: 24, carbs: 4, fat: 12, fiber: 2 },
    { meal: 'Snack',     food: 'Protein shake half scoop + water', qty: '200 mL', cal: 150, protein: 20, carbs: 4, fat: 2, fiber: 0 },
    { meal: 'Snack',     food: 'Cottage cheese (1/2 cup)', qty: '115 g', cal: 110, protein: 14, carbs: 4, fat: 4, fiber: 0 },
  ],
  diabetesFriendly: [
    { meal: 'Breakfast', food: 'Whole eggs (2) + spinach (1 cup) + mushrooms', qty: '280 g', cal: 300, protein: 26, carbs: 8, fat: 18, fiber: 3 },
    { meal: 'Breakfast', food: 'Chia (2 tbsp) + flaxmeal (1 tbsp) + protein powder + almond milk', qty: '260 g', cal: 310, protein: 24, carbs: 14, fat: 18, fiber: 10 },
    { meal: 'Lunch',     food: 'Grilled chicken breast (5 oz) + mixed greens (2 cups) + vinaigrette', qty: '430 g', cal: 460, protein: 42, carbs: 12, fat: 26, fiber: 4 },
    { meal: 'Lunch',     food: 'Turkey (4 oz) + avocado (1/2) + lettuce + tomato', qty: '380 g', cal: 500, protein: 38, carbs: 12, fat: 34, fiber: 8 },
    { meal: 'Dinner',    food: 'Baked cod fillet (6 oz) + broccoli (1.5 cups)', qty: '420 g', cal: 420, protein: 44, carbs: 14, fat: 18, fiber: 6 },
    { meal: 'Dinner',    food: 'Turkey meatballs (5 oz) + zucchini noodles (1.5 cups)', qty: '400 g', cal: 480, protein: 42, carbs: 16, fat: 26, fiber: 4 },
    { meal: 'Snack',     food: 'Celery (3 stalks) + almond butter (1 tbsp)', qty: '130 g', cal: 160, protein: 6, carbs: 8, fat: 12, fiber: 3 },
    { meal: 'Snack',     food: 'String cheese (1) + cucumber slices (1/2 cup)', qty: '100 g', cal: 140, protein: 10, carbs: 4, fat: 8, fiber: 1 },
  ],
}


const WORKOUT_PLANS: Record<string, string[]> = {
  moderateLoss:   ['Full-body lift', 'Zone 2 cardio 30 min', 'Walk after meals', 'Full-body lift', 'Zone 2 cardio 30 min', 'Active recovery'],
  aggressiveLoss: ['Full-body lift', 'Zone 2 cardio 45 min', 'HIIT intervals', 'Full-body lift', 'Zone 2 cardio 45 min', 'Active recovery'],
  recomposition:  ['Full-body lift', 'Zone 2 cardio', 'Full-body lift', 'Intervals', 'Full-body lift', 'Recovery walk'],
  leanGain:       ['Upper strength', 'Lower strength', 'Push volume', 'Pull volume', 'Leg hypertrophy', 'Mobility & core'],
  mildLoss:       ['Full-body lift', 'Zone 2 cardio 30 min', 'Walk 45 min', 'Full-body lift', 'Rest', 'Active recovery'],
  maintenance:    ['Strength training', 'Zone 2 cardio', 'Walk 30 min', 'Strength training', 'Zone 2 cardio', 'Rest'],
}

// Downscales an uploaded photo before storing it, so a handful of meal
// photos don't blow through this browser's ~5MB storage quota.
function resizeImageToDataUrl(file: File, maxDim = 640, quality = 0.75): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(reader.error)
    reader.onload = () => {
      const img = new Image()
      img.onerror = () => reject(new Error('Could not load image'))
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height))
        const canvas = document.createElement('canvas')
        canvas.width = Math.round(img.width * scale)
        canvas.height = Math.round(img.height * scale)
        const ctx = canvas.getContext('2d')
        if (!ctx) { resolve(reader.result as string); return }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
        resolve(canvas.toDataURL('image/jpeg', quality))
      }
      img.src = reader.result as string
    }
    reader.readAsDataURL(file)
  })
}

function formatLogTime(timestamp?: number): string | null {
  if (!timestamp) return null
  return new Date(timestamp).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
}

function formatHistoryDate(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number)
  const label = new Date(y, m - 1, d).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })
  return dateStr === localDateString() ? `Today · ${label}` : label
}

// ─── Adherence Ring ────────────────────────────────────────────────────────────

function AdherenceRing({
  label, value, target, unit, status, color,
}: {
  label: string; value: number; target: number | null; unit: string; status?: string | null; color: string;
}) {
  const pct = target == null ? 0 : Math.min(100, Math.round((value / Math.max(1, target)) * 100))
  const stroke = 2 * Math.PI * 38
  const dash = (pct / 100) * stroke

  return (
    <div className="flex flex-col items-center gap-1.5">
      <div className="relative w-20 h-20">
        <svg className="w-full h-full -rotate-90" viewBox="0 0 88 88">
          <circle cx="44" cy="44" r="38" fill="none" stroke="#f1f5f9" strokeWidth="8" />
          <circle cx="44" cy="44" r="38" fill="none" stroke={color} strokeWidth="8"
            strokeDasharray={`${dash} ${stroke}`} strokeLinecap="round"
            style={{ transition: 'stroke-dasharray 0.5s ease' }} />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-sm font-bold text-slate-800">{target == null ? '—' : `${pct}%`}</span>
        </div>
      </div>
      <p className="text-xs font-semibold text-slate-600">{label}</p>
      <p className="text-[11px] text-slate-400 font-medium">{value} / {target ?? '—'} {unit}</p>
      {status && <p className="text-[10px] font-bold" style={{ color }}>{status}</p>}
    </div>
  )
}

// ─── Meal Log Row ──────────────────────────────────────────────────────────────

function MealLogRow({ log, onEdit, onDelete }: { log: MealLog; onEdit?: () => void; onDelete?: () => void }) {
  return (
    <div className="rounded-xl border border-slate-100 bg-slate-50 px-4 py-3">
      <div className="flex items-start gap-3">
        {log.photo && (
          <img src={log.photo} alt={log.meal} className="w-12 h-12 rounded-lg object-cover shrink-0" />
        )}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[10px] font-bold uppercase tracking-widest text-teal-600">{log.type}</span>
            <span className="font-semibold text-slate-800 text-sm">{log.meal}</span>
            {formatLogTime(log.loggedAt) && (
              <span className="text-[11px] text-slate-400 font-medium">{formatLogTime(log.loggedAt)}</span>
            )}
          </div>
          <div className="flex flex-wrap gap-x-3 gap-y-0.5 mt-1 text-xs text-slate-400 font-medium">
            <span>{log.serving}</span>
            <span>{log.calories} kcal</span>
            <span>{log.protein}g protein</span>
            {log.carbs !== null && <span>{log.carbs}g carbs</span>}
            {log.fat !== null && <span>{log.fat}g fat</span>}
          </div>
        </div>
        {(onEdit || onDelete) && (
          <div className="flex gap-1 shrink-0">
            {onEdit && (
              <button onClick={onEdit}
                className="w-8 h-8 rounded-lg border border-slate-200 bg-white flex items-center justify-center hover:bg-slate-100 transition-colors">
                <Pencil className="w-3.5 h-3.5 text-slate-400" />
              </button>
            )}
            {onDelete && (
              <button onClick={onDelete}
                className="w-8 h-8 rounded-lg border border-slate-200 bg-white flex items-center justify-center hover:bg-red-50 hover:border-red-200 transition-colors">
                <Trash2 className="w-3.5 h-3.5 text-slate-400" />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

// One line for whichever readings were entered.
function glucoseSummary({ fasting, postMeal }: DailyGlucose): { value: string; label: string } | null {
  if (fasting != null && postMeal != null) return { value: `${fasting} / ${postMeal}`, label: 'Fasting / after meal, mg/dL' }
  if (fasting != null) return { value: String(fasting), label: 'Fasting, mg/dL' }
  if (postMeal != null) return { value: String(postMeal), label: 'After meal, mg/dL' }
  return null
}

// ─── Page ──────────────────────────────────────────────────────────────────────

export default function Tracking() {
  // Everything on this page is saved to the user's account (see tracking-store).
  // `today` is fixed when the page opens, so a new day starts fresh on reload.
  const [today] = useState(() => localDateString())
  // Start from the last loaded data, if any, while a fresh copy loads. Editing
  // waits for the fresh copy, so old numbers are never saved over newer ones.
  const [cached] = useState(() => getCached<DayData>(dayKey(today)))
  const [userId, setUserId] = useState<string | null>(null) // set once fresh data is in
  const [loading, setLoading] = useState(true)
  const [dataError, setDataError] = useState('')
  const [importNotice, setImportNotice] = useState('')

  // The user's own daily targets, from the same plan as the Goals page. While
  // they're null no target or status is shown: another person's numbers could be
  // unsafe (kidney disease, for example, needs a much lower protein target).
  const [targets, setTargets] = useState<DailyTargets | null>(() => {
    const profile = getCached<UserProfile>(HEALTH_PROFILE_KEY)
    return profile ? dailyTargets(profile) : null
  })
  const [targetsStatus, setTargetsStatus] = useState<'loading' | 'ready' | 'missing' | 'failed'>('loading')

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!session) return
      const profile = await loadHealthProfile(session.user.id)
      setTargets(profile && dailyTargets(profile))
      setTargetsStatus(profile ? 'ready' : 'missing')
    }).catch((err) => {
      console.error("Couldn't load the daily targets:", err)
      setTargets(null)
      setTargetsStatus('failed')
    })
  }, [])

  // Today's totals
  const [calorieLogged, setCalorieLogged] = useState(cached?.totals.calories ?? 0)
  const [proteinLogged, setProteinLogged] = useState(cached?.totals.protein ?? 0)
  const [stepsLogged, setStepsLogged] = useState(cached?.totals.steps ?? 0)
  const [waterLogged, setWaterLogged] = useState(cached?.totals.water ?? 0)
  const [glucose, setGlucose] = useState<DailyGlucose>(cached?.glucose ?? EMPTY_GLUCOSE)
  const totalsLoaded = useRef(false)
  const savedTotals = useRef<DailyTotals | null>(null)
  const pendingSave = useRef<(() => void) | null>(null)

  // History modal
  const [historyOpen, setHistoryOpen] = useState(false)
  const [selectedHistoryDate, setSelectedHistoryDate] = useState<string | null>(null)
  const [historyEntries, setHistoryEntries] = useState<HistoryEntry[]>([])
  const [historyLoading, setHistoryLoading] = useState(false)
  const selectedHistoryEntry = historyEntries.find((e) => e.date === selectedHistoryDate)

  function closeHistory() {
    setHistoryOpen(false)
    setSelectedHistoryDate(null)
  }

  // Meal log for today
  const [mealLogs, setMealLogs] = useState<MealLog[]>(cached?.meals ?? [])
  const [savingMeal, setSavingMeal] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [mealType, setMealType] = useState('Breakfast')
  const [mealPreset, setMealPreset] = useState('0')
  const [customName, setCustomName] = useState('')
  const [serving, setServing] = useState('')
  const [calories, setCalories] = useState('')
  const [protein, setProtein] = useState('')
  const [carbs, setCarbs] = useState('')
  const [fat, setFat] = useState('')
  const [fiber, setFiber] = useState('')

  // Food search (USDA + Open Food Facts combined)
  const [foodQuery, setFoodQuery] = useState('')
  const [foodResults, setFoodResults] = useState<FoodResult[]>([])
  const [searching, setSearching] = useState(false)
  const [showResults, setShowResults] = useState(false)
  const searchRef = useRef<HTMLDivElement>(null)
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(null)

  const doSearch = useCallback((q: string) => {
    if (debounceRef.current) clearTimeout(debounceRef.current)
    if (!q.trim()) { setFoodResults([]); setSearching(false); return }
    setSearching(true)
    debounceRef.current = setTimeout(async () => {
      try {
        // USDA (generic foods) and Open Food Facts (branded foods) run in
        // parallel; if one fails, the other's results still show.
        const [usdaRes, offRes] = await Promise.allSettled([
          searchFoods(q),
          searchOpenFoodFacts(q),
        ])
        if (usdaRes.status === 'rejected') console.warn('USDA search failed:', usdaRes.reason)
        const usda = usdaRes.status === 'fulfilled' ? usdaRes.value : []
        const off  = offRes.status === 'fulfilled' ? offRes.value : []
        const usdaNames = new Set(usda.map((f) => f.description.toLowerCase()))
        const deduped = off.filter((f) => !usdaNames.has(f.description.toLowerCase()))
        setFoodResults([...usda, ...deduped].slice(0, 16))
      } catch {
        setFoodResults([])
      } finally {
        setSearching(false)
      }
    }, 400)
  }, [])

  function selectFood(food: FoodResult) {
    setCustomName(food.description)
    setServing(food.servingDisplay)
    setCalories(String(food.calories))
    setProtein(String(food.protein))
    setCarbs(String(food.carbs))
    setFat(String(food.fat))
    setFiber(String(food.fiber))
    setMealPreset('custom')
    setFoodQuery('')
    setFoodResults([])
    setShowResults(false)
  }

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setShowResults(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Load today's data. Anything this browser saved before Daily Tracking used
  // the database is imported into the account first (once).
  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        const imported = await importBrowserData().catch((err) => {
          console.warn('Importing browser data failed; will retry next visit:', err)
          return 0
        })
        if (imported > 0 && !cancelled) {
          setImportNotice(`Moved ${imported} day${imported === 1 ? '' : 's'} of tracking saved in this browser into your account.`)
        }
        const { data: { session } } = await supabase.auth.getSession()
        const { totals, glucose, meals } = await loadDay(today)
        if (cancelled) return
        savedTotals.current = totals
        setUserId(session?.user.id ?? null)
        setCalorieLogged(totals.calories)
        setProteinLogged(totals.protein)
        setStepsLogged(totals.steps)
        setWaterLogged(totals.water)
        setGlucose(glucose)
        setMealLogs(meals)
        totalsLoaded.current = true
      } catch (err) {
        if (!cancelled) setDataError(`Couldn't load your tracking: ${err instanceof Error ? err.message : String(err)}`)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => { cancelled = true }
  }, [today])

  // Save today's totals shortly after the sliders/inputs stop changing.
  useEffect(() => {
    if (!totalsLoaded.current) return
    const totals = { calories: calorieLogged, protein: proteinLogged, steps: stepsLogged, water: waterLogged }
    pendingSave.current = null
    if (JSON.stringify(totals) === JSON.stringify(savedTotals.current)) return
    const save = () => {
      pendingSave.current = null
      saveTotals(today, totals)
        .then(() => { savedTotals.current = totals; setDataError('') })
        .catch((err) => setDataError(`Couldn't save today's totals: ${err instanceof Error ? err.message : String(err)}`))
    }
    pendingSave.current = save
    const timer = setTimeout(save, 600)
    return () => clearTimeout(timer)
  }, [today, calorieLogged, proteinLogged, stepsLogged, waterLogged])

  // Leaving the page straight after a change must not lose it.
  useEffect(() => () => pendingSave.current?.(), [])

  // Keep the saved copy in step with changes made here.
  useEffect(() => {
    if (!userId) return
    setCached<DayData>(userId, dayKey(today), {
      totals: { calories: calorieLogged, protein: proteinLogged, steps: stepsLogged, water: waterLogged },
      glucose,
      meals: mealLogs,
    })
  }, [userId, today, calorieLogged, proteinLogged, stepsLogged, waterLogged, glucose, mealLogs])

  // History comes from the account, so it's the same on every device.
  useEffect(() => {
    if (!historyOpen) return
    let cancelled = false
    setHistoryLoading(true)
    loadHistory()
      .then((entries) => { if (!cancelled) setHistoryEntries(entries) })
      .catch((err) => { if (!cancelled) setDataError(`Couldn't load history: ${err instanceof Error ? err.message : String(err)}`) })
      .finally(() => { if (!cancelled) setHistoryLoading(false) })
    return () => { cancelled = true }
  }, [historyOpen])

  // Photo estimate (AI-powered)
  const [photoMeal, setPhotoMeal] = useState('Breakfast')
  const [photoPreview, setPhotoPreview] = useState<string | null>(null)
  const [analyzing, setAnalyzing] = useState(false)
  const [aiResult, setAiResult] = useState<MealAnalysis | null>(null)
  const [aiError, setAiError] = useState<string | null>(null)

  // Diet chart + workout
  const [dietPref, setDietPref] = useState('highProtein')
  const [workoutChecked, setWorkoutChecked] = useState<Record<number, boolean>>({ 0: true, 1: true })
  const [goal] = useState('moderateLoss')

  // Presets filtered by meal type
  const presetsForType = useMemo(
    () => MEAL_PRESETS.filter((p) => p.type === mealType),
    [mealType]
  )

  // Totals from meal log
  const totalCals = mealLogs.reduce((s, l) => s + l.calories, 0)
  const totalProtein = mealLogs.reduce((s, l) => s + l.protein, 0)

  // Sync sliders when meals are logged
  const effectiveCals = mealLogs.length > 0 ? totalCals : calorieLogged
  const effectiveProtein = mealLogs.length > 0 ? totalProtein : proteinLogged

  async function analyzePhoto(dataUrl: string) {
    setAnalyzing(true)
    setAiError(null)
    setAiResult(null)
    try {
      const result = await analyzeMealPhoto(dataUrl)
      setAiResult(result)
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Failed to analyze photo')
    } finally {
      setAnalyzing(false)
    }
  }

  function applyPreset(type: string, idx: string) {
    if (idx === 'custom') { setCustomName(''); setServing(''); setCalories(''); setProtein(''); return }
    const presets = MEAL_PRESETS.filter((p) => p.type === type)
    const p = presets[Number(idx)]
    if (!p) return
    setCustomName('')
    setServing(p.serving)
    setCalories(String(p.calories))
    setProtein(String(p.protein))
    setCarbs('')
    setFat('')
    setFiber('')
  }

  async function saveMeal() {
    if (savingMeal) return
    const existing = editingId ? mealLogs.find((l) => l.id === editingId) : undefined
    const log: MealLog = {
      id: editingId ?? crypto.randomUUID(),
      type: mealType,
      meal: customName.trim() || (() => {
        if (mealPreset === 'custom') return 'Custom meal'
        const p = presetsForType[Number(mealPreset)]
        return p?.meal ?? 'Custom meal'
      })(),
      serving: serving || '1 serving',
      calories: Number(calories) || 0,
      protein: Number(protein) || 0,
      carbs: carbs === '' ? null : Number(carbs),
      fat: fat === '' ? null : Number(fat),
      fiber: fiber === '' ? null : Number(fiber),
      loggedAt: existing?.loggedAt ?? Date.now(),
      ...(existing?.photo ? { photo: existing.photo } : {}),
    }
    setSavingMeal(true)
    try {
      if (editingId) {
        const saved = await updateMeal(log)
        setMealLogs((prev) => prev.map((l) => l.id === editingId ? saved : l))
        setEditingId(null)
      } else {
        const saved = await insertMeal(log)
        setMealLogs((prev) => [...prev, saved])
      }
      setDataError('')
      setCustomName(''); setServing(''); setCalories(''); setProtein(''); setCarbs(''); setFat(''); setFiber('')
      setMealPreset('0')
    } catch (err) {
      setDataError(`Couldn't save the meal: ${err instanceof Error ? err.message : String(err)}`)
    } finally {
      setSavingMeal(false)
    }
  }

  async function removeMeal(log: MealLog) {
    try {
      await deleteMeal(log.id)
      setMealLogs((p) => p.filter((l) => l.id !== log.id))
      if (editingId === log.id) setEditingId(null)
      setDataError('')
    } catch (err) {
      setDataError(`Couldn't delete the meal: ${err instanceof Error ? err.message : String(err)}`)
    }
  }

  function loadForEdit(log: MealLog) {
    setEditingId(log.id)
    setMealType(log.type)
    setMealPreset('custom')
    setCustomName(log.meal)
    setServing(log.serving)
    setCalories(String(log.calories))
    setProtein(String(log.protein))
    setCarbs(log.carbs === null ? '' : String(log.carbs))
    setFat(log.fat === null ? '' : String(log.fat))
    setFiber(log.fiber === null ? '' : String(log.fiber))
  }

  async function logPhotoMeal() {
    if (!aiResult) return
    const log: MealLog = {
      id: crypto.randomUUID(),
      type: photoMeal,
      meal: aiResult.description || aiResult.foods.map((f) => f.name).join(', '),
      serving: aiResult.foods.map((f) => `${f.name} (${f.quantity})`).join(', '),
      calories: aiResult.totalCalories,
      protein: aiResult.totalProtein,
      carbs: aiResult.totalCarbs,
      fat: aiResult.totalFat,
      fiber: aiResult.totalFiber,
      loggedAt: Date.now(),
      ...(photoPreview ? { photo: photoPreview } : {}),
    }
    try {
      const saved = await insertMeal(log, 'photo')
      setMealLogs((prev) => [...prev, saved])
      setPhotoPreview(null)
      setAiResult(null)
      setDataError('')
    } catch (err) {
      setDataError(`Couldn't save the meal: ${err instanceof Error ? err.message : String(err)}`)
    }
  }

  async function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const dataUrl = await resizeImageToDataUrl(file)
      setPhotoPreview(dataUrl)
      analyzePhoto(dataUrl)
    } catch {
      // unreadable file — ignore
    }
  }

  const calRatio = targets && effectiveCals / targets.calories
  const protRatio = targets && effectiveProtein / targets.protein
  const calStatus = !targets || calRatio == null ? null
    : calRatio > 1.1 ? `Over by ${effectiveCals - targets.calories} kcal` : calRatio < 0.8 ? 'Under target' : 'In range'
  const protStatus = protRatio == null ? null
    : protRatio < 0.8 ? 'Low protein' : protRatio > 1.2 ? 'Protein surplus' : 'On target'
  const calColor = calRatio == null ? '#0d9488' : calRatio > 1.1 ? '#e11d48' : calRatio < 0.8 ? '#d97706' : '#0d9488'
  const protColor = protStatus == null || protStatus === 'On target' ? '#0d9488' : '#d97706'

  const workoutItems = WORKOUT_PLANS[goal] ?? WORKOUT_PLANS.moderateLoss
  const todayGlucose = glucoseSummary(glucose)
  const dietRows = DIET_CHARTS[dietPref] ?? DIET_CHARTS.highProtein

  const MEAL_TYPE_OPTIONS = ['Breakfast', 'Lunch', 'Dinner', 'Snack'].map((v) => ({ value: v, label: v }))
  const DIET_OPTIONS = [
    { value: 'highProtein', label: 'High protein balanced' },
    { value: 'mediterranean', label: 'Mediterranean' },
    { value: 'lowerCarb', label: 'Lower-carb metabolic' },
    { value: 'vegetarian', label: 'Vegetarian' },
    { value: 'glp1SmallMeals', label: 'GLP-1 small meals' },
    { value: 'diabetesFriendly', label: 'Diabetes-friendly' },
  ]
  const presetOptions = [
    { value: 'custom', label: 'Custom meal' },
    ...presetsForType.map((p, i) => ({ value: String(i), label: p.meal })),
  ]

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <Topbar eyebrow="Daily Log" title="Daily Tracking" />
      {loading && !cached && <LoadingPill>Loading your tracking…</LoadingPill>}

      <main className="flex-1 overflow-y-auto p-5 lg:p-6 space-y-5">

        {/* ── Import notice / errors ───────────────────────────── */}
        {importNotice && (
          <div className="rounded-xl border border-teal-100 bg-teal-50 px-4 py-3 text-sm text-teal-700">{importNotice}</div>
        )}
        {dataError && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{dataError}</div>
        )}

        {/* ── Synced device metrics ────────────────────────────── */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: 'Steps',       value: stepsLogged.toLocaleString(), sub: 'Wearable import' },
            { label: 'Sleep',       value: '—',   sub: 'Apple Health / Fitbit' },
            { label: 'Heart Rate',  value: '—',   sub: 'Resting estimate' },
            { label: 'Glucose',     value: todayGlucose?.value ?? '—', sub: todayGlucose?.label ?? 'Enter below' },
          ].map(({ label, value, sub }) => (
            <div key={label} className="rounded-2xl border border-slate-100 bg-white p-4 flex flex-col justify-between min-h-[100px] shadow-sm">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{label}</p>
              <div>
                <p className="text-2xl font-bold text-slate-900 mt-1">{value}</p>
                <p className="text-xs text-slate-400 font-medium mt-1">{sub}</p>
              </div>
            </div>
          ))}
        </div>

        {/* ── Sliders + Adherence rings ────────────────────────── */}
        <div className="grid lg:grid-cols-2 gap-5">
          <Card>
            <CardHeader>
              <CardTitle>Today</CardTitle>
              <div className="flex items-center gap-2">
                <Badge variant="slate">{new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}</Badge>
                <Button variant="secondary" size="sm" onClick={() => setHistoryOpen(true)}>
                  <History className="w-3.5 h-3.5" />
                  View history
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {[
                  { label: 'Calories logged', value: calorieLogged, set: setCalorieLogged, max: 3200, unit: 'kcal', target: targets?.calories },
                  { label: 'Protein logged',  value: proteinLogged, set: setProteinLogged, max: 240,  unit: 'g',    target: targets?.protein },
                  { label: 'Steps',           value: stepsLogged,   set: setStepsLogged,   max: 16000,unit: 'steps',target: targets?.steps },
                  { label: 'Water',           value: waterLogged,   set: setWaterLogged,   max: 160,  unit: 'oz',   target: targets?.waterOz },
                ].map(({ target, max: usualMax, ...rest }) => ({
                  // Leave room to log past a high target.
                  ...rest, target, max: Math.max(usualMax, Math.ceil((target ?? 0) * 1.25 / 10) * 10),
                })).map(({ label, value, set, max, unit, target }) => (
                  <div key={label}>
                    <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1.5">
                      <span>{label}</span>
                      <span className="text-slate-700">{value.toLocaleString()} {unit} <span className="text-slate-400 font-normal">/ {target?.toLocaleString() ?? '—'}</span></span>
                    </div>
                    <div className="flex items-center gap-3">
                      <input type="range" min={0} max={max} value={value} disabled={!userId} aria-label={label}
                        onChange={(e) => set(Number(e.target.value))}
                        className="w-full accent-teal-600 h-2 rounded-full" />
                      <NumberInput
                        disabled={!userId}
                        min={0}
                        max={max}
                        value={value}
                        onValueChange={(v) => set(Math.min(max, Math.max(0, v)))}
                        suffix={unit}
                        className="w-28 shrink-0 py-1.5"
                      />
                    </div>
                  </div>
                ))}
                <GlucoseEntry date={today} saved={glucose} disabled={loading} onSaved={setGlucose} />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Adherence</CardTitle>
              {calStatus && (
                <Badge variant={calStatus === 'In range' ? 'green' : 'amber'}>
                  {calStatus === 'In range' ? 'On track' : calStatus}
                </Badge>
              )}
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-4 gap-2">
                <AdherenceRing label="Calories" value={effectiveCals}  target={targets?.calories ?? null} unit="kcal" status={calStatus}  color={calColor} />
                <AdherenceRing label="Protein"  value={effectiveProtein} target={targets?.protein ?? null} unit="g"  status={protStatus} color={protColor} />
                <AdherenceRing label="Steps"    value={stepsLogged}   target={targets?.steps ?? null} unit="steps" color="#7c3aed" />
                <AdherenceRing label="Hydration"value={waterLogged}   target={targets?.waterOz ?? null} unit="oz"    color="#0ea5e9" />
              </div>
              {targetsStatus === 'missing' && (
                <p className="mt-4 text-sm text-slate-500">
                  Add your details on the{' '}
                  <Link to="/profile" className="font-semibold text-teal-700 hover:underline">Profile page</Link>{' '}
                  to see your daily targets.
                </p>
              )}
              {targetsStatus === 'failed' && (
                <p role="alert" className="mt-4 text-sm text-red-700">
                  Your daily targets couldn’t be loaded. You can still log your day. Refresh the page to try again.
                </p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* ── Photo estimate + Meal log ────────────────────────── */}
        <div className="grid lg:grid-cols-2 gap-5">
          {/* Photo estimate — AI powered */}
          <Card>
            <CardHeader>
              <div>
                <CardEyebrow>AI smart log</CardEyebrow>
                <CardTitle>Photo Meal Analysis</CardTitle>
              </div>
              <Badge variant="teal">AI powered</Badge>
            </CardHeader>
            <CardContent>
              {/* Upload box */}
              <label className="flex flex-col items-center justify-center min-h-[110px] rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50 cursor-pointer hover:border-teal-300 hover:bg-teal-50/30 transition-colors mb-4 overflow-hidden relative">
                <input type="file" accept="image/*" className="hidden" onChange={handlePhotoUpload} />
                {photoPreview ? (
                  <img src={photoPreview} alt="Uploaded meal" className="max-h-28 rounded-xl object-contain py-2" />
                ) : (
                  <>
                    <Camera className="w-7 h-7 text-slate-300 mb-2" />
                    <span className="text-sm font-medium text-slate-400">Upload a meal photo to analyze</span>
                  </>
                )}
                {analyzing && (
                  <div className="absolute inset-0 bg-white/80 flex items-center justify-center rounded-2xl">
                    <Loader2 className="w-6 h-6 text-teal-600 animate-spin" />
                    <span className="ml-2 text-sm font-medium text-teal-700">Analyzing...</span>
                  </div>
                )}
              </label>

              {aiError && (
                <div className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-xs text-red-700 mb-3 flex items-center justify-between">
                  <span>{aiError}</span>
                  {photoPreview && (
                    <button
                      onClick={() => analyzePhoto(photoPreview)}
                      className="text-red-700 font-semibold underline ml-2 shrink-0"
                    >
                      Retry
                    </button>
                  )}
                </div>
              )}

              {aiResult && (
                <div className="space-y-3 mb-3">
                  <div className="rounded-xl border border-teal-100 bg-teal-50 px-4 py-3">
                    <p className="text-sm font-semibold text-teal-800 mb-2">{aiResult.description}</p>
                    <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs font-semibold">
                      <span className="text-slate-700">{aiResult.totalCalories} kcal</span>
                      <span className="text-teal-700">{aiResult.totalProtein}g protein</span>
                      <span className="text-amber-600">{aiResult.totalCarbs}g carbs</span>
                      <span className="text-rose-600">{aiResult.totalFat}g fat</span>
                      {aiResult.totalFiber > 0 && <span className="text-violet-600">{aiResult.totalFiber}g fiber</span>}
                    </div>
                  </div>
                  {aiResult.foods.length > 1 && (
                    <div className="space-y-1.5">
                      {aiResult.foods.map((food, i) => (
                        <div key={i} className="flex items-center justify-between px-3 py-2 rounded-lg bg-slate-50 border border-slate-100 text-xs">
                          <span className="font-medium text-slate-700">{food.name} <span className="text-slate-400">({food.quantity})</span></span>
                          <span className="text-slate-500">{food.calories} kcal · {food.protein}g P</span>
                        </div>
                      ))}
                    </div>
                  )}
                  <Select label="Log as" value={photoMeal}
                    onChange={(e) => setPhotoMeal(e.target.value)} options={MEAL_TYPE_OPTIONS} />
                </div>
              )}

              <div className="flex gap-2">
                <Button onClick={logPhotoMeal} size="sm" disabled={!aiResult}>
                  {analyzing ? 'Analyzing...' : aiResult ? 'Log meal' : 'Upload a photo to analyze'}
                </Button>
                {(aiResult || aiError) && (
                  <Button variant="secondary" size="sm" onClick={() => { setPhotoPreview(null); setAiResult(null); setAiError(null) }}>
                    Clear
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Manual meal log */}
          <Card>
            <CardHeader>
              <div>
                <CardEyebrow>Meal log</CardEyebrow>
                <CardTitle>Manual Meal Log</CardTitle>
              </div>
              <Badge variant="slate">
                {mealLogs.length} meal{mealLogs.length !== 1 ? 's' : ''}{mealLogs.length > 0 ? ` · ${totalCals} kcal` : ''}
              </Badge>
            </CardHeader>
            <CardContent>
              {/* Food search (USDA + Open Food Facts) */}
              <div ref={searchRef} className="relative mb-3">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                  <input
                    type="text"
                    placeholder="Search foods (e.g. greek yogurt, chicken breast)…"
                    value={foodQuery}
                    onChange={(e) => { setFoodQuery(e.target.value); setShowResults(true); doSearch(e.target.value) }}
                    onFocus={() => { if (foodResults.length > 0) setShowResults(true) }}
                    className="w-full border border-slate-200 rounded-xl pl-9 pr-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent transition-all bg-white"
                  />
                  {searching && (
                    <div className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 border-2 border-teal-600 border-t-transparent rounded-full animate-spin" />
                  )}
                </div>
                {showResults && foodResults.length > 0 && (
                  <div className="absolute z-30 left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-xl shadow-lg max-h-60 overflow-y-auto">
                    {foodResults.map((food) => (
                      <button
                        key={food.id}
                        onClick={() => selectFood(food)}
                        className="w-full text-left px-4 py-2.5 hover:bg-slate-50 transition-colors border-b border-slate-50 last:border-0"
                      >
                        <div className="flex items-center gap-1.5">
                          <p className="text-sm font-semibold text-slate-800 leading-tight">{food.description}</p>
                          <span className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded shrink-0 ${food.source === 'openfoodfacts' ? 'bg-orange-50 text-orange-600' : 'bg-blue-50 text-blue-600'}`}>
                            {food.source === 'openfoodfacts' ? 'Open Food Facts' : 'USDA'}
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 mt-0.5">
                          {food.brandName && `${food.brandName} · `}
                          {food.servingDisplay}
                          {' · '}{food.calories} kcal · {food.protein}g protein · {food.carbs}g carbs · {food.fat}g fat
                        </p>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3 mb-3">
                <Select label="Type" value={mealType} options={MEAL_TYPE_OPTIONS}
                  onChange={(e) => { setMealType(e.target.value); setMealPreset('0'); applyPreset(e.target.value, '0') }} />
                <Select label="Preset" value={mealPreset} options={presetOptions}
                  onChange={(e) => { setMealPreset(e.target.value); applyPreset(mealType, e.target.value) }} />
                <Input label="Food name" placeholder="Name or select from search above" value={customName}
                  onChange={(e) => setCustomName(e.target.value)} />
                <Input label="Serving" placeholder="e.g. 1 cup, 100 g" value={serving}
                  onChange={(e) => setServing(e.target.value)} />
                <Input label="Calories" type="number" min={0} suffix="kcal" value={calories}
                  onChange={(e) => setCalories(e.target.value)} />
                <Input label="Protein" type="number" min={0} suffix="g" value={protein}
                  onChange={(e) => setProtein(e.target.value)} />
                <Input label="Carbs" type="number" min={0} suffix="g" value={carbs}
                  onChange={(e) => setCarbs(e.target.value)} />
                <Input label="Fat" type="number" min={0} suffix="g" value={fat}
                  onChange={(e) => setFat(e.target.value)} />
                <Input label="Fiber" type="number" min={0} suffix="g" value={fiber}
                  onChange={(e) => setFiber(e.target.value)} />
              </div>
              <Button onClick={saveMeal} size="sm" disabled={savingMeal || loading}>
                {savingMeal ? 'Saving…' : editingId ? 'Save changes' : 'Add meal'}
              </Button>

              {/* Meal rows */}
              {mealLogs.length > 0 && (
                <div className="mt-4 space-y-2">
                  {mealLogs.map((log) => (
                    <MealLogRow
                      key={log.id}
                      log={log}
                      onEdit={() => loadForEdit(log)}
                      onDelete={() => removeMeal(log)}
                    />
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* ── Diet chart ───────────────────────────────────────── */}
        <Card>
          <CardHeader>
            <div>
              <CardEyebrow>Meal plan</CardEyebrow>
              <CardTitle>Diet Chart</CardTitle>
            </div>
            <div className="flex items-center gap-3">
              <Select
                value={dietPref}
                onChange={(e) => setDietPref(e.target.value)}
                options={DIET_OPTIONS}
              />
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {dietRows.map((entry, i) => (
                <div key={i} className="border border-slate-100 rounded-xl px-4 py-3 bg-slate-50 text-sm">
                  <div className="flex items-start gap-2 mb-1">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-teal-600 shrink-0 mt-0.5">{entry.meal}</span>
                    <span className="font-semibold text-slate-800">{entry.food}</span>
                  </div>
                  <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs">
                    <span className="text-slate-400 font-medium">{entry.qty}</span>
                    <span className="text-slate-600 font-semibold">{entry.cal} kcal</span>
                    <span className="text-teal-700 font-semibold">{entry.protein}g protein</span>
                    <span className="text-amber-600 font-semibold">{entry.carbs}g carbs</span>
                    <span className="text-rose-600 font-semibold">{entry.fat}g fat</span>
                    {entry.fiber > 0 && <span className="text-violet-600 font-semibold">{entry.fiber}g fiber</span>}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* ── Workout checklist ────────────────────────────────── */}
        <Card>
          <CardHeader>
            <div>
              <CardEyebrow>Exercise</CardEyebrow>
              <CardTitle>Workout Checklist</CardTitle>
            </div>
            <Badge variant="teal">Progressive overload</Badge>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {workoutItems.map((item, i) => (
                <label key={i}
                  className={cn(
                    'flex items-center gap-3 px-4 py-3 rounded-xl border cursor-pointer transition-all select-none',
                    workoutChecked[i]
                      ? 'bg-teal-50 border-teal-200 text-teal-700'
                      : 'bg-slate-50 border-slate-100 text-slate-600 hover:bg-slate-100'
                  )}>
                  <input type="checkbox" className="w-4 h-4 accent-teal-600"
                    checked={!!workoutChecked[i]}
                    onChange={(e) => setWorkoutChecked((p) => ({ ...p, [i]: e.target.checked }))} />
                  <span className="text-sm font-medium">{item}</span>
                </label>
              ))}
            </div>
            <div className="mt-3 text-xs text-slate-400 font-medium">
              {Object.values(workoutChecked).filter(Boolean).length} of {workoutItems.length} sessions completed this week
            </div>
          </CardContent>
        </Card>

      </main>

      <Modal open={historyOpen} onClose={closeHistory} title="Tracking History">
        {selectedHistoryEntry ? (
          <div>
            <button
              onClick={() => setSelectedHistoryDate(null)}
              className="flex items-center gap-1 text-sm font-semibold text-teal-700 hover:text-teal-900 mb-4"
            >
              <ChevronLeft className="w-4 h-4" />
              All days
            </button>
            <p className="text-sm font-bold text-slate-800 mb-3">{formatHistoryDate(selectedHistoryEntry.date)}</p>
            <div className="space-y-2">
              {[
                { label: 'Calories logged', value: selectedHistoryEntry.totals.calories, unit: 'kcal', target: targets?.calories },
                { label: 'Protein logged',  value: selectedHistoryEntry.totals.protein,  unit: 'g',    target: targets?.protein },
                { label: 'Steps',           value: selectedHistoryEntry.totals.steps,    unit: 'steps', target: targets?.steps },
                { label: 'Water',           value: selectedHistoryEntry.totals.water,    unit: 'oz',    target: targets?.waterOz },
              ].map(({ label, value, unit, target }) => (
                <div key={label} className="flex items-center justify-between px-4 py-3 rounded-xl bg-slate-50 border border-slate-100">
                  <span className="text-sm font-semibold text-slate-600">{label}</span>
                  <span className="text-sm font-bold text-slate-800">
                    {value.toLocaleString()} {unit} <span className="text-slate-400 font-normal text-xs">/ {target?.toLocaleString() ?? '—'}</span>
                  </span>
                </div>
              ))}
              {[
                { label: 'Fasting glucose',    value: selectedHistoryEntry.glucose.fasting },
                { label: 'After-meal glucose', value: selectedHistoryEntry.glucose.postMeal },
              ].filter(({ value }) => value != null).map(({ label, value }) => (
                <div key={label} className="flex items-center justify-between px-4 py-3 rounded-xl bg-slate-50 border border-slate-100">
                  <span className="text-sm font-semibold text-slate-600">{label}</span>
                  <span className="text-sm font-bold text-slate-800">{value} mg/dL</span>
                </div>
              ))}
            </div>

            {targets && <p className="mt-2 text-xs text-slate-500">Compared with your current targets.</p>}

            <p className="text-xs font-bold uppercase tracking-widest text-slate-400 mt-5 mb-2">Meals logged</p>
            {selectedHistoryEntry.meals.length === 0 ? (
              <p className="text-sm text-slate-400 text-center py-4">No meals logged</p>
            ) : (
              <div className="space-y-2">
                {selectedHistoryEntry.meals.map((log) => (
                  <MealLogRow key={log.id} log={log} />
                ))}
              </div>
            )}
          </div>
        ) : historyLoading ? (
          <p className="text-sm text-slate-400 text-center py-8">Loading history…</p>
        ) : historyEntries.length === 0 ? (
          <p className="text-sm text-slate-400 text-center py-8">No history</p>
        ) : (
          <div className="space-y-2">
            {historyEntries.map((entry) => (
              <button
                key={entry.date}
                onClick={() => setSelectedHistoryDate(entry.date)}
                className="w-full flex items-center justify-between px-4 py-3 rounded-xl border border-slate-100 bg-slate-50 hover:bg-slate-100 transition-colors text-left"
              >
                <span className="text-sm font-semibold text-slate-700">{formatHistoryDate(entry.date)}</span>
                <span className="text-xs text-slate-400 font-medium">
                  {entry.meals.length > 0 && `${entry.meals.length} meal${entry.meals.length === 1 ? '' : 's'} · `}
                  {entry.totals.calories.toLocaleString()} kcal · {entry.totals.protein}g · {entry.totals.steps.toLocaleString()} steps · {entry.totals.water}oz
                </span>
              </button>
            ))}
          </div>
        )}
      </Modal>
    </div>
  )
}
