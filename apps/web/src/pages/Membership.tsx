import { useState } from 'react'
import { Check } from 'lucide-react'
import { Topbar } from '@/components/layout/topbar'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const PLANS = [
  {
    name: 'Basic', monthlyPrice: 0, yearlyPrice: 0, current: true,
    description: 'Video library, progress tools, and all app resources.',
    features: ['Full progress tracking', 'Diet chart & meal plans', 'Workout checklist', 'Education video library'],
  },
  {
    name: 'Plus', monthlyPrice: 10, yearlyPrice: 102, current: false,
    description: 'Wellness coach messaging, when available.',
    features: [
      'Everything in Basic', 'Diet coach messaging', 'Health coach messaging', 'Exercise coach messaging',
      'Priority coach response',
    ],
  },
]

// Paid plans can't be bought yet, so everyone is on Basic.
export default function Membership() {
  const [billing, setBilling] = useState<'monthly' | 'yearly'>('monthly')

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <Topbar eyebrow="Account" title="Membership" />

      <main className="flex-1 min-w-0 p-5 lg:p-6 overflow-y-auto">
        <div className="max-w-4xl mx-auto space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-slate-900">Choose your plan</h2>
              <p className="mt-1 text-sm text-slate-500">You’re on Basic, which is free.</p>
            </div>
            <div role="group" aria-label="Billing period" className="flex rounded-xl border border-slate-200 bg-white p-1 gap-1">
              {(['monthly', 'yearly'] as const).map((b) => (
                <button key={b} type="button" aria-pressed={billing === b} onClick={() => setBilling(b)}
                  className={cn('px-3 py-1.5 rounded-lg text-sm font-semibold transition-colors',
                    billing === b ? 'bg-teal-700 text-white' : 'text-slate-500 hover:text-slate-700')}>
                  {b === 'monthly' ? 'Monthly' : 'Yearly (save 15%)'}
                </button>
              ))}
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-5">
            {PLANS.map((plan) => {
              const yearly = billing === 'yearly'
              return (
                <Card key={plan.name} className={cn('flex flex-col p-6', !plan.current && 'border-2 border-red-500')}>
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="text-lg font-bold text-slate-900">{plan.name}</h3>
                    {plan.current
                      ? <Badge variant="teal">Current plan</Badge>
                      : <p className="text-sm font-bold text-red-600">Under production</p>}
                  </div>
                  <p className="mt-3 text-slate-900">
                    <span className="text-4xl font-bold tracking-tight">
                      {plan.monthlyPrice === 0 ? 'Free' : `$${yearly ? plan.yearlyPrice : plan.monthlyPrice}`}
                    </span>
                    {plan.monthlyPrice > 0 && <span className="text-sm text-slate-500"> / {yearly ? 'year' : 'month'}</span>}
                  </p>
                  <p className="mt-2 text-sm text-slate-500">{plan.description}</p>
                  <ul className="mt-5 flex-1 space-y-2.5">
                    {plan.features.map((feature) => (
                      <li key={feature} className="flex gap-2.5 text-sm text-slate-700">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" strokeWidth={3} />
                        {feature}
                      </li>
                    ))}
                  </ul>
                  <Button variant={plan.current ? 'secondary' : 'primary'} disabled className="mt-6 w-full">
                    {plan.current ? 'Current plan' : 'Not available yet'}
                  </Button>
                </Card>
              )
            })}
          </div>
        </div>
      </main>
    </div>
  )
}
