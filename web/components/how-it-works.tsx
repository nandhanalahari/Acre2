import Image from 'next/image'
import { Camera, CloudArrowUp, MagnifyingGlass, CurrencyDollar, Sparkle } from '@phosphor-icons/react/ssr'
import { Reveal, SplitText, SectionLabel } from './primitives'
import { IMAGES } from '@/lib/images'

const STEPS = [
  {
    icon: Camera,
    title: 'Capture',
    body: 'Walk the farm with your phone — Gaussian splat for 3D, close-ups for AI diagnostics.',
    detail: 'Luma · Polycam',
  },
  {
    icon: CloudArrowUp,
    title: 'Upload',
    body: 'Field photos upload to the cloud. ArUco markers in-frame auto-tag each zone.',
    detail: 'POST /api/photos',
  },
  {
    icon: MagnifyingGlass,
    title: 'Diagnose',
    body: 'Weed, disease, and pest classifiers run on every photo — confidence logged to Arize.',
    detail: 'YOLO · PlantVillage',
  },
  {
    icon: CurrencyDollar,
    title: 'Profit',
    body: 'Health scores feed a yield-risk model. See which zones make and lose money.',
    detail: 'USDA NASS · Browserbase',
  },
  {
    icon: Sparkle,
    title: 'Act',
    body: 'Gemini narrates what to do first and why — voice briefing via Deepgram.',
    detail: 'Gemini · Redis RAG',
  },
]

const SIGNAL_PATH =
  'M 50 40 C 180 40 220 40 250 40 S 450 40 500 40 S 700 40 750 40 S 900 40 950 40'

export function HowItWorks() {
  return (
    <section
      id="how"
      data-signal-loop
      className="relative overflow-hidden px-5 py-24 text-paper md:px-8 md:py-32"
    >
      <Image
        src={IMAGES.fieldRows}
        alt=""
        fill
        sizes="100vw"
        className="object-cover object-center"
        aria-hidden
      />
      <div className="absolute inset-0 bg-forest/88" />
      <div className="tech-grid absolute inset-0 opacity-20" />

      <div className="relative mx-auto max-w-6xl">
        <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
          <div>
            <Reveal>
              <SectionLabel tone="light">The pipeline</SectionLabel>
            </Reveal>
            <h2 className="mt-6 max-w-2xl font-display text-4xl font-semibold leading-[1.05] tracking-tight md:text-6xl">
              <SplitText text={'Capture to'} />
              <SplitText text={'concrete dollars.'} className="text-leaf" />
            </h2>
          </div>
          <Reveal className="max-w-sm text-[15px] leading-relaxed text-paper/70">
            Most ag-tech stops at detection. Acre connects what&apos;s wrong to
            what it&apos;s costing you — visualized on a navigable 3D map of your
            actual farm.
          </Reveal>
        </div>

        <div className="relative mt-16">
          <svg
            viewBox="0 0 1000 80"
            className="absolute left-0 right-0 top-[52px] hidden h-5 w-full md:block"
            preserveAspectRatio="none"
          >
            <path
              data-signal-path
              d={SIGNAL_PATH}
              stroke="rgba(52,199,89,0.35)"
              strokeWidth="2"
              fill="none"
            />
            <circle data-signal-pulse r="5" fill="#34c759" cx="50" cy="40" />
          </svg>

          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-5">
            {STEPS.map((step, i) => (
              <Reveal key={step.title}>
                <div className="group relative">
                  <div className="flex size-12 items-center justify-center rounded-2xl border border-white/10 bg-white/5 backdrop-blur-sm transition-colors group-hover:border-leaf/40">
                    <step.icon className="size-5 text-leaf" weight="duotone" />
                  </div>
                  <p className="mt-4 font-mono text-[10px] uppercase tracking-wider text-leaf/80">
                    {String(i + 1).padStart(2, '0')}
                  </p>
                  <h3 className="mt-1 font-display text-xl font-semibold">{step.title}</h3>
                  <p className="mt-2 text-[13px] leading-relaxed text-paper/70">{step.body}</p>
                  <p className="mt-3 font-mono text-[10px] text-paper/40">{step.detail}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
