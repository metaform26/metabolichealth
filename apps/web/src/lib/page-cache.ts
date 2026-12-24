import { supabase } from '@/lib/supabase'

// The last data each page loaded, so it can show straight away while a fresh
// copy loads. Only in memory (gone on reload), and dropped as soon as someone
// signs out or a different account signs in, because it holds health data.

const cache = new Map<string, unknown>()
let owner: string | null = null

supabase.auth.onAuthStateChange((_event, session) => {
  const userId = session?.user.id ?? null
  if (userId !== owner) cache.clear()
  owner = userId
})

export function getCached<T>(key: string): T | undefined {
  return cache.get(key) as T | undefined
}

export function dropCached(...keys: string[]) {
  for (const key of keys) cache.delete(key)
}

/** Ignored if the user has changed since the data was requested. */
export function setCached<T>(userId: string, key: string, value: T) {
  if (userId === owner) cache.set(key, value)
}
