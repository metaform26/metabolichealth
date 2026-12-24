import { useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight, Check, ChevronLeft, ChevronRight, Compass, LayoutDashboard, Play,
  Smartphone, TrendingUp, UtensilsCrossed, Watch, Weight, type LucideIcon,
} from 'lucide-react'
import { Card, CardEyebrow, CardTitle } from '@/components/ui/card'
import { cn } from '@/lib/utils'

// Small drawings of each page. Decorative only, so they show shapes rather
// than made-up numbers.

function GoalsArt() {
  return (
    <div className="w-56 rounded-2xl bg-white p-5 shadow-lg shadow-teal-900/10">
      <svg viewBox="0 0 120 120" className="mx-auto w-28 -rotate-90">
        <circle cx="60" cy="60" r="48" fill="none" strokeWidth="13" className="stroke-teal-50" />
        <circle cx="60" cy="60" r="48" fill="none" strokeWidth="13" strokeLinecap="round" strokeDasharray="215 302" className="stroke-teal-600" />
      </svg>
      <div className="mt-5 space-y-2.5">
        {['w-4/5 bg-teal-600', 'w-3/5 bg-teal-400', 'w-2/5 bg-teal-300'].map((bar) => (
          <div key={bar} className="h-2 rounded-full bg-slate-100"><div className={cn('h-2 rounded-full', bar)} /></div>
        ))}
      </div>
    </div>
  )
}

function TrackingArt() {
  return (
    <div className="w-60 space-y-2.5">
      {[true, true, false].map((done, i) => (
        <div key={i} className="flex items-center gap-3 rounded-2xl bg-white p-4 shadow-lg shadow-teal-900/10">
          <span className={cn('flex h-7 w-7 shrink-0 items-center justify-center rounded-full', done ? 'bg-teal-600 text-white' : 'border-2 border-slate-200')}>
            {done && <Check className="h-4 w-4" strokeWidth={3} />}
          </span>
          <div className="flex-1 space-y-2">
            <div className={cn('h-2 rounded-full bg-slate-300', i === 1 ? 'w-3/5' : 'w-4/5')} />
            <div className="h-2 w-2/5 rounded-full bg-slate-100" />
          </div>
        </div>
      ))}
    </div>
  )
}

function ProgressArt() {
  return (
    <div className="w-60 rounded-2xl bg-white p-5 shadow-lg shadow-teal-900/10">
      <svg viewBox="0 0 200 120" className="w-full">
        {[20, 55, 90].map((y) => <line key={y} x1="0" x2="200" y1={y} y2={y} className="stroke-slate-100" strokeWidth="2" />)}
        <path d="M8 24 C45 28 50 50 80 52 S125 72 150 80 S180 94 192 96 V120 H8 Z" className="fill-teal-50" />
        <path d="M8 24 C45 28 50 50 80 52 S125 72 150 80 S180 94 192 96" fill="none" strokeWidth="5" strokeLinecap="round" className="stroke-teal-600" />
        {[[8, 24], [80, 52], [150, 80], [192, 96]].map(([x, y]) => (
          <circle key={x} cx={x} cy={y} r="6" strokeWidth="4" className="fill-white stroke-teal-600" />
        ))}
      </svg>
    </div>
  )
}

function DevicesArt() {
  return (
    <div className="flex items-center">
      {[Weight, Watch, Smartphone].map((Icon, i) => (
        <div key={i} className="flex items-center">
          {i > 0 && <div className="w-5 border-t-2 border-dashed border-teal-300" />}
          <div className={cn('flex items-center justify-center rounded-2xl bg-white text-teal-700 shadow-lg shadow-teal-900/10', i === 1 ? 'h-24 w-24' : 'h-16 w-16')}>
            <Icon className={i === 1 ? 'h-11 w-11' : 'h-7 w-7'} strokeWidth={1.75} />
          </div>
        </div>
      ))}
    </div>
  )
}

function ExploreArt() {
  return (
    <div className="w-60 rounded-2xl bg-white p-3 shadow-lg shadow-teal-900/10">
      <div className="flex h-32 items-center justify-center rounded-xl bg-teal-700">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-teal-700">
          <Play className="ml-0.5 h-5 w-5" fill="currentColor" />
        </span>
      </div>
      <div className="space-y-2 px-1 pb-1 pt-4">
        <div className="h-2 w-4/5 rounded-full bg-slate-300" />
        <div className="h-2 w-1/2 rounded-full bg-slate-100" />
      </div>
    </div>
  )
}

interface Step {
  title: string
  icon: LucideIcon
  href: string
  headline: string
  points: string[]
  art: ReactNode
  soon?: boolean
}

const STEPS: Step[] = [
  {
    title: 'Goals', icon: LayoutDashboard, href: '/dashboard', art: <GoalsArt />,
    headline: 'Start with your daily targets',
    points: ['See your calorie and protein targets', 'Review your body metrics', 'Check your wellness alerts'],
  },
  {
    title: 'Daily Tracking', icon: UtensilsCrossed, href: '/tracking', art: <TrackingArt />,
    headline: 'Log your day as you go',
    points: ['Add meals by hand or from a photo', 'Track water, steps and glucose', 'Tick off your workout'],
  },
  {
    title: 'Progress', icon: TrendingUp, href: '/progress', art: <ProgressArt />,
    headline: 'Check in once a week',
    points: ['Record your weight and waist', 'Add body fat, or choose N/A', 'Compare your trends over time'],
  },
  {
    title: 'Devices', icon: Watch, href: '/devices', art: <DevicesArt />, soon: true,
    headline: 'Connect your devices',
    points: ['Smart scales and wearables', 'Glucose monitors', 'Until then, enter your numbers by hand'],
  },
  {
    title: 'Explore', icon: Compass, href: '/explore', art: <ExploreArt />,
    headline: 'Learn at your own pace',
    points: ['Watch education videos by topic', 'Browse wellness resources', 'See what’s being built next'],
  },
]

export function QuickGuide() {
  const trackRef = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState(0)

  function goTo(index: number) {
    const track = trackRef.current
    if (!track) return
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    track.scrollTo({ left: index * track.clientWidth, behavior: reduceMotion ? 'auto' : 'smooth' })
  }

  const arrowCls = 'flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 transition-colors hover:border-teal-300 hover:text-teal-700 disabled:opacity-35 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500'

  return (
    <Card role="region" aria-label="How to use this app" className="overflow-hidden">
      <div className="flex items-center justify-between gap-4 px-5 pb-4 pt-5">
        <div>
          <CardEyebrow>How to use this app</CardEyebrow>
          <CardTitle>Quick Guide</CardTitle>
        </div>
        <div className="flex gap-2">
          <button type="button" aria-label="Previous card" className={arrowCls} disabled={active === 0} onClick={() => goTo(active - 1)}>
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button type="button" aria-label="Next card" className={arrowCls} disabled={active === STEPS.length - 1} onClick={() => goTo(active + 1)}>
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Swipe on touch screens; the arrows and the steps below move it too. */}
      <div
        ref={trackRef}
        onScroll={(e) => setActive(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
        className="flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {STEPS.map(({ title, href, headline, points, art, soon }, i) => (
          <div key={title} inert={i !== active} className="w-full shrink-0 snap-start snap-always px-5">
            <div className="grid h-full overflow-hidden rounded-2xl bg-teal-50 md:grid-cols-2">
              <div aria-hidden="true" className="flex h-60 items-center justify-center bg-teal-100/70 md:order-2 md:h-80">
                {art}
              </div>
              <div className="flex flex-col items-start justify-center p-6 md:p-10">
                <p className="flex items-center gap-2 text-sm font-semibold text-teal-700">
                  {title}
                  {soon && <span className="rounded-full bg-white px-2.5 py-0.5 text-xs text-slate-600">Coming soon</span>}
                </p>
                <h4 className="mt-1.5 text-balance text-2xl font-bold tracking-tight text-slate-900">{headline}</h4>
                <ul className="mt-4 space-y-2.5">
                  {points.map((point) => (
                    <li key={point} className="flex gap-2.5 text-sm text-slate-700">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" strokeWidth={3} />
                      {point}
                    </li>
                  ))}
                </ul>
                {!soon && (
                  <Link to={href} className="mt-6 inline-flex items-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 focus-visible:ring-offset-2">
                    Open {title} <ArrowRight className="h-4 w-4" />
                  </Link>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-5 gap-1.5 p-5 pt-4 sm:gap-2">
        {STEPS.map(({ title, icon: Icon }, i) => (
          <button
            key={title}
            type="button"
            aria-label={`Show ${title}`}
            aria-current={i === active ? 'step' : undefined}
            onClick={() => goTo(i)}
            className={cn(
              'flex items-center justify-center gap-2 rounded-xl px-2 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500',
              i === active ? 'bg-teal-700 text-white' : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'
            )}
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span className="hidden md:inline">{title}</span>
          </button>
        ))}
      </div>
    </Card>
  )
}
