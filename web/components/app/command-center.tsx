'use client'

import { useEffect, useMemo, useState } from 'react'
import { BirdEyeHeatmap } from '@/components/app/bird-eye-heatmap'
import { HealthScoreExplainer } from '@/components/app/health-score-explainer'
import { api, FARM_ID, type AerialView } from '@/lib/api'
import { CircleNotch, TrendDown } from '@phosphor-icons/react/ssr'
import { useFarm } from '@/lib/farm-provider'
import { mapToSnapshot } from '@/lib/use-farm-data'
import { aggregateFactors, type FarmZone } from '@/lib/farm-data'
import { ProfitStrip } from '@/components/app/profit-strip'
import { AiSummaryCard } from '@/components/app/ai-summary-card'
import { SplatViewer } from '@/components/app/splat-viewer'
import { VoiceBriefingButton } from '@/components/app/voice-briefing-button'
import { AskAcreChat } from '@/components/app/ask-acre-chat'
import { ZoneDetailPanel } from '@/components/app/zone-map'
import { WeatherStrip } from '@/components/app/weather-strip'
import { HarvestStrip } from '@/components/app/harvest-strip'
import { AppPage } from '@/components/app/app-card'

export function CommandCenter() {
  const { map, profit, report, splat, loading, refresh } = useFarm()
  const farm = useMemo(() => mapToSnapshot(map), [map])
  const [selected, setSelected] = useState<FarmZone | null>(null)
  const [generating, setGenerating] = useState(false)
  const [liveReport, setLiveReport] = useState(report)
  const [aerial, setAerial] = useState<AerialView | null>(null)

  useEffect(() => {
    api.aerialView(FARM_ID).then(setAerial).catch(() => {})
  }, [map])

  const activeZone = selected ?? farm.zones.find((z) => z.zone_id === profit.worst_zone_id) ?? farm.zones[0]
  const factors = aggregateFactors(farm.zones)
  const score = farm.farm_score
  const pct = score / 100
  const r = 52
  const circ = Math.PI * r

  async function regenerate() {
    setGenerating(true)
    try {
      const { report: rpt } = await api.generateReport(FARM_ID)
      setLiveReport(rpt)
      await refresh()
    } finally {
      setGenerating(false)
    }
  }

  if (loading && !map.zones.length) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <CircleNotch className="size-8 animate-spin text-green" />
      </div>
    )
  }

  return (
    <>
      <AppPage className="space-y-4">
        <ProfitStrip profit={profit} onRefreshPrices={refresh} />
        <div className="grid gap-4 md:grid-cols-2">
          <WeatherStrip />
          <HarvestStrip />
        </div>

        <div className="grid gap-4 lg:grid-cols-[1.35fr_1fr]">
          {aerial?.has_aerial ? (
            <BirdEyeHeatmap
              aerial={aerial}
              farm={farm}
              selectedId={activeZone?.zone_id}
              onSelect={setSelected}
            />
          ) : (
            <SplatViewer
              splat={splat}
              farm={farm}
              selectedId={activeZone?.zone_id}
              onSelect={setSelected}
            />
          )}

          <div className="space-y-4">
            <AiSummaryCard report={liveReport ?? report} loading={generating} />

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={regenerate}
                disabled={generating}
                className="rounded-full bg-forest px-4 py-2 text-sm font-semibold text-paper hover:bg-pine disabled:opacity-60"
              >
                {generating ? 'Generating…' : 'Regenerate summary'}
              </button>
              <VoiceBriefingButton text={liveReport?.ai_summary ?? report?.ai_summary ?? undefined} />
            </div>

            <div className="rounded-xl border border-[#d4dcc8] bg-white p-5">
              <p className="font-mono text-[10px] uppercase tracking-wider text-muted">
                Farm health
              </p>
              <div className="mt-2 flex items-end gap-4">
                <div className="relative">
                  <svg viewBox="0 0 140 84" className="w-32">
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
                    <span className="font-display text-3xl font-bold text-ink">{score}</span>
                  </div>
                </div>
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-warn/15 px-2.5 py-1 font-mono text-[11px] font-medium text-gold-deep">
                    <TrendDown className="size-3.5" /> priority · {profit.worst_zone_id ?? 'Z2'}
                  </span>
                </div>
              </div>
              <div className="mt-4 space-y-2">
                {(
                  [
                    ['Weed pressure', factors.weeds],
                    ['Disease', factors.disease],
                    ['Pests', factors.pests],
                    ['Humidity', factors.humidity],
                  ] as const
                ).map(([label, val]) => (
                  <div key={label}>
                    <div className="flex justify-between font-mono text-[10px] text-muted">
                      <span>{label}</span>
                      <span>{val}%</span>
                    </div>
                    <div className="mt-1 h-1 overflow-hidden rounded-full bg-forest/8">
                      <span
                        className="block h-full rounded-full bg-warn"
                        style={{ width: `${Math.min(100, val)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <ZoneDetailPanel zone={activeZone} profit={profit} />
            <HealthScoreExplainer />
          </div>
        </div>
      </AppPage>
      <AskAcreChat />
    </>
  )
}
