'use client'

import { Info } from '@phosphor-icons/react/ssr'
import { AppCard } from '@/components/app/app-card'

export function HealthScoreExplainer() {
  return (
    <AppCard className="border-green/20 bg-green/[0.03]">
      <div className="flex gap-3">
        <Info className="size-5 shrink-0 text-green" weight="duotone" />
        <div className="text-[13px] leading-relaxed text-muted">
          <p className="font-display font-semibold text-ink">How health scores work</p>
          <p className="mt-1">
            Each zone gets a <strong className="text-ink">0–100 score</strong> from your bird&apos;s eye
            analysis + field photos. We measure four pressures (0–100 each):
          </p>
          <ul className="mt-2 space-y-1 font-mono text-[11px]">
            <li>Weed pressure × <span className="text-green">35%</span></li>
            <li>Disease severity × <span className="text-green">30%</span></li>
            <li>Pest pressure × <span className="text-green">25%</span></li>
            <li>Humidity factor × <span className="text-green">10%</span> (from OpenWeather)</li>
          </ul>
          <p className="mt-2">
            <code className="rounded bg-paper-2 px-1.5 py-0.5 font-mono text-[10px] text-ink">
              score = 100 − weighted penalty
            </code>
            . Bird&apos;s eye upload uses Gemini vision to place weed/disease/pest clusters on the
            map — like aerial CV models in the FarmOS demo.
          </p>
        </div>
      </div>
    </AppCard>
  )
}
