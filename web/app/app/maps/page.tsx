'use client'

import { Suspense, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { Cube, MapTrifold, WaveSine, CircleNotch } from '@phosphor-icons/react/ssr'
import { cn } from '@/lib/utils'
import { useFarm } from '@/lib/farm-provider'
import { mapToSnapshot } from '@/lib/use-farm-data'
import type { FarmZone } from '@/lib/farm-data'
import { buildGaussianField } from '@/lib/gaussian-map'
import {
  GaussianFieldMap2D,
  GaussianTerrain3D,
  ZonePlantDesign,
} from '@/components/app/gaussian-field-map'
import { ZoneDetailPanel, ZoneMap2D } from '@/components/app/zone-map'
import { SplatViewer } from '@/components/app/splat-viewer'

type ViewMode = 'splat' | 'zones' | 'gaussian' | 'terrain'

export default function MapsPage() {
  return (
    <Suspense fallback={<MapsSkeleton />}>
      <MapsContent />
    </Suspense>
  )
}

function MapsContent() {
  const params = useSearchParams()
  const zoneParam = params.get('zone')
  const { map, profit, splat, loading } = useFarm()
  const farm = useMemo(() => mapToSnapshot(map), [map])
  const [mode, setMode] = useState<ViewMode>('splat')
  const [selected, setSelected] = useState<FarmZone | null>(null)

  const splats = useMemo(() => buildGaussianField(farm), [farm])

  useEffect(() => {
    if (!zoneParam) return
    const match = farm.zones.find((z) => z.zone_id === zoneParam)
    if (match) setSelected(match)
  }, [zoneParam, farm.zones])

  useEffect(() => {
    if (!selected && farm.zones.length) {
      setSelected(farm.zones.find((z) => z.zone_id === profit.worst_zone_id) ?? farm.zones[0])
    }
  }, [farm.zones, profit.worst_zone_id, selected])

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <CircleNotch className="size-8 animate-spin text-green" />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-6xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-xl text-[14px] leading-relaxed text-muted">
          Gill Tract digital twin — Gaussian splat with ArUco zone overlays. Click a marker for
          health, detections, and profit.
        </p>
        <div className="flex flex-wrap rounded-lg border border-[#d4dcc8] bg-white p-1">
          <ViewToggle active={mode === 'splat'} onClick={() => setMode('splat')} icon={Cube} label="3D splat" />
          <ViewToggle active={mode === 'gaussian'} onClick={() => setMode('gaussian')} icon={WaveSine} label="Gaussian" />
          <ViewToggle active={mode === 'terrain'} onClick={() => setMode('terrain')} icon={Cube} label="Terrain" />
          <ViewToggle active={mode === 'zones'} onClick={() => setMode('zones')} icon={MapTrifold} label="ArUco" />
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        {mode === 'splat' && (
          <SplatViewer
            splat={splat}
            farm={farm}
            selectedId={selected?.zone_id}
            onSelect={setSelected}
          />
        )}
        {mode === 'zones' && (
          <ZoneMap2D farm={farm} selectedId={selected?.zone_id} onSelect={setSelected} />
        )}
        {mode === 'gaussian' && (
          <GaussianFieldMap2D farm={farm} selectedId={selected?.zone_id} onSelect={setSelected} />
        )}
        {mode === 'terrain' && (
          <GaussianTerrain3D farm={farm} selectedId={selected?.zone_id} onSelect={setSelected} />
        )}

        <div className="space-y-4">
          <ZoneDetailPanel zone={selected} profit={profit} />
          <ZonePlantDesign zone={selected} splats={splats} />
        </div>
      </div>
    </div>
  )
}

function ViewToggle({
  active,
  onClick,
  icon: Icon,
  label,
}: {
  active: boolean
  onClick: () => void
  icon: typeof MapTrifold
  label: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[12px] font-medium transition-colors',
        active ? 'bg-forest text-paper' : 'text-muted hover:text-ink',
      )}
    >
      <Icon className="size-3.5" />
      {label}
    </button>
  )
}

function MapsSkeleton() {
  return (
    <div className="mx-auto max-w-6xl animate-pulse space-y-4">
      <div className="h-10 w-2/3 rounded-lg bg-[#d4dcc8]/60" />
      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <div className="aspect-[1000/620] rounded-xl bg-[#d4dcc8]/40" />
        <div className="h-64 rounded-xl bg-[#d4dcc8]/40" />
      </div>
    </div>
  )
}
