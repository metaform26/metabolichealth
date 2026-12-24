import { youTubeEmbedUrl } from '@/lib/videos'

export function YouTubePlayer({ id, title, autoplay }: { id: string; title: string; autoplay?: boolean }) {
  return (
    <iframe
      src={youTubeEmbedUrl(id, autoplay)}
      title={title}
      allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
      allowFullScreen
      referrerPolicy="strict-origin-when-cross-origin" // YouTube refuses to play without a referrer
      className="aspect-video w-full bg-slate-900"
    />
  )
}
