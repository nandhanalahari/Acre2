'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { CircleNotch, Farm, MapPin, Plant } from '@phosphor-icons/react/ssr'
import { api, FARM_ID } from '@/lib/api'
import { AppCard, AppPage } from '@/components/app/app-card'

const CROP_OPTIONS = ['tomato', 'lettuce', 'pepper', 'corn', 'wheat', 'strawberry', 'grape', 'apple']

export default function OnboardingPage() {
  const router = useRouter()
  const [step, setStep] = useState(1)
  const [loading, setLoading] = useState(false)
  const [name, setName] = useState('Gill Tract Community Farm')
  const [location, setLocation] = useState('Albany, CA (UC Berkeley)')
  const [acres, setAcres] = useState('2')
  const [crops, setCrops] = useState<string[]>(['tomato', 'lettuce', 'pepper'])
  const [zones, setZones] = useState('6')
  const [notes, setNotes] = useState('Community farm demo — 6 ArUco zones')

  function toggleCrop(c: string) {
    setCrops((prev) => (prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c]))
  }

  async function finish() {
    setLoading(true)
    try {
      await api.completeOnboarding(FARM_ID, {
        name,
        location,
        total_acres: parseFloat(acres) || 2,
        primary_crops: crops.length ? crops : ['tomato'],
        zone_count: parseInt(zones, 10) || 6,
        notes,
      })
      router.push('/app/upload')
    } catch {
      setLoading(false)
    }
  }

  return (
    <AppPage className="max-w-2xl">
      <div className="text-center">
        <p className="font-mono text-[10px] uppercase tracking-wider text-green">Step {step} of 2</p>
        <h1 className="mt-2 font-display text-3xl font-semibold text-ink">Set up your farm</h1>
        <p className="mt-2 text-[14px] text-muted">
          Tell Acre about your land so bird&apos;s eye analysis and heatmaps match your layout.
        </p>
      </div>

      {step === 1 && (
        <AppCard className="space-y-5">
          <Field icon={Farm} label="Farm name">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-line bg-paper px-3 py-2.5 text-[14px] outline-none focus:border-green/40"
            />
          </Field>
          <Field icon={MapPin} label="Location">
            <input
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="w-full rounded-xl border border-line bg-paper px-3 py-2.5 text-[14px] outline-none focus:border-green/40"
            />
          </Field>
          <Field icon={MapPin} label="Total land (acres)">
            <input
              type="number"
              min={0.1}
              step={0.1}
              value={acres}
              onChange={(e) => setAcres(e.target.value)}
              className="w-full rounded-xl border border-line bg-paper px-3 py-2.5 text-[14px] outline-none focus:border-green/40"
            />
          </Field>
          <button
            type="button"
            onClick={() => setStep(2)}
            className="w-full rounded-full bg-forest py-3 text-sm font-semibold text-paper hover:bg-pine"
          >
            Continue
          </button>
        </AppCard>
      )}

      {step === 2 && (
        <AppCard className="space-y-5">
          <Field icon={Plant} label="Primary crops (select all that apply)">
            <div className="flex flex-wrap gap-2">
              {CROP_OPTIONS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => toggleCrop(c)}
                  className={`rounded-full px-3 py-1.5 font-mono text-[11px] capitalize transition-colors ${
                    crops.includes(c) ? 'bg-forest text-paper' : 'bg-paper-2 text-muted hover:text-ink'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </Field>
          <Field icon={MapPin} label="Plantation zones (beds / rows)">
            <select
              value={zones}
              onChange={(e) => setZones(e.target.value)}
              className="w-full rounded-xl border border-line bg-paper px-3 py-2.5 text-[14px] outline-none"
            >
              {[4, 6, 8, 9, 12].map((n) => (
                <option key={n} value={n}>
                  {n} zones
                </option>
              ))}
            </select>
          </Field>
          <Field icon={Farm} label="Notes (optional)">
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              className="w-full rounded-xl border border-line bg-paper px-3 py-2.5 text-[14px] outline-none focus:border-green/40"
            />
          </Field>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="flex-1 rounded-full border border-line py-3 text-sm font-semibold text-muted"
            >
              Back
            </button>
            <button
              type="button"
              onClick={finish}
              disabled={loading || crops.length === 0}
              className="flex flex-1 items-center justify-center gap-2 rounded-full bg-forest py-3 text-sm font-semibold text-paper hover:bg-pine disabled:opacity-60"
            >
              {loading ? <CircleNotch className="size-4 animate-spin" /> : null}
              Finish & upload aerial
            </button>
          </div>
        </AppCard>
      )}
    </AppPage>
  )
}

function Field({
  icon: Icon,
  label,
  children,
}: {
  icon: typeof Farm
  label: string
  children: React.ReactNode
}) {
  return (
    <div>
      <label className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-wider text-muted">
        <Icon className="size-3.5" />
        {label}
      </label>
      <div className="mt-2">{children}</div>
    </div>
  )
}
