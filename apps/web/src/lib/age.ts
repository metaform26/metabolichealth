// Date of birth helpers. Dates are 'YYYY-MM-DD' strings (what <input type="date">
// uses and what Postgres `date` columns return), read as local calendar dates.

export const MIN_AGE = 18
export const MAX_AGE = 100

function localIsoDate(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

// Whole years old today.
export function ageFromDob(dob: string, today = new Date()): number {
  const [y, m, d] = dob.split('-').map(Number)
  let age = today.getFullYear() - y
  const hadBirthday = today.getMonth() + 1 > m || (today.getMonth() + 1 === m && today.getDate() >= d)
  if (!hadBirthday) age -= 1
  return age
}

// Latest allowed birth date (turned MIN_AGE today) and earliest (MAX_AGE).
export function latestDob(today = new Date()): string {
  return localIsoDate(new Date(today.getFullYear() - MIN_AGE, today.getMonth(), today.getDate()))
}
export function earliestDob(today = new Date()): string {
  return localIsoDate(new Date(today.getFullYear() - MAX_AGE - 1, today.getMonth(), today.getDate() + 1))
}

// null when fine, otherwise a short message for the user.
export function dobError(dob: string | null): string | null {
  if (!dob) return 'Enter your date of birth.'
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dob)) return 'Enter a valid date.'
  const age = ageFromDob(dob)
  if (age < MIN_AGE) return `You must be at least ${MIN_AGE} to use the app.`
  if (age > MAX_AGE) return 'Please check the year.'
  return null
}

// "March 4, 1990"
export function formatDob(dob: string): string {
  const [y, m, d] = dob.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })
}
