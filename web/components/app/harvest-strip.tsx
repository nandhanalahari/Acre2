'use client'

import Link from 'next/link'
import { CalendarCheck, Drop } from '@phosphor-icons/react/ssr'
import { api, FARM_ID, type HarvestPlan } from '@/lib/api'
import { useEffect, useState } from 'react'

export function HarvestStrip() {
  const [plan, setPlan] = useState<HarvestPlan | null>(null)

  useEffect(() => {
    api.harvestPlan(FARM_ID).then(setPlan).catch(() => {})
  }, [])

  if (!plan || plan.upcoming.length === 0) return null

  const next = plan.upcoming[0]
  const ready = plan.zones.filter((z) => z.status === 'ready' || z.status === 'overdue').length

  return (
    <Link
      href="/app/harvest"
      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-card px-4 py-3 card-soft transition-all hover:border-green/30 hover:shadow-md"
    >
      <div className="flex items-center gap-3">
        <CalendarCheck className="size-5 text-green" weight="duotone" />
        <div>
          <p className="font-mono text-[10px] uppercase tracking-wider text-muted">
            Harvest plan · 140-crop dataset
          </p>
          <p className="font-display text-base font-semibold text-ink">
            {next.crop_name} in {next.zone_id}
            <span className="ml-2 font-mono text-[12px] font-normal text-muted">
              {next.days_left <= 0 ? '· ready now' : `· ${next.days_left}d`}
            </span>
          </p>
        </div>
      </div>
      <div className="flex items-center gap-3 font-mono text-[11px] text-muted">
        {ready > 0 && (
          <span className="rounded-full bg-gold/15 px-2 py-0.5 text-[10px] font-semibold text-gold-deep">
            {ready} ready
          </span>
        )}
        <span className="flex items-center gap-1">
          <Drop className="size-3.5" />
          ${(plan.total_projected_revenue / 1000).toFixed(1)}k projected
        </span>
      </div>
    </Link>
  )
}
