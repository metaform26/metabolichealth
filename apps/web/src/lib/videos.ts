import { supabase } from '@/lib/supabase'
import type { Database } from '@/lib/database.types'

// Education videos: YouTube links in the education_videos table. Admins add and
// delete them; signed-in users watch them on Explore.

export type EducationVideo = Database['public']['Tables']['education_videos']['Row']
export type NewVideo = Database['public']['Tables']['education_videos']['Insert']

export const VIDEO_CATEGORIES = [
  'Diabetes education', 'Prediabetes', 'PCOS', 'Thyroid', 'Fatty liver',
  'GLP-1 support', 'Weight loss', 'Diet guidance', 'Exercise',
]

// Checked in order, so narrower topics come first.
const CATEGORY_HINTS: [RegExp, string][] = [
  [/pre-?diabet/i, 'Prediabetes'],
  [/glp-?1|semaglutide|tirzepatide|ozempic|wegovy|mounjaro|zepbound/i, 'GLP-1 support'],
  [/pcos|polycystic/i, 'PCOS'],
  [/thyroid|levothyroxine/i, 'Thyroid'],
  [/fatty liver|masld|nafld/i, 'Fatty liver'],
  [/diabet|insulin|glucose|blood sugar|cgm|a1c/i, 'Diabetes education'],
  [/exercise|workout|training|strength|cardio|hiit|walking/i, 'Exercise'],
  [/weight|obesity/i, 'Weight loss'],
  [/diet|meal|nutrition|protein|food|recipe|eating/i, 'Diet guidance'],
]

/** A starting guess from the title; '' if nothing fits. */
export function suggestCategory(title: string): string {
  return CATEGORY_HINTS.find(([pattern]) => pattern.test(title))?.[1] ?? ''
}

/** The video's ID from any usual form of YouTube link, or null. */
export function parseYouTubeId(link: string): string | null {
  let url: URL
  try {
    const text = link.trim()
    url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`)
  } catch {
    return null
  }
  const host = url.hostname.toLowerCase().replace(/^(www|m|music)\./, '')
  const [first, second] = url.pathname.split('/').filter(Boolean)
  let id: string | null | undefined
  if (host === 'youtu.be') id = first
  else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    id = first === 'watch' ? url.searchParams.get('v') : ['shorts', 'embed', 'live'].includes(first) ? second : null
  }
  return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null
}

/** Asks YouTube for the title, which also shows the video exists and can be embedded. */
export async function fetchYouTubeTitle(id: string): Promise<string> {
  const query = new URLSearchParams({ url: `https://www.youtube.com/watch?v=${id}`, format: 'json' })
  const res = await fetch(`https://www.youtube.com/oembed?${query}`)
  if (res.status === 401 || res.status === 403) {
    throw new Error('This video is private or can’t be shown on other sites. Set it to Public or Unlisted and allow embedding.')
  }
  if (res.status === 400 || res.status === 404) throw new Error('YouTube couldn’t find this video. Check the link.')
  if (!res.ok) throw new Error('YouTube didn’t respond. Please try again.')
  return ((await res.json()) as { title?: string }).title ?? ''
}

// Comes from our server (api/video-thumbnail.js), not directly from YouTube.
export const videoThumbnailUrl = (id: string) => `/api/video-thumbnail?id=${id}`

// The no-cookie player; only loaded once someone presses play.
export const youTubeEmbedUrl = (id: string, autoplay = false) =>
  `https://www.youtube-nocookie.com/embed/${id}?rel=0${autoplay ? '&autoplay=1' : ''}`

export async function listVideos(): Promise<EducationVideo[]> {
  const { data, error } = await supabase
    .from('education_videos')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) throw new Error(error.message)
  return data ?? []
}

export async function addVideo(video: NewVideo): Promise<EducationVideo> {
  const { data, error } = await supabase.from('education_videos').insert(video).select().single()
  if (error?.code === '23505') throw new Error('this video is already in the library')
  if (error) throw new Error(error.message)
  return data
}

export async function deleteVideo(id: string): Promise<void> {
  // Ask for the row back: a delete blocked by RLS reports no error.
  const { data, error } = await supabase.from('education_videos').delete().eq('id', id).select('id')
  if (error) throw new Error(error.message)
  if (!data?.length) throw new Error('the database did not allow removing this video')
}
