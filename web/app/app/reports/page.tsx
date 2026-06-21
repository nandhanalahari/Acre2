'use client'

import Link from 'next/link'
import { useState } from 'react'
import { Download, CircleNotch, Sparkle } from '@phosphor-icons/react/ssr'
import { useFarm } from '@/lib/farm-provider'
import { mapToSnapshot } from '@/lib/use-farm-data'
import { api, FARM_ID } from '@/lib/api'
import { VoiceBriefingButton } from '@/components/app/voice-briefing-button'
import { ProfitStrip } from '@/components/app/profit-strip'

export default function ReportsPage() {
  const { map, profit, report, treatments, refresh } = useFarm()
  const farm = mapToSnapshot(map)
  const [liveReport, setLiveReport] = useState(report)
  const [generating, setGenerating] = useState(false)

  async function handleGenerate() {
    setGenerating(true)
    try {
      const { report: rpt } = await api.generateReport(FARM_ID)
      setLiveReport(rpt)
      await refresh()
    } finally {
      setGenerating(false)
    }
  }

  const reportData = liveReport ?? report

  function handleExport() {
    if (!reportData) return
    const lines = [
      `Acre Farm Report — ${farm.farm_name}`,
      `Period: ${reportData.period}`,
      `Health score: ${reportData.health_score}`,
      `Generated: ${new Date(reportData.generated_at).toLocaleString()}`,
      '',
      reportData.ai_summary,
      '',
      'Priority zones: ' + (reportData.priority_zones?.join(', ') ?? ''),
      '',
      'Estimated gain if treated: $' + (profit.estimated_gain_if_treated?.toFixed(0) ?? '0'),
      '',
      'Treatments:',
      ...treatments.map(
        (t) =>
          `  ${t.zone_id} · ${t.class_name} (${t.max_conf}) → ${t.treatment?.pesticide_name ?? '—'}`,
      ),
    ]
    const blob = new Blob([lines.join('\n')], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `acre-report-${farm.farm_id}.txt`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <ProfitStrip profit={profit} />

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={handleGenerate}
          disabled={generating}
          className="inline-flex items-center gap-2 rounded-full bg-forest px-5 py-2.5 text-sm font-semibold text-paper transition-colors hover:bg-pine disabled:opacity-60"
        >
          {generating ? (
            <CircleNotch className="size-4 animate-spin" />
          ) : (
            <Sparkle className="size-4" />
          )}
          {generating ? 'Generating…' : 'Generate report'}
        </button>
        <button
          type="button"
          onClick={handleExport}
          className="inline-flex items-center gap-2 rounded-full border border-[#d4dcc8] bg-white px-5 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-[#f4f6ef]"
        >
          <Download className="size-4" />
          Export .txt
        </button>
        <VoiceBriefingButton text={reportData?.ai_summary} />
        <span className="font-mono text-[10px] text-muted">
          Gemini summary · Redis RAG context
        </span>
      </div>

      {reportData && (
        <article className="overflow-hidden rounded-xl border border-[#d4dcc8] bg-white">
          <div className="border-b border-[#d4dcc8] bg-[#f4f6ef] px-5 py-4">
            <p className="font-mono text-[10px] uppercase tracking-wider text-muted">
              {reportData.period}
            </p>
            <h2 className="mt-1 font-display text-2xl font-semibold text-ink">
              {farm.farm_name} — field report
            </h2>
            <p className="mt-1 font-mono text-[10px] text-muted">
              Generated {new Date(reportData.generated_at).toLocaleString()} · score{' '}
              {reportData.health_score}
            </p>
          </div>

          <div className="space-y-5 p-5">
            <section>
              <h3 className="font-mono text-[10px] uppercase tracking-wider text-green">
                AI summary
              </h3>
              <p className="mt-2 text-[15px] leading-relaxed text-ink">{reportData.ai_summary}</p>
            </section>

            <section>
              <h3 className="font-mono text-[10px] uppercase tracking-wider text-muted">
                Priority zones
              </h3>
              <div className="mt-2 flex flex-wrap gap-2">
                {(reportData.priority_zones ?? []).map((z) => (
                  <span
                    key={z}
                    className="rounded-full bg-warn/15 px-3 py-1 font-mono text-[11px] font-semibold text-gold-deep"
                  >
                    {z}
                  </span>
                ))}
              </div>
            </section>

            <section>
              <h3 className="font-mono text-[10px] uppercase tracking-wider text-muted">
                Recommended treatments
              </h3>
              <ul className="mt-2 space-y-2">
                {treatments.map((t) => (
                  <li
                    key={t.zone_id + t.class_name}
                    className="rounded-lg border border-[#e8ede0] bg-[#fafbf7] px-4 py-3 text-[13px]"
                  >
                    <span className="font-mono font-semibold text-ink">{t.zone_id}</span>
                    <span className="text-muted"> · {t.class_name} </span>
                    <span className="font-mono text-[11px] text-muted">
                      ({t.max_conf.toFixed(2)})
                    </span>
                    <p className="mt-1 text-muted">{t.treatment?.pesticide_name ?? '—'}</p>
                    <p className="font-mono text-[10px] text-green">
                      Organic: {t.treatment?.organic_alternative ?? '—'}
                    </p>
                  </li>
                ))}
              </ul>
            </section>

            <section className="rounded-lg border border-dashed border-[#d4dcc8] bg-[#f7f9f3] px-4 py-3">
              <p className="font-mono text-[10px] text-muted">
                Check{' '}
                <Link href="/app/weather" className="text-green hover:underline">
                  Weather watch
                </Link>{' '}
                for spray windows before treating priority zones.
              </p>
            </section>
          </div>
        </article>
      )}
    </div>
  )
}
