'use client'

import { cn } from '@/lib/utils'
import type { ProfitData } from '@/lib/api'
import { api, FARM_ID } from '@/lib/api'
import { useState } from 'react'
import { ArrowsClockwise } from '@phosphor-icons/react/ssr'

function fmt(n: number) {
  if (n >= 1000) return `$${(n / 1000).toFixed(1)}k`
  if (n < 0) return `−$${Math.abs(n).toFixed(0)}`
  return `$${n.toFixed(0)}`
}

export function ProfitStrip({
  profit,
  className,
  onRefreshPrices,
}: {
  profit: ProfitData
  className?: string
  onRefreshPrices?: () => void
}) {
  const [refreshing, setRefreshing] = useState(false)

  async function handleRefresh() {
    setRefreshing(true)
    try {
      await api.refreshPrices(FARM_ID)
      onRefreshPrices?.()
    } finally {
      setRefreshing(false)
    }
  }
  const top = profit.top_zone
  const bottom = profit.bottom_zone
  const gain = profit.estimated_gain_if_treated
  const worst = profit.worst_zone_id

  return (
    <div
      className={cn(
        'rounded-2xl border border-line bg-card card-soft p-4 md:p-5',
        className,
      )}
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-wider text-muted">
            Zone profitability
          </p>
          <div className="mt-2 flex flex-wrap items-baseline gap-x-6 gap-y-1">
            {top && (
              <div>
                <span className="font-display text-3xl font-bold text-green md:text-4xl">
                  {fmt(top.profit)}
                </span>
                <span className="ml-2 font-mono text-[11px] text-muted">
                  top · {top.zone_id} {top.crop_type}
                </span>
              </div>
            )}
            {bottom && (
              <div>
                <span className="font-display text-2xl font-bold text-muted md:text-3xl">
                  {fmt(bottom.profit)}
                </span>
                <span className="ml-2 font-mono text-[11px] text-muted">
                  bottom · {bottom.zone_id}
                </span>
              </div>
            )}
          </div>
        </div>

        {gain > 0 && worst && (
          <div className="rounded-lg border border-gold/30 bg-gold/10 px-4 py-3">
            <p className="font-mono text-[10px] uppercase tracking-wider text-gold-deep">
              Estimated gain if treated
            </p>
            <p className="font-display text-2xl font-bold text-gold-deep md:text-3xl">
              {fmt(gain)}
            </p>
            <p className="font-mono text-[10px] text-muted">if {worst} is restored to full yield</p>
          </div>
        )}
      </div>

      {profit.price_sources && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <p className="font-mono text-[9px] text-muted">
            Prices:{' '}
            {Object.entries(profit.price_sources)
              .map(([crop, src]) => `${crop} (${src})`)
              .join(' · ')}
          </p>
          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
            className="inline-flex items-center gap-1 rounded-full border border-[#d4dcc8] px-2 py-0.5 font-mono text-[9px] text-green hover:bg-green/5 disabled:opacity-50"
          >
            <ArrowsClockwise className={`size-3 ${refreshing ? 'animate-spin' : ''}`} />
            Browserbase refresh
          </button>
        </div>
      )}
    </div>
  )
}
