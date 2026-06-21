'use client'

import { useCallback, useEffect, useState } from 'react'
import {
  Cloud,
  CloudRain,
  CloudSun,
  Drop,
  Sun,
  Wind,
  CircleNotch,
  ArrowsClockwise,
} from '@phosphor-icons/react/ssr'
import { api, FARM_ID, type WeatherData } from '@/lib/api'

export default function WeatherPage() {
  const [weather, setWeather] = useState<WeatherData | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  const load = useCallback(async (refresh = false) => {
    if (refresh) setRefreshing(true)
    else setLoading(true)
    try {
      const data = await api.weather(FARM_ID, refresh)
      setWeather(data)
    } catch {
      setWeather(null)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    load(true)
  }, [load])

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <CircleNotch className="size-8 animate-spin text-green" />
      </div>
    )
  }

  if (!weather) {
    return (
      <div className="mx-auto max-w-lg rounded-xl border border-[#d4dcc8] bg-white p-8 text-center">
        <p className="text-muted">Could not load weather. Start the backend on :8000.</p>
        <button
          type="button"
          onClick={() => load(true)}
          className="mt-4 rounded-full bg-forest px-4 py-2 text-sm font-semibold text-paper"
        >
          Retry
        </button>
      </div>
    )
  }

  const tempF =
    weather.temperature_c != null ? Math.round(weather.temperature_c * 9 / 5 + 32) : '—'
  const forecast = weather.forecast ?? []

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex items-center justify-between">
        <p className="font-mono text-[10px] text-muted">
          Live data · {weather.source} · {weather.location}
        </p>
        <button
          type="button"
          onClick={() => load(true)}
          disabled={refreshing}
          className="inline-flex items-center gap-1.5 rounded-full border border-[#d4dcc8] px-3 py-1.5 font-mono text-[10px] text-green hover:bg-green/5 disabled:opacity-50"
        >
          <ArrowsClockwise className={`size-3 ${refreshing ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-[1fr_1.4fr]">
        <div className="rounded-xl border border-[#d4dcc8] bg-white p-5">
          <p className="font-mono text-[10px] uppercase tracking-wider text-muted">
            Current conditions · OpenWeather
          </p>
          <p className="mt-4 font-display text-5xl font-bold text-ink">{tempF}°F</p>
          <p className="mt-1 capitalize text-[14px] text-muted">
            {weather.description || weather.condition}
          </p>

          <div className="mt-5 grid grid-cols-2 gap-3">
            <Metric icon={Drop} label="Humidity" value={`${weather.humidity_pct ?? '—'}%`} />
            <Metric icon={Wind} label="Wind" value={`${weather.wind_mph ?? 0} mph`} />
            <Metric icon={CloudRain} label="Precip" value={`${weather.precipitation_mm ?? 0} mm`} />
            <Metric icon={Sun} label="Spray window" value={weather.spray_window.status} />
          </div>
          {weather.recorded_at && (
            <p className="mt-4 font-mono text-[10px] text-muted">
              Updated {new Date(weather.recorded_at).toLocaleString()}
            </p>
          )}
        </div>

        <div className="space-y-3">
          {weather.spray_window.status !== 'open' && (
            <div className="rounded-xl border border-warn/30 bg-warn/10 px-4 py-3">
              <p className="font-mono text-[10px] uppercase tracking-wider text-gold-deep">
                Spray alert
              </p>
              <p className="mt-1 font-display text-lg font-semibold text-ink">
                {weather.spray_window.status === 'closed' ? 'Hold all sprays' : 'Marginal conditions'}
              </p>
              <p className="mt-1 text-[13px] text-muted">{weather.spray_window.reason}</p>
            </div>
          )}

          <div className="rounded-xl border border-[#d4dcc8] bg-[#f7f9f3] p-4">
            <p className="font-mono text-[10px] uppercase tracking-wider text-muted">
              Field notes
            </p>
            <ul className="mt-2 space-y-2">
              {(weather.field_notes ?? []).map((note) => (
                <li key={note} className="flex gap-2 text-[13px] leading-relaxed text-muted">
                  <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-green" />
                  {note}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {forecast.length > 0 && (
        <div className="overflow-hidden rounded-xl border border-[#d4dcc8] bg-white">
          <div className="border-b border-[#d4dcc8] px-4 py-3">
            <h2 className="font-display text-lg font-semibold text-ink">5-day forecast</h2>
            <p className="font-mono text-[10px] text-muted">Spray windows for treatment scheduling</p>
          </div>
          <div className="grid divide-y divide-[#e8ede0] sm:grid-cols-5 sm:divide-x sm:divide-y-0">
            {forecast.map((day) => (
              <div key={day.date} className="p-4">
                <p className="font-mono text-[11px] font-semibold text-ink">{day.label}</p>
                <WeatherIcon condition={day.condition} />
                <p className="mt-2 font-display text-xl font-bold text-ink">
                  {day.high_c != null ? Math.round(day.high_c * 9 / 5 + 32) : '—'}°
                  <span className="text-base font-normal text-muted">
                    {' '}
                    / {day.low_c != null ? Math.round(day.low_c * 9 / 5 + 32) : '—'}°
                  </span>
                </p>
                <p className="mt-1 font-mono text-[10px] text-muted">
                  Rain {day.precip_pct}% · Wind {day.wind_mph} mph
                </p>
                <span
                  className={`mt-3 inline-block rounded-full px-2 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-wide ${
                    day.spray_ok ? 'bg-ok/15 text-green' : 'bg-alert/10 text-alert'
                  }`}
                >
                  {day.spray_ok ? 'Spray OK' : 'Hold spray'}
                </span>
                <p className="mt-1 text-[11px] leading-snug text-muted">{day.spray_note}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

function Metric({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Drop
  label: string
  value: string
}) {
  return (
    <div className="rounded-lg border border-[#e8ede0] bg-[#fafbf7] px-3 py-2">
      <div className="flex items-center gap-1.5 text-muted">
        <Icon className="size-3.5" />
        <span className="font-mono text-[10px]">{label}</span>
      </div>
      <p className="mt-1 font-display text-lg font-semibold text-ink">{value}</p>
    </div>
  )
}

function WeatherIcon({ condition }: { condition: string }) {
  const cls = 'mx-auto mt-3 size-8 text-gold-deep'
  if (condition === 'clear') return <Sun className={cls} />
  if (condition === 'rain') return <CloudRain className={cls} />
  return <CloudSun className={cls} />
}
