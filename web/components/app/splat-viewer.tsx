'use client'

import { cn } from '@/lib/utils'
import type { SplatData } from '@/lib/api'
import type { FarmSnapshot, FarmZone } from '@/lib/farm-data'
import { GaussianFieldMap2D } from '@/components/app/gaussian-field-map'
import { colorStyles } from '@/lib/farm-data'

type Props = {
  splat: SplatData
  farm: FarmSnapshot
  selectedId?: string | null
  onSelect?: (zone: FarmZone) => void
  className?: string
}

export function SplatViewer({ splat, farm, selectedId, onSelect, className }: Props) {
  const hasEmbed = Boolean(splat.embed_url)

  if (hasEmbed) {
    return (
      <div
        className={cn(
          'relative overflow-hidden rounded-2xl border border-line bg-[#1a2e12] card-soft',
          className,
        )}
      >
        <div className="absolute left-4 top-3 z-10">
          <span className="rounded-full bg-black/50 px-2.5 py-1 font-mono text-[10px] text-paper/90 backdrop-blur">
            Luma splat
          </span>
        </div>
        <div className="relative aspect-[4/3] w-full min-h-[320px] md:min-h-[420px]">
          <iframe
            src={splat.embed_url!}
            title="Farm 3D splat"
            className="absolute inset-0 h-full w-full border-0"
            allow="fullscreen; xr-spatial-tracking"
          />
        </div>
      </div>
    )
  }

  // 2D Gaussian field — zone coords match map_x/map_y footprint (not isometric skew)
  return (
    <GaussianFieldMap2D
      farm={farm}
      selectedId={selectedId}
      onSelect={onSelect}
      className={cn('rounded-2xl border-line card-soft', className)}
    />
  )
}

export { colorStyles }
