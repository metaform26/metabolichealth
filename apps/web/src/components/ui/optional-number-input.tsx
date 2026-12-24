import { useEffect, useState } from 'react'
import { Input, type InputProps } from './input'

interface OptionalNumberInputProps extends Omit<InputProps, 'value' | 'onChange' | 'onBlur' | 'type'> {
  value: number | null
  onValueChange: (value: number | null) => void
}

// Like NumberInput, but leaving the field empty means "no value" (null), not 0.
export function OptionalNumberInput({ value, onValueChange, ...props }: OptionalNumberInputProps) {
  const text = value == null ? '' : String(value)
  const [raw, setRaw] = useState(text)
  useEffect(() => setRaw(text), [text])

  return (
    <Input
      {...props}
      type="number"
      value={raw}
      onChange={(e) => {
        setRaw(e.target.value)
        const parsed = parseFloat(e.target.value)
        if (parsed > 0) onValueChange(parsed)
      }}
      onBlur={() => {
        if (parseFloat(raw) > 0) return
        setRaw(text)
        onValueChange(null)
      }}
    />
  )
}
