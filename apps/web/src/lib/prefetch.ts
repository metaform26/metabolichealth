import { getCached } from '@/lib/page-cache'
import { loadHealthProfile } from '@/lib/health-profile'
import { PROGRESS_KEY, loadProgress } from '@/lib/progress-store'
import { dayKey, loadDay, localDateString } from '@/lib/tracking-store'

/** Loads Daily Tracking and Progress ahead of time, so their first visit is instant. */
export function prefetchPages(userId: string) {
  const today = localDateString()
  // A failure here doesn't matter: the page loads its own data and reports errors.
  if (!getCached(dayKey(today))) {
    loadDay(today).catch(() => {})
    loadHealthProfile(userId).catch(() => {})
  }
  if (!getCached(PROGRESS_KEY)) loadProgress(userId).catch(() => {})
}
