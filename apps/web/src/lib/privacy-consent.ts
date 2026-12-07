import { supabase } from '@/lib/supabase'

// Privacy policy agreement (table: privacy_consents).
//
// New accounts see the /consent screen after signing up (email or Google) and
// before Onboarding. "Agree" adds a row; "Decline" deletes the account. An
// account that never answers is deleted by a daily job after 7 days. Accounts
// that existed before this was added have an 'existing_user' row and are
// never asked.

// Bump when the policy (src/pages/Privacy.tsx) changes meaningfully.
export const PRIVACY_POLICY_VERSION = '2026-12-06'

export async function hasPrivacyConsent(userId: string): Promise<boolean> {
  const { data, error } = await supabase
    .from('privacy_consents')
    .select('user_id')
    .eq('user_id', userId)
    .maybeSingle()
  if (error) throw new Error(error.message)
  return !!data
}

export async function acceptPrivacyPolicy(userId: string): Promise<void> {
  const { error } = await supabase
    .from('privacy_consents')
    .insert({ user_id: userId, policy_version: PRIVACY_POLICY_VERSION, source: 'accepted' })
  // 23505 = already recorded (e.g. agreed in another tab): that's fine.
  if (error && error.code !== '23505') throw new Error(error.message)
}

// Deletes the signed-in account (only allowed before agreeing and before
// onboarding), then clears the session from this browser.
export async function declineAndDeleteAccount(): Promise<void> {
  const { error } = await supabase.rpc('decline_privacy_and_delete_account')
  if (error) throw new Error(error.message)
  await supabase.auth.signOut({ scope: 'local' })
}
