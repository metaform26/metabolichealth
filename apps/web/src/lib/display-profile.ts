import type { User } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'

// The name and photo the app shows for a user.
//
// The user's own choices are kept in the `profiles` table (Profile page saves
// them there). The account's user_metadata isn't reliable for this: every
// Google sign-in overwrites its full_name and avatar_url with the Google
// account's. So prefer `profiles`, and fall back to user_metadata (e.g. the
// Google name and picture for someone who hasn't set their own).

export interface DisplayProfile {
  name: string
  avatarUrl: string | null
}

// Old profile pictures were stored as data: URLs, which bloat the login token;
// those are never shown or written back.
export const isEmbeddedImage = (url: string | null | undefined): boolean => !!url && url.startsWith('data:')

const usable = (url: string | null | undefined) => (url && !isEmbeddedImage(url) ? url : null)

export async function loadDisplayProfile(user: User): Promise<DisplayProfile> {
  const meta = user.user_metadata ?? {}
  const metaName = (meta.full_name as string | undefined) ?? (meta.name as string | undefined) ?? ''
  const metaAvatar = (meta.avatar_url as string | undefined) ?? (meta.picture as string | undefined) ?? null

  const { data } = await supabase
    .from('profiles')
    .select('full_name, avatar_url')
    .eq('user_id', user.id)
    .maybeSingle()

  // New accounts get the email as a placeholder full_name; treat that as unset.
  const profileName = data?.full_name && data.full_name !== user.email ? data.full_name : null
  return {
    name: profileName ?? metaName ?? '',
    avatarUrl: usable(data?.avatar_url) ?? usable(metaAvatar),
  }
}
