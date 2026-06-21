'use client'

import { useCallback, useState } from 'react'
import { CloudArrowUp, CircleNotch, CheckCircle } from '@phosphor-icons/react/ssr'
import { cn } from '@/lib/utils'
import { api, FARM_ID } from '@/lib/api'

type Props = {
  farmId?: string
  zoneId?: string
  onUploaded?: () => void
  className?: string
}

export function PhotoUploadPanel({
  farmId = FARM_ID,
  zoneId,
  onUploaded,
  className,
}: Props) {
  const [dragging, setDragging] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const upload = useCallback(
    async (file: File) => {
      setUploading(true)
      setError(null)
      setDone(false)
      try {
        await api.uploadPhoto(farmId, file, zoneId)
        setDone(true)
        onUploaded?.()
        setTimeout(() => setDone(false), 4000)
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Upload failed')
      } finally {
        setUploading(false)
      }
    },
    [farmId, zoneId, onUploaded],
  )

  function onDrop(e: React.DragEvent) {
    e.preventDefault()
    setDragging(false)
    const file = e.dataTransfer.files[0]
    if (file?.type.startsWith('image/')) upload(file)
  }

  return (
    <div
      className={cn(
        'rounded-xl border-2 border-dashed p-6 transition-colors',
        dragging ? 'border-green bg-green/5' : 'border-[#d4dcc8] bg-white',
        className,
      )}
      onDragOver={(e) => {
        e.preventDefault()
        setDragging(true)
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={onDrop}
    >
      <div className="flex flex-col items-center text-center">
        {uploading ? (
          <CircleNotch className="size-10 animate-spin text-green" />
        ) : done ? (
          <CheckCircle className="size-10 text-ok" weight="fill" />
        ) : (
          <CloudArrowUp className="size-10 text-green" />
        )}
        <p className="mt-3 font-display text-lg font-semibold text-ink">
          {done ? 'Queued for analysis' : 'Upload field photo'}
        </p>
        <p className="mt-1 max-w-sm text-[13px] text-muted">
          Drop a photo with an ArUco marker in frame, or assign a zone manually.
          Vision pipeline runs ArUco + weed/disease/pest detection.
        </p>
        <label className="mt-4 cursor-pointer rounded-full bg-forest px-5 py-2.5 text-sm font-semibold text-paper hover:bg-pine">
          Choose file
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
        {zoneId && (
          <p className="mt-2 font-mono text-[10px] text-muted">Target zone: {zoneId}</p>
        )}
        {error && <p className="mt-2 font-mono text-[11px] text-alert">{error}</p>}
      </div>
    </div>
  )
}
