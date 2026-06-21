import Image from 'next/image'
import { ChartLineDown, Camera, CurrencyDollar } from '@phosphor-icons/react/ssr'
import { Reveal, SplitText, SectionLabel } from './primitives'
import { IMAGES } from '@/lib/images'

const POINTS = [
  {
    n: '01',
    icon: Camera,
    stat: 'Detection without dollars',
    body: 'Most ag-tech tells you a weed was found — but not whether fixing it is worth the spray cost this season.',
  },
  {
    n: '02',
    icon: ChartLineDown,
    stat: 'No farm-level economics',
    body: 'Zone health scores alone do not tell a farmer which plot is dragging their margin or what treatment ROI looks like.',
  },
  {
    n: '03',
    icon: CurrencyDollar,
    stat: 'Invisible opportunity cost',
    body: 'Farmers over-spray preventively or under-treat until damage is obvious. Both leak profit from the same blind spot.',
  },
]

export function Problem() {
  return (
    <section className="relative bg-paper px-5 py-24 md:px-8 md:py-32">
      <div className="dot-grid pointer-events-none absolute inset-0 opacity-60" />
      <div className="relative mx-auto max-w-6xl">
        <div className="grid items-end gap-10 lg:grid-cols-[1.15fr_0.85fr]">
          <div>
            <Reveal>
              <SectionLabel>The problem</SectionLabel>
            </Reveal>
            <h2 className="mt-6 font-display text-4xl font-semibold leading-[1.05] tracking-tight text-ink md:text-[3.25rem]">
              <SplitText text={"Alerts aren't a business case."} as="span" />
              <SplitText
                text={'Farmers need dollars, not detections.'}
                className="text-green"
                as="span"
              />
            </h2>
            <Reveal className="mt-6 max-w-lg text-[15px] leading-relaxed text-muted">
              A generic &quot;weed detected&quot; alert is far less useful than &quot;this zone is
              costing you $1,700 this season — here&apos;s the cheapest fix.&quot;
            </Reveal>
          </div>

          <Reveal className="relative aspect-[4/3] overflow-hidden rounded-2xl">
            <Image
              src={IMAGES.fieldRows}
              alt=""
              fill
              sizes="(max-width: 768px) 100vw, 480px"
              className="object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-forest/60 to-transparent" />
            <div className="absolute bottom-4 left-4 right-4 rounded-lg bg-black/50 px-4 py-3 backdrop-blur">
              <p className="font-mono text-[10px] text-paper/70">Gill Tract · Zone 2</p>
              <p className="font-display text-lg font-semibold text-paper">
                $1,701 est. gain if treated
              </p>
            </div>
          </Reveal>
        </div>

        <div className="mt-16 grid gap-6 md:grid-cols-3">
          {POINTS.map((p) => (
            <Reveal key={p.n}>
              <article className="card-soft rounded-card border border-line bg-card p-6">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] text-muted">{p.n}</span>
                  <p.icon className="size-5 text-green" />
                </div>
                <h3 className="mt-4 font-display text-xl font-semibold text-ink">{p.stat}</h3>
                <p className="mt-2 text-[14px] leading-relaxed text-muted">{p.body}</p>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  )
}
