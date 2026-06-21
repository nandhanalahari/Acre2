'use client'

import { useCallback, useState } from 'react'
import { CloudArrowUp, CircleNotch, CheckCircle, Image as ImageIcon } from '@phosphor-icons/react/ssr'
import { cn } from '@/lib/utils'
import { api, FARM_ID } from '@/lib/api'
import { AppPage } from '@/components/app/app-card'
import { HealthScoreExplainer } from '@/components/app/health-score-explainer'
import { BirdEyeHeatmap } from '@/components/app/bird-eye-heatmap'
import { useFarm } from '@/lib/farm-provider'
import { mapToSnapshot } from '@/lib/use-farm-data'
import type { AerialView } from '@/lib/api'

export default function UploadPage() {
  const { map, refresh } = useFarm()
  const farm = mapToSnapshot(map)
  const [uploading, setUploading] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [aerial, setAerial] = useState<AerialView | null>(null)
  const [preview, setPreview] = useState<string | null>(null)

  const upload = useCallback(
    async (file: File) => {
      setUploading(true)
      setError(null)
      setDone(false)
      setPreview(URL.createObjectURL(file))
      try {
        const result = await api.uploadAerial(FARM_ID, file)
        setAerial(result)
        setDone(true)
        await refresh()
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Upload failed')
      } finally {
        setUploading(false)
      }
    },
    [refresh],
  )

  return (
    <AppPage className="max-w-5xl space-y-6">
      <div>
        <h2 className="font-display text-xl font-semibold text-ink">Bird&apos;s eye upload</h2>
        <p className="mt-1 text-[14px] text-muted">
          Upload a drone or satellite photo. Gemini vision detects weeds, disease, and pests from
          above — then builds pressure heatmaps per zone.
        </p>
      </div>

      <div
        className={cn(
          'rounded-2xl border-2 border-dashed p-8 transition-colors card-soft',
          uploading ? 'border-green bg-green/5' : 'border-line bg-card',
        )}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault()
          const f = e.dataTransfer.files[0]
          if (f?.type.startsWith('image/')) upload(f)
        }}
      >
        <div className="flex flex-col items-center text-center">
          {uploading ? (
            <CircleNotch className="size-12 animate-spin text-green" />
          ) : done ? (
            <CheckCircle className="size-12 text-ok" weight="fill" />
          ) : (
            <ImageIcon className="size-12 text-green" weight="duotone" />
          )}
          <p className="mt-4 font-display text-xl font-semibold text-ink">
            {uploading ? 'Analyzing from above…' : done ? 'Heatmap ready' : 'Drop bird\'s eye photo'}
          </p>
          <p className="mt-2 max-w-md text-[13px] text-muted">
            Orthomosaic, drone still, or satellite — we detect weed clusters and stress patches like
            high-accuracy aerial CV models.
          </p>
          <label className="mt-5 cursor-pointer rounded-full bg-forest px-6 py-3 text-sm font-semibold text-paper hover:bg-pine">
            Choose aerial image
            <input
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={(e) => {
                const f = e.target.files?.[0]
                if (f) upload(f)
              }}
            />
          </label>
          {error && <p className="mt-3 font-mono text-[11px] text-alert">{error}</p>}
        </div>
      </div>

      <BirdEyeHeatmap
        aerial={aerial}
        farm={farm}
        loading={uploading}
        className={preview || aerial?.has_aerial ? '' : 'opacity-90'}
      />

      <HealthScoreExplainer />

      <div className="rounded-2xl border border-line bg-paper-2/60 p-4">
        <div className="flex items-start gap-3">
          <CloudArrowUp className="size-5 shrink-0 text-green" />
          <div className="text-[13px] text-muted">
            <p className="font-medium text-ink">Optional: ground-level photos</p>
            <p className="mt-1">
              Close-up field photos with ArUco markers still work for zone-level refinement. Upload
              those from any zone after your aerial pass.
            </p>
          </div>
        </div>
      </div>
    </AppPage>
  )
}
