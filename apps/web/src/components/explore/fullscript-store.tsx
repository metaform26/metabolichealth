import { ExternalLink } from 'lucide-react'
import { Card, CardHeader, CardTitle, CardEyebrow, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'

// Dr. Mandal's public Fullscript store link, from Fullscript's patient welcome
// page settings. If it's empty, the card says "Coming soon".
const FULLSCRIPT_STORE_URL = 'https://us.fullscript.com/s/kmandal/shop'

// Only links out to the store. Nothing about the user is sent to Fullscript,
// which is what section 8 of the privacy policy promises.
export function FullscriptStore() {
  return (
    <Card>
      <CardHeader>
        <div>
          <CardEyebrow>Shopping resources</CardEyebrow>
          <CardTitle>Supplements on Fullscript</CardTitle>
        </div>
        {!FULLSCRIPT_STORE_URL && <Badge variant="slate">Coming soon</Badge>}
      </CardHeader>
      <CardContent>
        <p className="max-w-2xl text-sm leading-relaxed text-slate-600">
          Browse and order supplements from Dr. Mandal’s store, MetaFormMD Dispensary, on Fullscript.
          Ordering and payment happen on Fullscript’s website, and you’ll need a Fullscript account
          to see the full catalog. We don’t send Fullscript your health information.
        </p>
        {FULLSCRIPT_STORE_URL && (
          <a
            href={FULLSCRIPT_STORE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 focus-visible:ring-offset-2"
          >
            Shop on Fullscript <ExternalLink className="h-4 w-4" />
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        )}
        <p className="mt-3 max-w-2xl text-sm text-slate-600">
          Dr. Mandal’s practice may earn money from purchases.
        </p>
        <p className="mt-4 max-w-2xl text-xs leading-relaxed text-slate-500">
          Buying is optional and isn’t needed to use this app. We don’t test or verify these products.
          Check with your healthcare professional before taking a supplement, especially if you take
          medication, are pregnant or have a health condition.
        </p>
      </CardContent>
    </Card>
  )
}
