'use client'

import { useEffect, useRef, useState } from 'react'
import { Counter } from '@/components/react-bits/counter'

const STATS = [
  { prefix: '$', value: 840, suffix: '', places: [1000, 100, 10, 1] as const, label: 'est. gain if Z2 treated' },
  { prefix: '', value: 6, suffix: '', places: [10, 1] as const, label: 'ArUco zones mapped' },
  { prefix: '', value: 100, suffix: '', places: [100, 10, 1] as const, label: 'health score', rangePrefix: '0–' },
] as const

export function HeroStats() {
  const ref = useRef<HTMLDListElement>(null)
  const [active, setActive] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduce) {
      setActive(true)
      return
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setActive(true)
          observer.disconnect()
        }
      },
      { threshold: 0.4 },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  return (
    <dl
      ref={ref}
      data-hero-fade
      className="mt-10 flex flex-wrap gap-x-8 gap-y-3 border-t border-line/70 pt-7"
    >
      {STATS.map((s) => (
        <div key={s.label}>
          <dt className="flex items-baseline font-display text-xl font-semibold tracking-tight text-ink md:text-2xl">
            {'rangePrefix' in s && s.rangePrefix}
            {s.prefix}
            {active ? (
              <Counter value={s.value} fontSize={28} places={[...s.places]} gap={0} />
            ) : (
              <span>0</span>
            )}
            {s.suffix}
          </dt>
          <dd className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
            {s.label}
          </dd>
        </div>
      ))}
    </dl>
  )
}
