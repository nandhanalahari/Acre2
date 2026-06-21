'use client'

import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import { MapPin } from '@phosphor-icons/react/ssr'
import { cn } from '@/lib/utils'
import {
  buildGaussianField,
  buildHeightGrid,
  fieldStats,
  heightToTerrainColor,
  sampleField,
  splatFillColor,
  type GaussianSplat,
} from '@/lib/gaussian-map'
import { colorStyles, type FarmSnapshot, type FarmZone } from '@/lib/farm-data'

type MapProps = {
  farm: FarmSnapshot
  selectedId?: string | null
  onSelect?: (zone: FarmZone) => void
  className?: string
}

function useGaussianField(farm: FarmSnapshot) {
  return useMemo(() => {
    const splats = buildGaussianField(farm)
    const stats = fieldStats(splats)
    const grid = buildHeightGrid(splats, 64, 40)
    return { splats, stats, grid }
  }, [farm])
}

/** 2D Gaussian heatmap — each plant is a radial splat; field = sum of Gaussians. */
export function GaussianFieldMap2D({
  farm,
  selectedId,
  onSelect,
  className,
}: MapProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const { splats, stats } = useGaussianField(farm)
  const [hover, setHover] = useState<{ x: number; y: number; sample: ReturnType<typeof sampleField> } | null>(null)

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const dpr = window.devicePixelRatio || 1
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    canvas.width = w * dpr
    canvas.height = h * dpr
    ctx.scale(dpr, dpr)

    // Field bed
    const grad = ctx.createLinearGradient(0, 0, w, h)
    grad.addColorStop(0, '#1a2e12')
    grad.addColorStop(1, '#0f1a0a')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, w, h)

    // Row guides
    ctx.strokeStyle = 'rgba(159,224,179,0.08)'
    ctx.lineWidth = 1
    ;[0.15, 0.45, 0.75].forEach((fy) => {
      ctx.beginPath()
      ctx.moveTo(24, h * fy)
      ctx.lineTo(w - 24, h * fy)
      ctx.stroke()
    })

    // Accumulate splats (plants first, zone anchors soften edges)
    const plantSplats = splats.filter((s) => !s.is_zone)
    const zoneSplats = splats.filter((s) => s.is_zone)

    for (const s of [...zoneSplats, ...plantSplats]) {
      drawSplat(ctx, s, w, h, selectedId === s.zone_id)
    }

    // ArUco zone outlines
    ctx.lineWidth = 1.5
    for (const zone of farm.zones) {
      const zx = (zone.map_x - zone.map_w / 2) * w
      const zy = (zone.map_y - zone.map_h / 2) * h
      const zw = zone.map_w * w
      const zh = zone.map_h * h
      const styles = colorStyles(zone.color)
      ctx.strokeStyle =
        selectedId === zone.zone_id ? 'rgba(255,255,255,0.9)' : styles.stroke.replace('0.95', '0.45')
      ctx.setLineDash(selectedId === zone.zone_id ? [] : [6, 4])
      ctx.strokeRect(zx, zy, zw, zh)
      ctx.setLineDash([])

      ctx.fillStyle = 'rgba(255,255,255,0.85)'
      ctx.font = '600 11px ui-monospace, monospace'
      ctx.fillText(zone.zone_id, zx + 8, zy + 16)
    }
  }, [farm.zones, selectedId, splats])

  useEffect(() => {
    draw()
    const ro = new ResizeObserver(draw)
    if (canvasRef.current) ro.observe(canvasRef.current)
    return () => ro.disconnect()
  }, [draw])

  function handlePointer(e: React.PointerEvent<HTMLCanvasElement>) {
    const rect = e.currentTarget.getBoundingClientRect()
    const nx = (e.clientX - rect.left) / rect.width
    const ny = (e.clientY - rect.top) / rect.height
    const sample = sampleField(splats, nx, ny)
    setHover({ x: nx, y: ny, sample })

    if (sample.dominant_zone && onSelect) {
      const zone = farm.zones.find((z) => z.zone_id === sample.dominant_zone)
      if (zone) onSelect(zone)
    }
  }

  return (
    <div className={cn('overflow-hidden rounded-xl border border-[#d4dcc8] bg-white', className)}>
      <div className="flex items-center justify-between border-b border-[#d4dcc8] px-4 py-2.5">
        <span className="flex items-center gap-1.5 font-mono text-[11px] text-muted">
          <MapPin className="size-3.5 text-green" />
          Gaussian field · {farm.farm_id}
        </span>
        <span className="font-mono text-[10px] text-muted">
          {stats.plant_count} plants · {stats.zone_count} zones
        </span>
      </div>

      <div className="relative aspect-[1000/620] w-full bg-[#1a2e12]">
        <canvas
          ref={canvasRef}
          className="absolute inset-0 h-full w-full cursor-crosshair"
          onPointerMove={handlePointer}
          onPointerLeave={() => setHover(null)}
          aria-label="Gaussian plant health field map"
        />
        {hover && (
          <div
            className="pointer-events-none absolute rounded-md border border-white/20 bg-forest/90 px-2 py-1 font-mono text-[10px] text-paper shadow-lg backdrop-blur-sm"
            style={{
              left: `${hover.x * 100}%`,
              top: `${hover.y * 100}%`,
              transform: 'translate(-50%, -120%)',
            }}
          >
            {hover.sample.dominant_zone ?? '—'} · h {(hover.sample.height * 100).toFixed(0)}%
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-4 border-t border-[#d4dcc8] px-4 py-2.5 font-mono text-[10px] text-muted">
        <span>Splat σ per crop · click to select zone</span>
        <span className="ml-auto flex items-center gap-1">
          <span className="inline-block h-2 w-8 rounded-sm bg-gradient-to-r from-[#ef4444] via-[#f4a522] to-[#22c55e]" />
          low → high health
        </span>
      </div>
    </div>
  )
}

function drawSplat(
  ctx: CanvasRenderingContext2D,
  s: GaussianSplat,
  w: number,
  h: number,
  selected: boolean,
) {
  const cx = s.x * w
  const cy = s.y * h
  const radius = s.sigma * Math.max(w, h) * (s.is_zone ? 3.2 : 2.8)
  const peakAlpha = s.is_zone ? 0.22 : selected ? 0.75 : 0.55

  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius)
  g.addColorStop(0, splatFillColor(s.color, peakAlpha * s.weight))
  g.addColorStop(0.45, splatFillColor(s.color, peakAlpha * 0.45))
  g.addColorStop(1, splatFillColor(s.color, 0))

  ctx.globalCompositeOperation = 'lighter'
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.arc(cx, cy, radius, 0, Math.PI * 2)
  ctx.fill()
  ctx.globalCompositeOperation = 'source-over'
}

/** 3D isometric terrain meshed from the Gaussian height grid. */
export function GaussianTerrain3D({
  farm,
  selectedId,
  onSelect,
  className,
}: MapProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const { splats, grid } = useGaussianField(farm)

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const dpr = window.devicePixelRatio || 1
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    canvas.width = w * dpr
    canvas.height = h * dpr
    ctx.scale(dpr, dpr)

    // Sky / horizon
    const sky = ctx.createLinearGradient(0, 0, 0, h)
    sky.addColorStop(0, '#c8dcc0')
    sky.addColorStop(0.55, '#87a878')
    sky.addColorStop(1, '#4a6741')
    ctx.fillStyle = sky
    ctx.fillRect(0, 0, w, h)

    const { cols, rows, heights, zones } = grid
    const tileW = 14
    const tileH = 7
    const heightScale = 72
    const originX = w / 2
    const originY = h * 0.72

    type Face = {
      depth: number
      pts: [number, number][]
      color: string
      zoneId: string
      col: number
      row: number
    }

    const faces: Face[] = []

    for (let row = 0; row < rows - 1; row++) {
      for (let col = 0; col < cols - 1; col++) {
        const i00 = row * cols + col
        const i10 = row * cols + col + 1
        const i01 = (row + 1) * cols + col
        const i11 = (row + 1) * cols + col + 1

        const h00 = heights[i00] * heightScale
        const h10 = heights[i10] * heightScale
        const h01 = heights[i01] * heightScale
        const h11 = heights[i11] * heightScale

        const avgH = (heights[i00] + heights[i10] + heights[i01] + heights[i11]) / 4
        const zoneId = zones[i01] || zones[i00]

        const p00 = iso(col, row, h00, tileW, tileH, originX, originY)
        const p10 = iso(col + 1, row, h10, tileW, tileH, originX, originY)
        const p01 = iso(col, row + 1, h01, tileW, tileH, originX, originY)
        const p11 = iso(col + 1, row + 1, h11, tileW, tileH, originX, originY)

        const baseColor = heightToTerrainColor(avgH)
        const selected = zoneId === selectedId
        const topColor = selected ? lighten(baseColor, 0.22) : baseColor
        const sideColor = darken(baseColor, 0.28)

        faces.push({
          depth: col + row + avgH * 0.01,
          pts: [p00, p10, p11, p01],
          color: topColor,
          zoneId,
          col,
          row,
        })

        // South-facing side wall
        if (h01 > 2 || h11 > 2) {
          const sh = Math.min(h01, h11)
          faces.push({
            depth: col + row + 0.01,
            pts: [p01, p11, [p11[0], p11[1] + sh * 0.15], [p01[0], p01[1] + sh * 0.15]],
            color: sideColor,
            zoneId,
            col,
            row,
          })
        }
      }
    }

    faces.sort((a, b) => a.depth - b.depth)

    for (const f of faces) {
      ctx.beginPath()
      ctx.moveTo(f.pts[0][0], f.pts[0][1])
      for (let i = 1; i < f.pts.length; i++) ctx.lineTo(f.pts[i][0], f.pts[i][1])
      ctx.closePath()
      ctx.fillStyle = f.color
      ctx.fill()
      ctx.strokeStyle = 'rgba(0,0,0,0.06)'
      ctx.lineWidth = 0.5
      ctx.stroke()
    }

    // Plant markers on peaks within selected zone
    if (selectedId) {
      const zonePlants = splats.filter((s) => s.zone_id === selectedId && !s.is_zone)
      for (const p of zonePlants) {
        const col = Math.floor(p.x * (cols - 1))
        const row = Math.floor(p.y * (rows - 1))
        const hi = grid.heights[row * cols + col] * heightScale
        const [px, py] = iso(col + 0.5, row + 0.5, hi + 4, tileW, tileH, originX, originY)
        ctx.beginPath()
        ctx.arc(px, py - 6, 3, 0, Math.PI * 2)
        ctx.fillStyle = '#f5f4ec'
        ctx.fill()
        ctx.strokeStyle = colorStyles(p.color).stroke
        ctx.lineWidth = 1.5
        ctx.stroke()
      }
    }
  }, [grid, selectedId, splats])

  useEffect(() => {
    draw()
    const ro = new ResizeObserver(draw)
    if (canvasRef.current) ro.observe(canvasRef.current)
    return () => ro.disconnect()
  }, [draw])

  function handleClick(e: React.MouseEvent<HTMLCanvasElement>) {
    const rect = e.currentTarget.getBoundingClientRect()
    const nx = (e.clientX - rect.left) / rect.width
    const ny = (e.clientY - rect.top) / rect.height
    const sample = sampleField(splats, nx, ny)
    if (sample.dominant_zone && onSelect) {
      const zone = farm.zones.find((z) => z.zone_id === sample.dominant_zone)
      if (zone) onSelect(zone)
    }
  }

  return (
    <div className={cn('overflow-hidden rounded-xl border border-[#d4dcc8] bg-white', className)}>
      <div className="flex items-center justify-between border-b border-[#d4dcc8] px-4 py-2.5">
        <span className="font-mono text-[11px] text-muted">Gaussian terrain · 3D height field</span>
        <span className="font-mono text-[10px] text-muted">
          {grid.cols}×{grid.rows} mesh · elevation = Σ Gaussians
        </span>
      </div>

      <div className="relative w-full bg-[#87a878]" style={{ minHeight: 420 }}>
        <canvas
          ref={canvasRef}
          className="h-full min-h-[420px] w-full cursor-pointer"
          onClick={handleClick}
          aria-label="3D Gaussian terrain map of plant health"
        />
      </div>
    </div>
  )
}

/** Plant layout schematic for the selected zone — shows individual splat positions. */
export function ZonePlantDesign({
  zone,
  splats,
  className,
}: {
  zone: FarmZone | null
  splats: GaussianSplat[]
  className?: string
}) {
  const uid = useId().replace(/:/g, '')

  if (!zone) {
    return (
      <div className={cn('rounded-xl border border-dashed border-[#d4dcc8] bg-[#f7f9f3] p-4 text-center', className)}>
        <p className="font-mono text-[11px] text-muted">Select a zone to view plant splat layout</p>
      </div>
    )
  }

  const plants = splats.filter((s) => s.zone_id === zone.zone_id && !s.is_zone)
  const { left, top, w, h } = {
    left: zone.map_x - zone.map_w / 2,
    top: zone.map_y - zone.map_h / 2,
    w: zone.map_w,
    h: zone.map_h,
  }
  const vb = 200

  return (
    <div className={cn('rounded-xl border border-[#d4dcc8] bg-white p-4', className)}>
      <p className="font-mono text-[10px] uppercase tracking-wider text-muted">Plant design · {zone.zone_id}</p>
      <p className="mt-0.5 text-[13px] capitalize text-ink">{zone.crop_type} · {plants.length} splats</p>

      <svg viewBox={`0 0 ${vb} ${vb * (h / w)}`} className="mt-3 w-full rounded-lg bg-[#152510]">
        <defs>
          {plants.map((p) => {
            const cx = ((p.x - left) / w) * vb
            const cy = ((p.y - top) / h) * vb * (h / w)
            const r = p.sigma * vb * 4
            return (
              <radialGradient key={`${uid}-${p.id}`} id={`${uid}-${p.id}`} cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor={splatFillColor(p.color, 0.85)} />
                <stop offset="100%" stopColor={splatFillColor(p.color, 0)} />
              </radialGradient>
            )
          })}
        </defs>

        <rect width={vb} height={vb * (h / w)} fill="#152510" rx={8} />
        <rect
          x={2}
          y={2}
          width={vb - 4}
          height={vb * (h / w) - 4}
          fill="none"
          stroke={colorStyles(zone.color).stroke}
          strokeWidth={2}
          strokeDasharray="4 3"
          rx={6}
        />

        {plants.map((p) => {
          const cx = ((p.x - left) / w) * vb
          const cy = ((p.y - top) / h) * vb * (h / w)
          const r = p.sigma * vb * 4
          return (
            <circle
              key={p.id}
              cx={cx}
              cy={cy}
              r={r}
              fill={`url(#${uid}-${p.id})`}
            />
          )
        })}
      </svg>

      <p className="mt-2 font-mono text-[10px] leading-relaxed text-muted">
        Each circle is a plant Gaussian (σ={((plants[0]?.sigma ?? 0) * 1000).toFixed(0)}‰ field).
        Overlapping splats sum into the field heatmap and 3D terrain.
      </p>
    </div>
  )
}

function iso(
  col: number,
  row: number,
  z: number,
  tileW: number,
  tileH: number,
  ox: number,
  oy: number,
): [number, number] {
  const x = ox + (col - row) * (tileW / 2)
  const y = oy + (col + row) * (tileH / 2) - z
  return [x, y]
}

function hexToRgb(hex: string) {
  return {
    r: parseInt(hex.slice(1, 3), 16),
    g: parseInt(hex.slice(3, 5), 16),
    b: parseInt(hex.slice(5, 7), 16),
  }
}

function lighten(hex: string, amt: number) {
  const { r, g, b } = hexToRgb(hex)
  return `rgb(${Math.min(255, r + amt * 255)},${Math.min(255, g + amt * 255)},${Math.min(255, b + amt * 255)})`
}

function darken(hex: string, amt: number) {
  const { r, g, b } = hexToRgb(hex)
  return `rgb(${Math.max(0, r * (1 - amt))},${Math.max(0, g * (1 - amt))},${Math.max(0, b * (1 - amt))})`
}

export { buildGaussianField, type GaussianSplat }
