import type { User } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'

// Privacy policy consent, recorded on the account as user_metadata
// privacy_accepted_at / privacy_policy_version. Bump the version when the
// policy (src/pages/Privacy.tsx) changes meaningfully.
export const PRIVACY_POLICY_VERSION = '2026-12-06'

// Google sign-in leaves the app, so the moment of agreeing is kept here until
// Google sends the user back to /auth/callback.
export const PRIVACY_CONSENT_KEY = 'privacy-consent-at'

export async function recordPendingPrivacyConsent(user: User): Promise<void> {
  let acceptedAt: string | null = null
  try {
    acceptedAt = sessionStorage.getItem(PRIVACY_CONSENT_KEY)
    sessionStorage.removeItem(PRIVACY_CONSENT_KEY)
  } catch { /* storage unavailable */ }
  if (!acceptedAt || user.user_metadata?.privacy_accepted_at) return
  await supabase.auth.updateUser({
    data: { privacy_accepted_at: acceptedAt, privacy_policy_version: PRIVACY_POLICY_VERSION },
  })
}
