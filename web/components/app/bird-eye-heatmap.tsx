'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { CircleNotch, MapTrifold } from '@phosphor-icons/react/ssr'
import { cn } from '@/lib/utils'
import { colorStyles, type FarmSnapshot, type FarmZone } from '@/lib/farm-data'
import type { AerialView, HeatmapLayer } from '@/lib/api'

const LAYERS: { id: HeatmapLayer; label: string; color: string }[] = [
  { id: 'weeds', label: 'Weed pressure', color: '#f4a522' },
  { id: 'disease', label: 'Disease', color: '#ef4444' },
  { id: 'pests', label: 'Pests', color: '#a855f7' },
  { id: 'humidity', label: 'Humidity', color: '#4b8ef0' },
]

const API_BASE = process.env.NEXT_PUBLIC_ACRE_API ?? 'http://localhost:8000'

type Props = {
  aerial: AerialView | null
  farm: FarmSnapshot
  selectedId?: string | null
  onSelect?: (zone: FarmZone) => void
  loading?: boolean
  className?: string
}

export function BirdEyeHeatmap({
  aerial,
  farm,
  selectedId,
  onSelect,
  loading,
  className,
}: Props) {
  const [layer, setLayer] = useState<HeatmapLayer>('weeds')
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const drawHeatmap = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas || !aerial?.heatmap) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const dpr = window.devicePixelRatio || 1
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    canvas.width = w * dpr
    canvas.height = h * dpr
    ctx.scale(dpr, dpr)
    ctx.clearRect(0, 0, w, h)

    const grid = aerial.heatmap.layers[layer]
    if (!grid) return

    const { cols, rows } = aerial.heatmap
    const cellW = w / cols
    const cellH = h / rows
    const layerColor = LAYERS.find((l) => l.id === layer)?.color ?? '#f4a522'

    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const v = grid[row][col]
        if (v < 0.04) continue
        const r = parseInt(layerColor.slice(1, 3), 16)
        const g = parseInt(layerColor.slice(3, 5), 16)
        const b = parseInt(layerColor.slice(5, 7), 16)
        ctx.fillStyle = `rgba(${r},${g},${b},${v * 0.55})`
        ctx.fillRect(col * cellW, row * cellH, cellW + 1, cellH + 1)
      }
    }
  }, [aerial, layer])

  useEffect(() => {
    drawHeatmap()
    const ro = new ResizeObserver(drawHeatmap)
    if (canvasRef.current) ro.observe(canvasRef.current)
    return () => ro.disconnect()
  }, [drawHeatmap])

  const imageSrc = aerial?.aerial_image_url
    ? `${API_BASE}${aerial.aerial_image_url}`
    : null

  return (
    <div
      className={cn(
        'overflow-hidden rounded-2xl border border-line bg-[#2a2a2a] card-soft',
        className,
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#1a1a1a] px-4 py-2.5">
        <span className="flex items-center gap-2 font-mono text-[11px] text-white/80">
          <MapTrifold className="size-4 text-green" weight="duotone" />
          Bird&apos;s eye · {aerial?.model ?? 'awaiting upload'}
        </span>
        <div className="flex gap-1">
          {LAYERS.map((l) => (
            <button
              key={l.id}
              type="button"
              onClick={() => setLayer(l.id)}
              className={cn(
                'rounded-full px-2.5 py-1 font-mono text-[9px] font-semibold uppercase tracking-wide transition-colors',
                layer === l.id
                  ? 'bg-green text-paper'
                  : 'bg-white/10 text-white/60 hover:bg-white/15',
              )}
            >
              {l.label}
            </button>
          ))}
        </div>
      </div>

      <div className="relative aspect-[16/10] w-full min-h-[360px] bg-[#3a3a3a]">
        {loading && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/50">
            <CircleNotch className="size-10 animate-spin text-green" />
          </div>
        )}

        {imageSrc ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={imageSrc}
            alt="Bird's eye farm view"
            className="absolute inset-0 h-full w-full object-cover"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-[#4a6741] via-[#3d5236] to-[#2a3d1a]" />
        )}

        <canvas ref={canvasRef} className="absolute inset-0 h-full w-full mix-blend-multiply" />

        {/* Faded zone overlays */}
        <svg className="absolute inset-0 h-full w-full" viewBox="0 0 1 1" preserveAspectRatio="none">
          {farm.zones.map((zone) => {
            const styles = colorStyles(zone.color)
            const x = zone.map_x - zone.map_w / 2
            const y = zone.map_y - zone.map_h / 2
            const selected = selectedId === zone.zone_id
            const zf = aerial?.zone_factors?.find((z) => z.zone_id === zone.zone_id)
            const pressure =
              layer === 'weeds'
                ? (zf?.weed_pressure ?? zone.factors.weeds)
                : layer === 'disease'
                  ? (zf?.disease_pressure ?? zone.factors.disease)
                  : layer === 'pests'
                    ? (zf?.pest_pressure ?? zone.factors.pests)
                    : (zf?.humidity_pressure ?? zone.factors.humidity)

            return (
              <g key={zone.zone_id} style={{ cursor: 'pointer' }} onClick={() => onSelect?.(zone)}>
                <rect
                  x={x}
                  y={y}
                  width={zone.map_w}
                  height={zone.map_h}
                  fill={styles.fill.replace('0.32', '0.18').replace('0.28', '0.15').replace('0.25', '0.12')}
                  stroke={selected ? 'rgba(255,255,255,0.9)' : styles.stroke.replace('0.95', '0.35')}
                  strokeWidth={selected ? 0.004 : 0.002}
                  rx={0.012}
                />
                <text
                  x={x + 0.012}
                  y={y + 0.028}
                  fill="rgba(255,255,255,0.85)"
                  fontSize={0.022}
                  fontFamily="ui-monospace, monospace"
                  fontWeight="700"
                >
                  {zone.zone_id} · {pressure}%
                </text>
              </g>
            )
          })}
        </svg>

        {/* Detection markers — FarmOS style */}
        {aerial?.markers.map((m, i) => (
          <div
            key={`${m.map_x}-${m.map_y}-${i}`}
            className="absolute z-20 -translate-x-1/2 -translate-y-1/2"
            style={{ left: `${m.map_x * 100}%`, top: `${m.map_y * 100}%` }}
          >
            <span className="relative flex size-4 items-center justify-center">
              <span className="absolute size-4 animate-ping rounded-full bg-green/40" />
              <span className="relative size-3 rounded-full border-2 border-green bg-green/80 shadow-lg shadow-green/30" />
            </span>
            <span className="mt-1 block whitespace-nowrap rounded-md bg-black/85 px-2 py-0.5 font-mono text-[10px] font-bold tracking-wide text-green shadow-lg">
              {m.label}
            </span>
          </div>
        ))}

        {!aerial?.has_aerial && !loading && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/40 p-6 text-center">
            <p className="font-display text-lg font-semibold text-white">Upload a bird&apos;s eye view</p>
            <p className="mt-1 max-w-sm text-[13px] text-white/70">
              Drone or satellite photo → AI heatmap for weeds, disease, pests & humidity
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
