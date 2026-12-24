import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { saveGlucose, type DailyGlucose } from '@/lib/tracking-store'

// Widest range home meters report; anything outside is almost surely a typo
// (or mmol/L).
const MIN = 20
const MAX = 600

const toText = (v: number | null) => (v == null ? '' : String(v))

// null = left empty, undefined = not a usable reading
function parse(text: string): number | null | undefined {
  if (text.trim() === '') return null
  const n = Number(text)
  return Number.isInteger(n) && n >= MIN && n <= MAX ? n : undefined
}

interface GlucoseEntryProps {
  date: string
  saved: DailyGlucose
  disabled: boolean
  onSaved: (glucose: DailyGlucose) => void
}

/**
 * Manual glucose readings for a day. Saved with a button rather than as you
 * type, so a half-typed number is never stored as a reading.
 */
export function GlucoseEntry({ date, saved, disabled, onSaved }: GlucoseEntryProps) {
  const [fastingText, setFastingText] = useState('')
  const [postMealText, setPostMealText] = useState('')
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null)

  useEffect(() => {
    setFastingText(toText(saved.fasting))
    setPostMealText(toText(saved.postMeal))
  }, [saved])

  const fasting = parse(fastingText)
  const postMeal = parse(postMealText)
  const invalid = fasting === undefined || postMeal === undefined
  const changed = fasting !== saved.fasting || postMeal !== saved.postMeal

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (fasting === undefined || postMeal === undefined) {
      setMessage({ text: `Enter whole numbers from ${MIN} to ${MAX} mg/dL.`, error: true })
      return
    }
    setSaving(true)
    setMessage(null)
    try {
      await saveGlucose(date, {
        ...(fasting !== saved.fasting && { fasting }),
        ...(postMeal !== saved.postMeal && { postMeal }),
      })
      onSaved({ fasting, postMeal })
      setMessage({ text: 'Saved', error: false })
    } catch (err) {
      setMessage({ text: `Couldn't save glucose: ${err instanceof Error ? err.message : String(err)}`, error: true })
    } finally {
      setSaving(false)
    }
  }

  const field = (label: string, value: string, set: (v: string) => void, bad: boolean) => (
    <Input
      label={label}
      // Not type="number": that reports a mistyped value as empty, which would
      // clear the saved reading.
      type="text"
      inputMode="numeric"
      autoComplete="off"
      placeholder="—"
      suffix="mg/dL"
      className="pr-16"
      value={value}
      disabled={disabled || saving}
      aria-invalid={bad}
      onChange={(e) => { set(e.target.value); setMessage(null) }}
    />
  )

  return (
    <form onSubmit={handleSubmit} noValidate className="border-t border-slate-100 pt-4">
      <div className="grid grid-cols-2 gap-3">
        {field('Fasting glucose', fastingText, setFastingText, fasting === undefined)}
        {field('After-meal glucose', postMealText, setPostMealText, postMeal === undefined)}
      </div>
      <div className="mt-3 flex items-center justify-between gap-3">
        <p role="status" className={`text-xs ${message?.error ? 'text-red-600' : message ? 'text-teal-700' : 'text-slate-400'}`}>
          {message?.text ?? 'From a glucose meter or CGM. Leave blank if not measured.'}
        </p>
        <Button type="submit" size="sm" className="shrink-0" loading={saving} disabled={disabled || (!changed && !invalid)}>
          Save glucose
        </Button>
      </div>
    </form>
  )
}
