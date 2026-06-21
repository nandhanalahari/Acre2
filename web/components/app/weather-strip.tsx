'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { CloudSun, Drop } from '@phosphor-icons/react/ssr'
import { api, FARM_ID, type WeatherData } from '@/lib/api'

export function WeatherStrip() {
  const [w, setW] = useState<WeatherData | null>(null)

  useEffect(() => {
    api.weather(FARM_ID, true).then(setW).catch(() => {})
  }, [])

  if (!w) return null

  const tempF = w.temperature_c != null ? Math.round(w.temperature_c * 9 / 5 + 32) : '—'
  const status = w.spray_window?.status ?? 'open'

  return (
    <Link
      href="/app/weather"
      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-card px-4 py-3 card-soft transition-colors hover:border-green/30"
    >
      <div className="flex items-center gap-3">
        <CloudSun className="size-5 text-gold-deep" />
        <div>
          <p className="font-mono text-[10px] uppercase tracking-wider text-muted">
            OpenWeather · Gill Tract
          </p>
          <p className="font-display text-lg font-semibold text-ink">{tempF}°F</p>
        </div>
      </div>
      <div className="flex items-center gap-4 font-mono text-[11px] text-muted">
        <span className="flex items-center gap-1">
          <Drop className="size-3.5" />
          {w.humidity_pct}%
        </span>
        <span
          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
            status === 'open' ? 'bg-ok/15 text-green' : 'bg-warn/15 text-gold-deep'
          }`}
        >
          Spray {status}
        </span>
      </div>
    </Link>
  )
}
