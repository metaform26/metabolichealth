
import { useEffect, useState } from 'react'
import { Topbar } from '@/components/layout/topbar'
import { Card, CardHeader, CardTitle, CardEyebrow, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { FullscriptStore } from '@/components/explore/fullscript-store'
import { VideoCard } from '@/components/explore/video-card'
import { cn } from '@/lib/utils'
import { VIDEO_CATEGORIES, listVideos, type EducationVideo } from '@/lib/videos'
import { Star, Send, Globe, Rss } from 'lucide-react'

// ─── Data ──────────────────────────────────────────────────────────────────────

const COACHES = [
  {
    name: 'Dr. Kaushik Mandal', initials: 'KM', role: 'Physician and educational contributor',
    specialty: 'Education on GLP-1 medications, diabetes prevention and metabolic health',
    bio: 'Shares general education on metabolic health, nutrition and healthy weight.',
    email: 'mandal.kash@gmail.com',
    color: 'bg-teal-600',
  },
]

// ─── Under production ─────────────────────────────────────────────────────────

// Marks sections that don't work yet: a red outline on the card, plus the label.
const UNDER_PRODUCTION = 'border-2 border-red-500'

function UnderProduction() {
  return <p className="mb-1 text-sm font-bold text-red-600">Under production</p>
}

// ─── Page ──────────────────────────────────────────────────────────────────────

export default function Explore() {
  const [videoCategory, setVideoCategory] = useState('All')
  const [videos, setVideos] = useState<EducationVideo[] | null>(null)
  const [videosFailed, setVideosFailed] = useState(false)
  const shownVideos = (videos ?? []).filter((v) => videoCategory === 'All' || v.category === videoCategory)

  useEffect(() => {
    listVideos().then(setVideos, () => setVideosFailed(true))
  }, [])

  const [message, setMessage] = useState('')
  const [messageTo, setMessageTo] = useState('Wellness coaches')
  const [sentMessages, setSentMessages] = useState<{ to: string; text: string }[]>([])
  const [inbox] = useState([
    { from: 'Metabolic Health', subject: 'Welcome', body: 'Replies from coaches will appear here once messaging is available.' },
  ])

  const MESSAGE_LIMIT = 3
  const messagesRemaining = Math.max(0, MESSAGE_LIMIT - sentMessages.length)
  const messagingUnlocked = messagesRemaining > 0

  function sendMessage() {
    if (!message.trim() || !messagingUnlocked) return
    setSentMessages((prev) => [...prev, { to: messageTo, text: message.trim() }])
    setMessage('')
  }

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <Topbar eyebrow="Coaches & Resources" title="Explore" />

      <main className="flex-1 overflow-y-auto p-5 lg:p-6 space-y-5">

        {/* ── Hero banner ─────────────────────────────────── */}
        <div className="rounded-2xl bg-gradient-to-r from-teal-700 to-emerald-600 p-6 flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-teal-200 mb-1">Explore</p>
            <h2 className="text-xl font-bold text-white leading-snug max-w-lg">
              Coaching, education, and wellness resources
            </h2>
          </div>
        </div>

        {/* ── Video library ─────────────────────────────────── */}
        <Card>
          <CardHeader>
            <div>
              <CardEyebrow>Video library</CardEyebrow>
              <CardTitle>Education by Topic</CardTitle>
            </div>
            {videos && <Badge variant="slate">{videos.length} video{videos.length === 1 ? '' : 's'}</Badge>}
          </CardHeader>
          <CardContent>
            {/* Category filters */}
            <div className="flex flex-wrap gap-2 mb-4">
              {['All', ...VIDEO_CATEGORIES].map((cat) => (
                <button key={cat} onClick={() => setVideoCategory(cat)}
                  className={cn(
                    'px-3 py-1.5 rounded-full text-xs font-semibold border transition-all',
                    videoCategory === cat
                      ? 'bg-teal-700 text-white border-teal-700'
                      : 'bg-white text-slate-500 border-slate-200 hover:border-teal-300 hover:text-teal-600'
                  )}>
                  {cat}
                </button>
              ))}
            </div>

            {shownVideos.length > 0 ? (
              <div className="grid items-start gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {shownVideos.map((v) => <VideoCard key={v.id} video={v} />)}
              </div>
            ) : (
              <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50 py-10 text-center text-sm text-slate-400">
                {videosFailed
                  ? 'Videos couldn’t be loaded. Please try again later.'
                  : !videos
                    ? 'Loading videos…'
                    : videoCategory === 'All' ? 'No videos yet.' : `No ${videoCategory} videos yet.`}
              </p>
            )}
          </CardContent>
        </Card>

        <FullscriptStore />

        {/* ── Team + Messaging ────────────────────────── */}
        <div className="grid lg:grid-cols-2 gap-5">
          <Card className={UNDER_PRODUCTION}>
            <CardHeader>
              <div>
                <UnderProduction />
                <CardEyebrow>Our team</CardEyebrow>
                <CardTitle>Coaches & Contributors</CardTitle>
              </div>
              <Badge variant="slate">General education</Badge>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {COACHES.map((c) => (
                  <div key={c.name} className="flex items-start gap-3 p-3 rounded-xl border border-slate-100 bg-slate-50">
                    <div className={cn('w-10 h-10 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0', c.color)}>
                      {c.initials}
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-800 text-sm">{c.name}</p>
                      <p className="text-xs font-semibold text-teal-600">{c.role}</p>
                      <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">{c.specialty}</p>
                      <a href={`mailto:${c.email}`} className="text-xs text-slate-400 hover:text-teal-600 transition-colors">{c.email}</a>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className={UNDER_PRODUCTION}>
            <CardHeader>
              <div>
                <UnderProduction />
                <CardEyebrow>Preview</CardEyebrow>
                <CardTitle>Message a Coach</CardTitle>
              </div>
              <Badge variant="slate" className={messagesRemaining > 0 ? 'text-amber-500' : 'text-red-600'}>
                {messagesRemaining > 0
                  ? <><Star className="w-3 h-3 inline mr-1 fill-amber-500 text-amber-500" />{messagesRemaining} remaining messages</>
                  : '0 remaining messages'}
              </Badge>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {/* Messages only show on this screen; nothing is delivered. Keep this notice until that changes. */}
                <p className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs leading-relaxed text-amber-800">
                  <strong>Messaging isn’t active yet, so no one will receive what you write here.</strong>{' '}
                  For medical questions, contact your own healthcare professional. In an emergency, call 911.
                </p>
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wide text-slate-400 block mb-1.5">Send to</label>
                  <select value={messageTo} onChange={(e) => setMessageTo(e.target.value)}
                    disabled={!messagingUnlocked}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500 disabled:opacity-50">
                    {['Wellness coaches'].map((r) => (
                      <option key={r}>{r}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wide text-slate-400 block mb-1.5">Message</label>
                  <textarea rows={4} value={message} onChange={(e) => setMessage(e.target.value)}
                    disabled={!messagingUnlocked}
                    placeholder={messagingUnlocked ? `Message ${messageTo}…` : "You've used all 3 messages."}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500 resize-none disabled:opacity-50" />
                </div>
                <Button onClick={sendMessage} disabled={!messagingUnlocked || !message.trim()} size="sm" className="gap-2">
                  <Send className="w-3.5 h-3.5" /> Send message
                </Button>
                {!messagingUnlocked && (
                  <p className="text-xs text-slate-400">You've reached your limit of <strong>3 messages</strong>.</p>
                )}
                {sentMessages.length > 0 && (
                  <div className="mt-2 space-y-2">
                    {sentMessages.map((m, i) => (
                      <div key={i} className="rounded-xl border border-teal-100 bg-teal-50 px-3 py-2.5">
                        <p className="text-[10px] font-bold uppercase tracking-widest text-teal-600 mb-0.5">To: {m.to}</p>
                        <p className="text-sm text-slate-700">{m.text}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* ── Inbox ────────────────────────────────────────── */}
        <Card className={UNDER_PRODUCTION}>
          <CardHeader>
            <div>
              <UnderProduction />
              <CardEyebrow>Messages</CardEyebrow>
              <CardTitle>User Inbox</CardTitle>
            </div>
            <Badge variant="slate">{inbox.length} message{inbox.length !== 1 ? 's' : ''}</Badge>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {inbox.map((msg, i) => (
                <div key={i} className="rounded-xl border border-slate-100 bg-slate-50 px-4 py-3">
                  <p className="font-semibold text-slate-800 text-sm mb-0.5">{msg.from} — {msg.subject}</p>
                  <p className="text-xs text-slate-500 leading-relaxed">{msg.body}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* ── Social links ──────────────────────────────────── */}
        <div className="flex items-center gap-3 pb-2">
          <a href="https://www.instagram.com/" target="_blank" rel="noreferrer"
            className="flex items-center gap-2 px-4 py-2 rounded-full border border-slate-200 bg-white text-sm font-semibold text-slate-600 hover:border-teal-300 hover:text-teal-700 transition-colors">
            <Globe className="w-4 h-4" /> Instagram
          </a>
          <a href="https://www.tiktok.com/" target="_blank" rel="noreferrer"
            className="flex items-center gap-2 px-4 py-2 rounded-full border border-slate-200 bg-white text-sm font-semibold text-slate-600 hover:border-teal-300 hover:text-teal-700 transition-colors">
            <Rss className="w-4 h-4" /> TikTok
          </a>
        </div>

      </main>
    </div>
  )
}
