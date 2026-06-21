'use client'

import type { Report } from '@/lib/api'

export function AiSummaryCard({
  report,
  loading,
}: {
  report: Report
  loading?: boolean
}) {
  const summary =
    report?.ai_summary ??
    'Connect the Acre API to generate a live Gemini summary of farm health and profitability.'

  return (
    <div className="relative overflow-hidden rounded-xl border border-green/20 bg-gradient-to-br from-[#0f3d27] to-[#05150d] p-5 text-paper">
      <p className="font-mono text-[10px] uppercase tracking-wider text-leaf-soft">
        Acre AI summary
      </p>
      {loading ? (
        <div className="mt-3 space-y-2">
          <div className="h-4 w-full animate-pulse rounded bg-white/10" />
          <div className="h-4 w-5/6 animate-pulse rounded bg-white/10" />
          <div className="h-4 w-4/6 animate-pulse rounded bg-white/10" />
        </div>
      ) : (
        <p className="mt-3 text-[15px] leading-relaxed text-paper/90">{summary}</p>
      )}
      {report?.health_score != null && (
        <div className="mt-4 flex flex-wrap gap-3">
          <Stat label="Health score" value={String(report.health_score)} />
          {report.estimated_gain_if_treated != null && (
            <Stat label="Treat gain" value={`$${report.estimated_gain_if_treated.toFixed(0)}`} />
          )}
          {report.lowest_profit_zone && (
            <Stat label="Priority zone" value={report.lowest_profit_zone} />
          )}
        </div>
      )}
    </div>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-white/10 bg-white/5 px-3 py-2">
      <p className="font-mono text-[9px] uppercase tracking-wider text-paper/50">{label}</p>
      <p className="font-display text-lg font-semibold text-paper">{value}</p>
    </div>
  )
}
