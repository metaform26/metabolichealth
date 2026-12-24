import { Loader2 } from 'lucide-react'

// Floats over the page so nothing moves when it goes, and only appears if
// loading takes longer than half a second.
export function LoadingPill({ children }: { children: React.ReactNode }) {
  return (
    <div role="status" className="loading-pill pointer-events-none fixed left-1/2 top-20 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm text-slate-600 shadow-lg shadow-slate-900/10">
      <Loader2 className="h-4 w-4 animate-spin" /> {children}
    </div>
  )
}
