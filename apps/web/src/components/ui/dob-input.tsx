import { cn } from '@/lib/utils'
import { ageFromDob, dobError, earliestDob, latestDob } from '@/lib/age'

interface DobInputProps {
  value: string | null
  // Called with the new date (or null when cleared) and the age it gives.
  onChange: (dob: string | null, age: number | null) => void
  className?: string
  id?: string
  autoFocus?: boolean
  // Shown under an empty field (e.g. an older account that only has an age).
  emptyHint?: string
}

// Date of birth: type it, or pick it from the calendar button in the field. Shows the age it gives,
// or why it isn't accepted (under 18, typo in the year).
export function DobInput({ value, onChange, className, id, autoFocus, emptyHint }: DobInputProps) {
  const error = value ? dobError(value) : null
  return (
    <div className="grid gap-1.5">
      <input
          id={id}
          type="date"
          autoFocus={autoFocus}
          value={value ?? ''}
          min={earliestDob()}
          max={latestDob()}
          onChange={(e) => {
            const v = e.target.value || null
            onChange(v, v && !dobError(v) ? ageFromDob(v) : null)
          }}
          className={cn(
            'w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900',
            'focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent transition-all',
            '[&::-webkit-calendar-picker-indicator]:cursor-pointer',
            error && 'border-red-300 focus:ring-red-400',
            className,
          )}
        />
      {error ? (
        <p className="text-xs text-red-500">{error}</p>
      ) : value ? (
        <p className="text-xs text-slate-400">Age {ageFromDob(value)}</p>
      ) : emptyHint ? (
        <p className="text-xs text-slate-400">{emptyHint}</p>
      ) : null}
    </div>
  )
}
