import { useEffect, useState } from 'react'
import { Trash2 } from 'lucide-react'
import { YouTubePlayer } from '@/components/explore/youtube-player'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardEyebrow, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { cn } from '@/lib/utils'
import {
  VIDEO_CATEGORIES, addVideo, deleteVideo, fetchYouTubeTitle, listVideos, parseYouTubeId, suggestCategory,
  type EducationVideo,
} from '@/lib/videos'

const CATEGORY_OPTIONS = [
  { value: '', label: 'Choose a category' },
  ...VIDEO_CATEGORIES.map((c) => ({ value: c, label: c })),
]

const errorText = (err: unknown) => (err instanceof Error ? err.message : String(err))

/** Admin: paste a YouTube link, then describe the video and publish it to Explore. */
export function VideoLibrary() {
  const [videos, setVideos] = useState<EducationVideo[] | null>(null)
  const [link, setLink] = useState('')
  const [checking, setChecking] = useState(false)
  const [youtubeId, setYoutubeId] = useState<string | null>(null) // set once the link has been checked
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState('')
  const [description, setDescription] = useState('')
  const [publishing, setPublishing] = useState(false)
  const [confirmId, setConfirmId] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null)

  useEffect(() => {
    listVideos().then(setVideos, (err) => {
      setMessage({ text: `Couldn't load videos: ${errorText(err)}`, error: true })
    })
  }, [])

  async function checkLink(e: React.FormEvent) {
    e.preventDefault()
    const id = parseYouTubeId(link)
    if (!id) { setMessage({ text: 'Paste a link to a single YouTube video.', error: true }); return }
    if (videos?.some((v) => v.youtube_id === id)) {
      setMessage({ text: 'This video is already in the library.', error: true })
      return
    }
    setChecking(true)
    setMessage(null)
    try {
      const found = (await fetchYouTubeTitle(id)).slice(0, 120)
      setTitle(found)
      setCategory(suggestCategory(found))
      setYoutubeId(id)
    } catch (err) {
      setMessage({ text: errorText(err), error: true })
    } finally {
      setChecking(false)
    }
  }

  function reset() {
    setLink('')
    setYoutubeId(null)
    setTitle('')
    setCategory('')
    setDescription('')
  }

  const ready = title.trim() !== '' && category !== '' && description.trim() !== ''

  async function publish(e: React.FormEvent) {
    e.preventDefault()
    if (!youtubeId || !ready) return
    setPublishing(true)
    setMessage(null)
    try {
      const video = await addVideo({ youtube_id: youtubeId, title: title.trim(), category, description: description.trim() })
      setVideos((prev) => [video, ...(prev ?? [])])
      reset()
      setMessage({ text: `“${video.title}” is now on Explore.`, error: false })
    } catch (err) {
      setMessage({ text: `Couldn't add the video: ${errorText(err)}`, error: true })
    } finally {
      setPublishing(false)
    }
  }

  async function remove(video: EducationVideo) {
    setDeletingId(video.id)
    setMessage(null)
    try {
      await deleteVideo(video.id)
      setVideos((prev) => (prev ?? []).filter((v) => v.id !== video.id))
    } catch (err) {
      setMessage({ text: `Couldn't remove the video: ${errorText(err)}`, error: true })
    } finally {
      setDeletingId(null)
      setConfirmId(null)
    }
  }

  return (
    <Card>
      <CardHeader>
        <div>
          <CardEyebrow>Content library</CardEyebrow>
          <CardTitle>Education Videos</CardTitle>
        </div>
        {videos && <Badge variant="slate">{videos.length} video{videos.length === 1 ? '' : 's'}</Badge>}
      </CardHeader>
      <CardContent className="space-y-4">
        {message && (
          <p
            role="status"
            className={cn(
              'rounded-xl border px-4 py-3 text-sm',
              message.error ? 'border-red-200 bg-red-50 text-red-700' : 'border-teal-100 bg-teal-50 text-teal-700',
            )}
          >
            {message.text}
          </p>
        )}

        {!youtubeId ? (
          <form onSubmit={checkLink} className="flex items-end gap-3">
            <div className="min-w-0 flex-1">
              <Input
                id="video-link"
                label="YouTube link"
                placeholder="https://www.youtube.com/watch?v=…"
                value={link}
                disabled={checking}
                onChange={(e) => setLink(e.target.value)}
              />
            </div>
            <Button type="submit" loading={checking} disabled={!link.trim()}>Next</Button>
          </form>
        ) : (
          <form onSubmit={publish} className="grid gap-5 lg:grid-cols-2">
            <div className="overflow-hidden rounded-xl">
              <YouTubePlayer id={youtubeId} title={title} />
            </div>
            <fieldset disabled={publishing} className="min-w-0 space-y-3">
              <Input id="video-title" label="Title" value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} />
              <Select id="video-category" label="Category" options={CATEGORY_OPTIONS} value={category} onChange={(e) => setCategory(e.target.value)} />
              <div className="grid gap-1.5">
                <label htmlFor="video-description" className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Description
                </label>
                <textarea
                  id="video-description"
                  rows={3}
                  maxLength={1000}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>
              <div className="flex gap-2">
                <Button type="submit" loading={publishing} disabled={!ready}>
                  Publish video
                </Button>
                <Button type="button" variant="secondary" onClick={() => { reset(); setMessage(null) }}>Cancel</Button>
              </div>
            </fieldset>
          </form>
        )}

        {videos && videos.length > 0 && (
          <div className="space-y-2">
            {videos.map((v) => (
              <div key={v.id} className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-slate-900">{v.title}</p>
                  <p className="text-xs text-slate-500">{v.category}</p>
                </div>
                {confirmId === v.id ? (
                  <div className="flex shrink-0 gap-2">
                    <Button size="sm" variant="danger" loading={deletingId === v.id} onClick={() => remove(v)}>Remove</Button>
                    <Button size="sm" variant="secondary" disabled={deletingId === v.id} onClick={() => setConfirmId(null)}>Keep</Button>
                  </div>
                ) : (
                  <button
                    type="button"
                    aria-label={`Remove ${v.title}`}
                    onClick={() => setConfirmId(v.id)}
                    className="shrink-0 rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-500"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
