'use client'

import Link from 'next/link'
import { TrendDown, MapPin, CircleNotch } from '@phosphor-icons/react/ssr'
import { useFarm } from '@/lib/farm-provider'
import { mapToSnapshot } from '@/lib/use-farm-data'
import { aggregateFactors, colorStyles } from '@/lib/farm-data'
import { ProfitStrip } from '@/components/app/profit-strip'
import { AppPage } from '@/components/app/app-card'

import { ZoneMapMini } from '@/components/app/zone-map'

export default function HealthPage() {
  const { map, profit, treatments, loading, refresh } = useFarm()
  const farm = mapToSnapshot(map)
  const factors = aggregateFactors(farm.zones)
  const score = farm.farm_score
  const pct = score / 100
  const r = 52
  const circ = Math.PI * r

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <CircleNotch className="size-8 animate-spin text-green" />
      </div>
    )
  }

  return (
    <AppPage className="space-y-6">
      <ProfitStrip profit={profit} onRefreshPrices={refresh} />

      <div className="grid gap-4 lg:grid-cols-[1fr_1.2fr]">
        <div className="rounded-2xl border border-line bg-card p-5 card-soft">
          <p className="font-mono text-[10px] uppercase tracking-wider text-muted">
            Farm health score
          </p>
          <div className="mt-2 flex items-end gap-4">
            <div className="relative">
              <svg viewBox="0 0 140 84" className="w-36">
                <path
                  d="M14 76 A52 52 0 0 1 126 76"
                  fill="none"
                  stroke="#e4ead8"
                  strokeWidth="9"
                  strokeLinecap="round"
                />
                <path
                  d="M14 76 A52 52 0 0 1 126 76"
                  fill="none"
                  stroke="#f4a522"
                  strokeWidth="9"
                  strokeLinecap="round"
                  strokeDasharray={circ}
                  strokeDashoffset={circ * (1 - pct)}
                />
              </svg>
              <div className="absolute inset-x-0 bottom-1 text-center">
                <span className="font-display text-4xl font-bold text-ink">{score}</span>
              </div>
            </div>
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-warn/15 px-2.5 py-1 font-mono text-[11px] font-medium text-gold-deep">
                <TrendDown className="size-3.5" /> watch · {profit.worst_zone_id ?? 'Z2'}
              </span>
              <p className="mt-2 max-w-xs text-[13px] leading-relaxed text-muted">
                Weighted across {farm.zones.length} ArUco zones from uploaded field photos.
              </p>
            </div>
          </div>

          <div className="mt-5 space-y-2.5">
            {(
              [
                ['Weed pressure', factors.weeds, '#f4a522'],
                ['Disease severity', factors.disease, '#22c55e'],
                ['Pest pressure', factors.pests, '#f4a522'],
                ['Humidity anomalies', factors.humidity, '#22c55e'],
              ] as const
            ).map(([label, val, tone]) => (
              <div key={label}>
                <div className="flex justify-between font-mono text-[10px] text-muted">
                  <span>{label}</span>
                  <span>{val}%</span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-forest/8">
                  <span
                    className="block h-full rounded-full"
                    style={{ width: `${val}%`, background: tone }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="relative overflow-hidden rounded-xl border border-green/20 bg-gradient-to-br from-[#0f3d27] to-[#05150d] p-5 text-paper">
          <p className="font-mono text-[10px] uppercase tracking-wider text-leaf-soft">
            Gill Tract · live analysis
          </p>
          <p className="mt-3 text-[15px] leading-relaxed text-paper/90">
            {farm.zones.filter((z) => z.color === 'green').length} of {farm.zones.length} zones
            are green.{' '}
            <span className="font-semibold text-leaf">{profit.worst_zone_id ?? 'Z2'}</span> is the
            priority — treating it could recover{' '}
            <span className="font-semibold text-gold">
              ${profit.estimated_gain_if_treated?.toFixed(0) ?? '840'}
            </span>{' '}
            this season.
          </p>
        </div>
      </div>

      <ZoneMapMini farm={farm} />

      <div className="overflow-hidden rounded-2xl border border-line bg-card card-soft">
        <div className="border-b border-[#d4dcc8] px-4 py-3">
          <h2 className="font-display text-lg font-semibold text-ink">Zone breakdown</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left">
            <thead>
              <tr className="bg-[#f4f6ef] font-mono text-[10px] uppercase tracking-wider text-muted">
                <th className="px-4 py-2 font-medium">Zone</th>
                <th className="px-2 py-2 font-medium">Crop</th>
                <th className="px-2 py-2 font-medium">Score</th>
                <th className="px-2 py-2 font-medium">Profit</th>
                <th className="px-2 py-2 font-medium">Weeds</th>
                <th className="px-2 py-2 font-medium">Disease</th>
                <th className="px-2 py-2 font-medium">Pests</th>
                <th className="px-4 py-2 font-medium">Top issue</th>
                <th className="px-4 py-2 font-medium" />
              </tr>
            </thead>
            <tbody>
              {farm.zones.map((z) => {
                const s = colorStyles(z.color)
                const zp = profit.zones.find((p) => p.zone_id === z.zone_id)
                return (
                  <tr key={z.zone_id} className="border-t border-[#e8ede0] text-[13px]">
                    <td className="px-4 py-3">
                      <span
                        className={`rounded px-1.5 py-0.5 font-mono text-[11px] font-bold ${s.badge}`}
                      >
                        {z.zone_id}
                      </span>
                    </td>
                    <td className="px-2 py-3 capitalize text-ink">{z.crop_type}</td>
                    <td className="px-2 py-3 font-display text-lg font-bold text-ink">
                      {z.score}
                    </td>
                    <td className="px-2 py-3 font-mono text-green">
                      {zp ? `$${zp.profit.toFixed(0)}` : '—'}
                    </td>
                    <td className="px-2 py-3 font-mono text-muted">{z.factors.weeds}%</td>
                    <td className="px-2 py-3 font-mono text-muted">{z.factors.disease}%</td>
                    <td className="px-2 py-3 font-mono text-muted">{z.factors.pests}%</td>
                    <td className="px-4 py-3 text-muted">{z.top_issue ?? '—'}</td>
                    <td className="px-4 py-3">
                      <Link
                        href={`/app/maps?zone=${z.zone_id}`}
                        className="inline-flex items-center gap-1 font-mono text-[10px] text-green hover:underline"
                      >
                        <MapPin className="size-3" />
                        Map
                      </Link>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-line bg-card card-soft">
        <div className="border-b border-[#d4dcc8] px-4 py-3">
          <h2 className="font-display text-lg font-semibold text-ink">Active treatments</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] text-left">
            <thead>
              <tr className="bg-[#f4f6ef] font-mono text-[10px] uppercase tracking-wider text-muted">
                <th className="px-4 py-2 font-medium">Zone</th>
                <th className="px-2 py-2 font-medium">Detection</th>
                <th className="px-2 py-2 font-medium">Conf</th>
                <th className="px-4 py-2 font-medium">Recommended</th>
              </tr>
            </thead>
            <tbody>
              {treatments.map((t) => (
                <tr
                  key={t.zone_id + t.class_name}
                  className={`border-t border-[#e8ede0] text-[13px] ${t.urgent ? 'bg-alert/[0.04]' : ''}`}
                >
                  <td className="px-4 py-2.5 font-mono font-semibold">{t.zone_id}</td>
                  <td className="px-2 py-2.5">
                    {t.class_name}{' '}
                    <span className="font-mono text-[11px] text-muted">×{t.count}</span>
                  </td>
                  <td className="px-2 py-2.5 font-mono text-muted">{t.max_conf.toFixed(2)}</td>
                  <td className="px-4 py-2.5 text-[12.5px] text-muted">
                    {t.treatment?.pesticide_name ?? '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AppPage>
  )
}
