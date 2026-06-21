'use client'

import { useState } from 'react'
import { SpeakerHigh, CircleNotch } from '@phosphor-icons/react/ssr'
import { api, FARM_ID } from '@/lib/api'

export function VoiceBriefingButton({
  text,
  farmId = FARM_ID,
  className,
}: {
  text?: string
  farmId?: string
  className?: string
}) {
  const [playing, setPlaying] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handlePlay() {
    setPlaying(true)
    setError(null)
    try {
      const result = await api.voice(farmId, text)
      if ('audioUrl' in result && result.audioUrl) {
        const audio = new Audio(result.audioUrl)
        audio.onended = () => setPlaying(false)
        await audio.play()
      } else if ('text' in result) {
        // Fallback: browser speech synthesis
        const utter = new SpeechSynthesisUtterance(result.text)
        utter.onend = () => setPlaying(false)
        speechSynthesis.speak(utter)
      }
    } catch (e) {
      setError('Voice unavailable')
      setPlaying(false)
    }
  }

  return (
    <div className={className}>
      <button
        type="button"
        onClick={handlePlay}
        disabled={playing}
        className="inline-flex items-center gap-2 rounded-full border border-green/30 bg-green/10 px-4 py-2 text-sm font-medium text-green transition-colors hover:bg-green/20 disabled:opacity-60"
      >
        {playing ? (
          <CircleNotch className="size-4 animate-spin" />
        ) : (
          <SpeakerHigh className="size-4" />
        )}
        {playing ? 'Playing briefing…' : 'Listen to briefing'}
      </button>
      {error && <p className="mt-1 font-mono text-[10px] text-alert">{error}</p>}
    </div>
  )
}
