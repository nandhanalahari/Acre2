'use client'

import { useCallback, useEffect, useState } from 'react'
import {
  MagnifyingGlass,
  CircleNotch,
  CalendarCheck,
  Database,
  MapPin,
} from '@phosphor-icons/react/ssr'
import { api, FARM_ID, type CropCatalogEntry, type HarvestPlan } from '@/lib/api'
import { AppCard, AppPage, AppStat } from '@/components/app/app-card'
import { cropVisual, STATUS_STYLE, CATEGORY_LABEL } from '@/lib/crop-visuals'
import { cn } from '@/lib/utils'

export default function HarvestPage() {
  const [plan, setPlan] = useState<HarvestPlan | null>(null)
  const [catalog, setCatalog] = useState<CropCatalogEntry[]>([])
  const [categories, setCategories] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState<string | null>(null)
  const [selectedZone, setSelectedZone] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [p, c] = await Promise.all([
        api.harvestPlan(FARM_ID),
        api.cropCatalog(search || undefined, category || undefined),
      ])
      setPlan(p)
      setCatalog(c.crops)
      setCategories(c.categories)
    } catch {
      setPlan(null)
    } finally {
      setLoading(false)
    }
  }, [search, category])

  useEffect(() => {
    const t = setTimeout(load, search ? 200 : 0)
    return () => clearTimeout(t)
  }, [load, search, category])

  async function assignCrop(zoneId: string, cropSlug: string) {
    try {
      const updated = await api.updateZoneCrop(FARM_ID, zoneId, cropSlug)
      setPlan(updated)
      setSelectedZone(null)
    } catch {
      /* ignore */
    }
  }

  if (loading && !plan) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <CircleNotch className="size-8 animate-spin text-green" />
      </div>
    )
  }

  if (!plan) {
    return (
      <AppPage>
        <AppCard className="text-center">
          <p className="text-muted">Start the backend on :8000 to generate your harvest plan.</p>
        </AppCard>
      </AppPage>
    )
  }

  const readyCount = plan.zones.filter((z) => z.status === 'ready' || z.status === 'overdue').length

  return (
    <AppPage>
      {/* Hero stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <AppStat label="Plantation zones" value={`${plan.zones.length}`} hint={plan.farm_name} />
        <AppStat
          label="Total acreage"
          value={`${plan.total_acreage} ac`}
          hint="Gill Tract layout"
        />
        <AppStat
          label="Projected revenue"
          value={`$${(plan.total_projected_revenue / 1000).toFixed(1)}k`}
          hint="At current health scores"
          tone="green"
        />
        <AppStat
          label="Harvest-ready"
          value={`${readyCount}`}
          hint="Zones in window now"
          tone={readyCount > 0 ? 'gold' : 'default'}
        />
      </div>

      {/* Summary banner */}
      <AppCard className="relative overflow-hidden bg-gradient-to-br from-forest via-pine to-forest-900 !p-0">
        <div className="dot-grid absolute inset-0 opacity-30" />
        <div className="relative flex flex-col gap-4 p-6 md:flex-row md:items-center md:justify-between">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-wider text-leaf-soft">
              <CalendarCheck className="size-4" />
              Harvest intelligence
            </div>
            <p className="mt-2 font-display text-xl font-semibold text-paper md:text-2xl">
              {plan.summary}
            </p>
            <p className="mt-2 flex items-center gap-1.5 font-mono text-[10px] text-paper/60">
              <Database className="size-3.5" />
              {plan.dataset} · {plan.crop_count} crop classes
            </p>
          </div>
          <div className="shrink-0 rounded-xl border border-leaf/20 bg-paper/10 px-4 py-3 backdrop-blur-sm">
            <p className="font-mono text-[10px] text-leaf-soft">Next harvest</p>
            <p className="font-display text-2xl font-bold text-paper">
              {plan.upcoming[0]?.crop_name ?? '—'}
            </p>
            <p className="font-mono text-[11px] text-paper/70">
              {plan.upcoming[0]
                ? `${plan.upcoming[0].zone_id} · ${plan.upcoming[0].days_left}d`
                : 'All zones growing'}
            </p>
          </div>
        </div>
      </AppCard>

      <div className="grid gap-6 xl:grid-cols-[1.2fr_1fr]">
        {/* Timeline */}
        <AppCard padding="none">
          <div className="border-b border-line px-5 py-4">
            <h2 className="font-display text-lg font-semibold text-ink">Zone harvest timeline</h2>
            <p className="font-mono text-[10px] text-muted">
              Sorted by days to harvest · health-adjusted yield
            </p>
          </div>
          <div className="divide-y divide-line">
            {plan.zones.map((z) => {
              const st = STATUS_STYLE[z.status] ?? STATUS_STYLE.growing
              const vis = cropVisual(z.crop_type)
              return (
                <div
                  key={z.zone_id}
                  className={cn(
                    'flex flex-col gap-3 p-5 transition-colors sm:flex-row sm:items-center',
                    selectedZone === z.zone_id && 'bg-green/[0.04]',
                  )}
                >
                  <div
                    className={cn(
                      'flex size-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-3xl',
                      vis.gradient,
                    )}
                  >
                    {vis.emoji}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-forest/8 px-2 py-0.5 font-mono text-[11px] font-bold text-ink">
                        {z.zone_id}
                      </span>
                      <span className="font-display font-semibold text-ink">{z.crop_name}</span>
                      <span
                        className={cn(
                          'inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[9px] font-semibold uppercase',
                          st.bg,
                          st.text,
                        )}
                      >
                        <span className={cn('size-1.5 rounded-full', st.dot)} />
                        {st.label}
                      </span>
                    </div>
                    <p className="mt-1 text-[13px] text-muted">{z.action}</p>
                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 font-mono text-[10px] text-muted">
                      <span>Planted {fmtDate(z.planted_at)}</span>
                      <span>Harvest {fmtDate(z.harvest_start)} – {fmtDate(z.harvest_end)}</span>
                      <span>{z.acreage} ac</span>
                      <span className="text-green">${z.projected_revenue.toFixed(0)} est.</span>
                    </div>
                    <div className="mt-3">
                      <div className="flex justify-between font-mono text-[9px] text-muted">
                        <span>Growth {z.progress_pct}%</span>
                        <span>{z.days_left > 0 ? `${z.days_left}d to window` : 'In window'}</span>
                      </div>
                      <div className="mt-1 h-2 overflow-hidden rounded-full bg-forest/8">
                        <div
                          className={cn(
                            'h-full rounded-full transition-all',
                            z.status === 'at_risk' ? 'bg-alert' : 'bg-green',
                          )}
                          style={{ width: `${z.progress_pct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedZone(selectedZone === z.zone_id ? null : z.zone_id)}
                    className="shrink-0 rounded-full border border-line px-3 py-1.5 font-mono text-[10px] text-green hover:bg-green/5"
                  >
                    Change crop
                  </button>
                </div>
              )
            })}
          </div>
        </AppCard>

        {/* Crop catalog — Kaggle-style grid */}
        <div className="space-y-4">
          {selectedZone && (
            <AppCard className="border-green/30 bg-green/[0.03]">
              <p className="font-mono text-[10px] uppercase tracking-wider text-green">
                Assign crop to {selectedZone}
              </p>
              <p className="mt-1 text-[13px] text-muted">
                Pick from the 140-crop dataset — updates harvest dates automatically.
              </p>
            </AppCard>
          )}

          <AppCard padding="none">
            <div className="border-b border-line px-4 py-3">
              <h2 className="font-display text-lg font-semibold text-ink">Crop dataset</h2>
              <p className="font-mono text-[10px] text-muted">140 classes · maturity metadata</p>
              <div className="mt-3 flex gap-2">
                <div className="relative flex-1">
                  <MagnifyingGlass className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
                  <input
                    type="search"
                    placeholder="Search crops…"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full rounded-xl border border-line bg-paper py-2 pl-9 pr-3 text-[13px] outline-none focus:border-green/40"
                  />
                </div>
              </div>
              <div className="no-scrollbar mt-2 flex gap-1.5 overflow-x-auto pb-1">
                <button
                  type="button"
                  onClick={() => setCategory(null)}
                  className={cn(
                    'shrink-0 rounded-full px-3 py-1 font-mono text-[10px] transition-colors',
                    !category ? 'bg-forest text-paper' : 'bg-paper-2 text-muted hover:text-ink',
                  )}
                >
                  All
                </button>
                {categories.slice(0, 8).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat === category ? null : cat)}
                    className={cn(
                      'shrink-0 rounded-full px-3 py-1 font-mono text-[10px] transition-colors',
                      category === cat
                        ? 'bg-forest text-paper'
                        : 'bg-paper-2 text-muted hover:text-ink',
                    )}
                  >
                    {CATEGORY_LABEL[cat] ?? cat}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid max-h-[520px] grid-cols-2 gap-2 overflow-y-auto p-3 sm:grid-cols-2">
              {catalog.map((crop) => {
                const vis = cropVisual(crop.slug)
                const onFarm = plan.zones.some((z) => z.crop_type === crop.slug)
                return (
                  <button
                    key={crop.slug}
                    type="button"
                    onClick={() => selectedZone && assignCrop(selectedZone, crop.slug)}
                    disabled={!selectedZone}
                    className={cn(
                      'group relative flex flex-col overflow-hidden rounded-xl border text-left transition-all',
                      selectedZone
                        ? 'cursor-pointer border-line hover:border-green/40 hover:shadow-md'
                        : 'cursor-default border-line/60 opacity-90',
                      onFarm && 'ring-1 ring-green/30',
                    )}
                  >
                    <div
                      className={cn(
                        'flex h-20 items-center justify-center bg-gradient-to-br text-4xl',
                        vis.gradient,
                      )}
                    >
                      {vis.emoji}
                    </div>
                    <div className="p-2.5">
                      <p className="truncate font-display text-[13px] font-semibold text-ink">
                        {crop.name}
                      </p>
                      <p className="font-mono text-[9px] text-muted">
                        {crop.days_to_maturity}d · {CATEGORY_LABEL[crop.category] ?? crop.category}
                      </p>
                      {onFarm && (
                        <span className="mt-1 inline-flex items-center gap-0.5 font-mono text-[9px] text-green">
                          <MapPin className="size-2.5" /> on farm
                        </span>
                      )}
                    </div>
                  </button>
                )
              })}
            </div>
          </AppCard>
        </div>
      </div>
    </AppPage>
  )
}

function fmtDate(iso: string) {
  return new Date(iso + 'T12:00:00').toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  })
}
