import { useState } from 'react'
import { Play } from 'lucide-react'
import { YouTubePlayer } from '@/components/explore/youtube-player'
import { videoThumbnailUrl, type EducationVideo } from '@/lib/videos'

/** Nothing is requested from YouTube until the user presses play. */
export function VideoCard({ video }: { video: EducationVideo }) {
  const [playing, setPlaying] = useState(false)
  const [noThumbnail, setNoThumbnail] = useState(false) // falls back to the plain background

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-100 bg-white">
      {playing ? (
        <YouTubePlayer id={video.youtube_id} title={video.title} autoplay />
      ) : (
        <button
          type="button"
          onClick={() => setPlaying(true)}
          aria-label={`Play ${video.title}`}
          className="group relative flex aspect-video w-full items-center justify-center bg-gradient-to-br from-teal-600 to-emerald-500"
        >
          {!noThumbnail && (
            <img
              src={videoThumbnailUrl(video.youtube_id)}
              alt=""
              loading="lazy"
              onError={() => setNoThumbnail(true)}
              className="absolute inset-0 h-full w-full object-cover"
            />
          )}
          <span className="relative flex h-12 w-12 items-center justify-center rounded-full bg-black/60 transition-transform group-hover:scale-110">
            <Play className="ml-0.5 h-4 w-4 fill-white text-white" />
          </span>
        </button>
      )}
      <div className="p-3">
        <p className="mb-0.5 text-[10px] font-bold uppercase tracking-widest text-teal-600">{video.category}</p>
        <p className="text-sm font-semibold leading-snug text-slate-800">{video.title}</p>
        <p className="mt-1 whitespace-pre-line text-xs leading-relaxed text-slate-500">{video.description}</p>
      </div>
    </div>
  )
}
