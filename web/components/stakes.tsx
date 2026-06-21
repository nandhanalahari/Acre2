'use client'

import { Reveal, SectionLabel } from './primitives'
import { BlurText } from '@/components/react-bits/blur-text'
import { DotField } from '@/components/react-bits/dot-field'

export function Stakes() {
  return (
    <section className="relative overflow-hidden bg-forest px-5 py-24 md:px-8 md:py-32">
      <DotField
        className="pointer-events-none absolute inset-0 opacity-70"
        gradientFrom="rgba(21, 112, 62, 0.45)"
        gradientTo="rgba(65, 216, 105, 0.12)"
        glowColor="#05150d"
        waveAmplitude={2}
        bulgeStrength={28}
        dotSpacing={20}
      />

      <div className="relative mx-auto max-w-4xl text-center">
        <Reveal>
          <SectionLabel tone="light">The stakes</SectionLabel>
        </Reveal>

        <BlurText
          as="h2"
          text="The loop farmers can't escape."
          className="mt-6 justify-center font-display text-3xl font-semibold leading-[1.08] tracking-tight text-paper md:text-5xl"
          delay={120}
          stepDuration={0.4}
        />

        <BlurText
          text="Farmers are stuck in a bad loop: Use more chemicals → get diminishing results → pay more → take on more risk. And yet they can't just stop. If pests win, crops die. Food prices go up. People might starve. It's existential."
          className="mx-auto mt-8 max-w-3xl justify-center text-pretty text-[17px] leading-[1.75] text-paper/85 md:text-xl md:leading-[1.8]"
          delay={35}
          stepDuration={0.28}
          threshold={0.12}
        />

        <Reveal>
          <p className="mx-auto mt-8 max-w-2xl font-mono text-[11px] uppercase tracking-[0.18em] text-paper/45">
            Acre breaks the loop — treat only what needs it
          </p>
        </Reveal>
      </div>
    </section>
  )
}
