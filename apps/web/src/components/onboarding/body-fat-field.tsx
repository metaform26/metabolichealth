import { useId, useState } from 'react'
import { OptionalNumberInput } from '@/components/ui/optional-number-input'

// Body fat %, or N/A (null) for someone who doesn't know theirs.
export function BodyFatField({ value, onChange, label = 'Body Fat', suffix, className,
  labelClassName = 'text-xs font-semibold text-slate-500 uppercase tracking-wide' }: {
  value: number | null
  onChange: (value: number | null) => void
  label?: string
  suffix?: string
  className?: string
  labelClassName?: string
}) {
  const id = useId()
  const [na, setNa] = useState(value == null)
  const [lastKnown, setLastKnown] = useState(value) // put back if N/A is unticked

  return (
    <div className="grid gap-1.5">
      <div className="flex items-center justify-between">
        <label htmlFor={id} className={labelClassName}>{label}</label>
        <label className="flex items-center gap-1 text-xs font-semibold text-slate-500 cursor-pointer select-none">
          <input
            type="checkbox"
            aria-label="Body fat not known (N/A)"
            className="w-3.5 h-3.5 accent-teal-600"
            checked={na}
            onChange={(e) => {
              setNa(e.target.checked)
              onChange(e.target.checked ? null : lastKnown)
            }}
          />
          N/A
        </label>
      </div>
      <OptionalNumberInput
        id={id}
        min={5}
        max={70}
        step="0.1"
        className={className}
        suffix={na ? undefined : suffix}
        disabled={na}
        placeholder={na ? 'Not known' : undefined}
        value={na ? null : value}
        onValueChange={(v) => {
          if (v == null) setNa(true) // left empty
          else setLastKnown(v)
          onChange(v)
        }}
      />
    </div>
  )
}
