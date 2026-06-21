'use client'

import { useId } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { MapPin, ArrowSquareOut } from '@phosphor-icons/react/ssr'
import { cn } from '@/lib/utils'
import { IMAGES } from '@/lib/images'
import {
  colorStyles,
  type FarmZone,
  type FarmSnapshot,
} from '@/lib/farm-data'

type Props = {
  farm: FarmSnapshot
  selectedId?: string | null
  onSelect?: (zone: FarmZone) => void
  className?: string
  showPhoto?: boolean
  hideChrome?: boolean
}

export function ZoneMap2D({
  farm,
  selectedId,
  onSelect,
  className,
  showPhoto = true,
  hideChrome = false,
}: Props) {
  const uid = useId().replace(/:/g, '')
  const gridId = `field-grid-${uid}`
  const bgId = `field-bg-${uid}`
  const vbW = 1000
  const vbH = 620

  return (
    <div className={cn('overflow-hidden rounded-xl border border-[#d4dcc8] bg-white', className)}>
      {!hideChrome && (
        <div className="flex items-center justify-between border-b border-[#d4dcc8] px-4 py-2.5">
          <span className="flex items-center gap-1.5 font-mono text-[11px] text-muted">
            <MapPin className="size-3.5 text-green" />
            {farm.farm_id} · zone map
          </span>
          <span className="font-mono text-[10px] text-muted">
            {farm.zones.length} zones · ArUco
          </span>
        </div>
      )}

      <div className="relative aspect-[1000/620] w-full bg-[#1a2e12]">
        {showPhoto && (
          <Image
            src={IMAGES.heroBg}
            alt=""
            fill
            className="object-cover saturate-[0.75] opacity-90"
            sizes="(max-width: 768px) 100vw, 800px"
          />
        )}
        <svg
          viewBox={`0 0 ${vbW} ${vbH}`}
          className="absolute inset-0 h-full w-full"
          role="img"
          aria-label="Farm zone health map"
        >
          <defs>
            <pattern id={gridId} width="40" height="40" patternUnits="userSpaceOnUse">
              <path
                d="M 40 0 L 0 0 0 40"
                fill="none"
                stroke="rgba(255,255,255,0.06)"
                strokeWidth="1"
              />
            </pattern>
            <linearGradient id={bgId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="rgba(36,56,24,0.55)" />
              <stop offset="100%" stopColor="rgba(21,37,16,0.65)" />
            </linearGradient>
          </defs>

          {!showPhoto && (
            <>
              <rect width={vbW} height={vbH} fill="#152510" />
              <rect width={vbW} height={vbH} fill={`url(#${gridId})`} />
            </>
          )}
          {showPhoto && <rect width={vbW} height={vbH} fill={`url(#${bgId})`} />}

          {[0.15, 0.45, 0.75].map((y) => (
            <line
              key={y}
              x1={40}
              y1={vbH * y}
              x2={vbW - 40}
              y2={vbH * y}
              stroke="rgba(159,224,179,0.15)"
              strokeWidth="1"
              strokeDasharray="8 6"
            />
          ))}

          {farm.zones.map((zone) => {
            const x = zone.map_x * vbW - (zone.map_w * vbW) / 2
            const y = zone.map_y * vbH - (zone.map_h * vbH) / 2
            const w = zone.map_w * vbW
            const h = zone.map_h * vbH
            const styles = colorStyles(zone.color)
            const selected = selectedId === zone.zone_id

            return (
              <g key={zone.zone_id} style={{ cursor: 'pointer' }} onClick={() => onSelect?.(zone)}>
                <rect
                  x={x}
                  y={y}
                  width={w}
                  height={h}
                  rx={10}
                  fill={styles.fill}
                  stroke={styles.stroke}
                  strokeWidth={selected ? 4 : 2.5}
                />
                {zone.flagged && (
                  <circle
                    cx={x + w - 8}
                    cy={y + 8}
                    r={10}
                    fill="#f05252"
                    stroke="#fff"
                    strokeWidth={2}
                  />
                )}
                <text x={x + 14} y={y + 28} fill="white" fontSize={16} fontWeight={700}>
                  {zone.zone_id}
                </text>
                <text x={x + 14} y={y + h - 36} fill="rgba(255,255,255,0.9)" fontSize={13}>
                  {zone.crop_type}
                </text>
                <text x={x + 14} y={y + h - 12} fill="white" fontSize={28} fontWeight={700}>
                  {zone.score ?? '—'}
                </text>
              </g>
            )
          })}
        </svg>
      </div>

      {!hideChrome && (
        <div className="flex flex-wrap items-center gap-4 border-t border-[#d4dcc8] px-4 py-2.5 font-mono text-[10px] text-muted">
          <Legend color="#22c55e" label="≥80 healthy" />
          <Legend color="#f4a522" label="50–79 watch" />
          <Legend color="#ef4444" label="<50 act now" />
        </div>
      )}
    </div>
  )
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className="inline-block size-2.5 rounded-[3px]" style={{ background: color }} />
      {label}
    </span>
  )
}

export function ZoneMap3D({ farm, selectedId, onSelect, className }: Props) {
  const cols = 3
  const cell = 88

  return (
    <div className={cn('overflow-hidden rounded-xl border border-[#d4dcc8] bg-white', className)}>
      <div className="flex items-center justify-between border-b border-[#d4dcc8] px-4 py-2.5">
        <span className="font-mono text-[11px] text-muted">Isometric zone view</span>
        <span className="font-mono text-[10px] text-muted">block height = health score</span>
      </div>

      <div
        className="relative overflow-hidden bg-gradient-to-b from-[#87a878] to-[#4a6741] px-6 py-10"
        style={{ minHeight: 400 }}
      >
        <div
          className="mx-auto grid w-fit gap-4"
          style={{
            gridTemplateColumns: `repeat(${cols}, ${cell}px)`,
            perspective: '900px',
            perspectiveOrigin: '50% 35%',
          }}
        >
          {farm.zones.map((zone, i) => {
            const styles = colorStyles(zone.color)
            const height = Math.max(20, ((zone.score ?? 0) / 100) * 80)
            const selected = selectedId === zone.zone_id
            const row = Math.floor(i / cols)
            const col = i % cols

            return (
              <button
                key={zone.zone_id}
                type="button"
                onClick={() => onSelect?.(zone)}
                className={cn(
                  'group relative cursor-pointer border-0 bg-transparent p-0 outline-none focus-visible:ring-2 focus-visible:ring-leaf',
                  selected && 'z-10',
                )}
                style={{
                  gridColumn: col + 1,
                  gridRow: row + 1,
                  transformStyle: 'preserve-3d',
                  transform: 'rotateX(58deg) rotateZ(-45deg)',
                }}
                aria-label={`Zone ${zone.zone_id}, score ${zone.score}`}
              >
                <div
                  className="relative transition-transform duration-300 group-hover:-translate-y-1"
                  style={{ width: cell, height: cell, transformStyle: 'preserve-3d' }}
                >
                  <div
                    className="absolute inset-0 rounded-md border-2 border-white/30 shadow-lg"
                    style={{
                      background: `linear-gradient(135deg, ${styles.block} 0%, ${styles.blockDark} 100%)`,
                      transform: `translateZ(${height}px)`,
                      boxShadow: selected ? '0 0 0 3px rgba(65,216,105,0.85)' : undefined,
                    }}
                  >
                    <div className="flex h-full flex-col justify-between p-2 text-left">
                      <span className="font-mono text-[11px] font-bold text-white/95">
                        {zone.zone_id}
                      </span>
                      <div>
                        <p className="font-mono text-[9px] text-white/75">{zone.crop_type}</p>
                        <p className="font-display text-xl font-bold text-white">{zone.score}</p>
                      </div>
                    </div>
                  </div>
                  <div
                    className="absolute bottom-0 left-0 w-full rounded-b-md"
                    style={{
                      height,
                      background: styles.blockDark,
                      transform: 'rotateX(-90deg)',
                      transformOrigin: 'bottom center',
                      opacity: 0.85,
                    }}
                  />
                  <div
                    className="absolute bottom-0 right-0 h-full rounded-r-md"
                    style={{
                      width: height,
                      background: styles.blockDark,
                      transform: 'rotateY(90deg)',
                      transformOrigin: 'right center',
                      opacity: 0.7,
                    }}
                  />
                </div>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}

import type { ProfitData } from '@/lib/api'

export function ZoneDetailPanel({
  zone,
  profit,
}: {
  zone: FarmZone | null
  profit?: ProfitData
}) {
  if (!zone) {
    return (
      <div className="rounded-xl border border-dashed border-[#d4dcc8] bg-[#f7f9f3] p-6 text-center">
        <p className="font-mono text-[11px] text-muted">Click a zone on the map</p>
      </div>
    )
  }

  const styles = colorStyles(zone.color)

  return (
    <div className="rounded-xl border border-[#d4dcc8] bg-white p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <span
            className={`inline-flex rounded px-2 py-0.5 font-mono text-[11px] font-bold ${styles.badge}`}
          >
            {zone.zone_id}
          </span>
          <h3 className="mt-2 font-display text-xl font-semibold capitalize text-ink">
            {zone.crop_type}
          </h3>
          <p className="font-mono text-[10px] text-muted">
            Last scan {zone.last_scan} · {zone.scan_count} scans synced
          </p>
        </div>
        <p className="font-display text-4xl font-bold text-ink">{zone.score}</p>
      </div>

      {zone.top_issue && (
        <p className="mt-4 rounded-lg bg-alert/10 px-3 py-2 text-[13px] text-alert">
          Top issue: <span className="font-semibold">{zone.top_issue}</span>
        </p>
      )}

      <div className="mt-4 space-y-2">
        {(
          [
            ['Weed pressure', zone.factors.weeds],
            ['Disease', zone.factors.disease],
            ['Pests', zone.factors.pests],
            ['Humidity stress', zone.factors.humidity],
          ] as const
        ).map(([label, val]) => (
          <div key={label}>
            <div className="flex justify-between font-mono text-[10px] text-muted">
              <span>{label}</span>
              <span>{val}%</span>
            </div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-forest/8">
              <div
                className="h-full rounded-full bg-warn"
                style={{ width: `${Math.min(val, 100)}%` }}
              />
            </div>
          </div>
        ))}
      </div>

      {profit && zone && (
        <div className="mt-4 grid grid-cols-3 gap-2 rounded-lg border border-[#e8ede0] bg-[#fafbf7] p-3">
          {(() => {
            const zp = profit.zones.find((z) => z.zone_id === zone.zone_id)
            if (!zp) return null
            return (
              <>
                <ProfitCell label="Revenue" value={`$${zp.revenue.toFixed(0)}`} />
                <ProfitCell label="Costs" value={`$${zp.costs.toFixed(0)}`} />
                <ProfitCell label="Net profit" value={`$${zp.profit.toFixed(0)}`} highlight />
              </>
            )
          })()}
        </div>
      )}

      <Link
        href="/app/reports"
        className="mt-4 inline-flex items-center gap-1.5 text-[13px] font-medium text-green hover:text-pine"
      >
        View in report
        <ArrowSquareOut className="size-3.5" />
      </Link>
    </div>
  )
}

function ProfitCell({
  label,
  value,
  highlight,
}: {
  label: string
  value: string
  highlight?: boolean
}) {
  return (
    <div>
      <p className="font-mono text-[9px] uppercase text-muted">{label}</p>
      <p className={`font-display text-lg font-bold ${highlight ? 'text-green' : 'text-ink'}`}>
        {value}
      </p>
    </div>
  )
}

/** Compact map for health overview tab */
export function ZoneMapMini({ farm }: { farm: FarmSnapshot }) {
  return (
    <div className="overflow-hidden rounded-xl border border-[#d4dcc8] bg-white">
      <div className="flex items-center justify-between border-b border-[#d4dcc8] px-4 py-2.5">
        <span className="font-mono text-[11px] text-muted">Zone overview</span>
        <Link href="/app/maps" className="font-mono text-[10px] text-green hover:underline">
          Open full map →
        </Link>
      </div>
      <ZoneMap2D farm={farm} showPhoto={false} hideChrome className="border-0 rounded-none shadow-none" />
    </div>
  )
}
