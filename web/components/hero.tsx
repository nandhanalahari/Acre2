import Image from 'next/image'
import Link from 'next/link'
import { ArrowRight, Play } from '@phosphor-icons/react/ssr'
import { SplitText } from './primitives'
import { IMAGES } from '@/lib/images'
import { HeroStats } from '@/components/react-bits/hero-stats'

export function Hero() {
  return (
    <section id="top" data-hero className="relative min-h-[100svh] overflow-hidden">
      <div className="absolute inset-0" data-hero-bg>
        <Image
          src={IMAGES.heroBg}
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover object-center"
          aria-hidden
        />
      </div>

      <div
        aria-hidden
        className="absolute inset-0"
        style={{
          background: `linear-gradient(
            105deg,
            rgba(243, 245, 238, 0.97) 0%,
            rgba(243, 245, 238, 0.94) 28%,
            rgba(243, 245, 238, 0.82) 40%,
            rgba(243, 245, 238, 0.45) 52%,
            rgba(243, 245, 238, 0.08) 64%,
            transparent 78%
          )`,
        }}
      />
      <div
        aria-hidden
        className="absolute inset-0 bg-gradient-to-t from-[#f3f5ee]/75 via-transparent to-[#f3f5ee]/15"
      />

      <div
        data-hero-visual
        className="relative z-10 mx-auto flex min-h-[100svh] max-w-6xl flex-col justify-center px-5 pb-20 pt-28 md:px-8 md:pb-24 md:pt-36"
      >
        <div className="max-w-xl lg:max-w-2xl">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-green">
            Gill Tract Community Farm · Berkeley
          </p>
          <h1 className="mt-3 font-display text-[2.85rem] font-semibold leading-[1.08] tracking-[-0.025em] text-ink md:text-[4.5rem] lg:text-[5rem]">
            <SplitText text={'See your farm.'} />
            <SplitText text={'Know what it\'s worth.'} className="text-green" />
          </h1>

          <p
            data-hero-fade
            className="mt-6 max-w-lg text-pretty text-base leading-relaxed text-muted md:text-lg"
          >
            A photorealistic 3D digital twin of your farm, AI health diagnostics from
            uploaded photos, and a profit layer that tells you exactly what fixing
            each zone is worth — in dollars, not jargon.
          </p>

          <div data-hero-fade className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              href="/app"
              className="group inline-flex items-center gap-2 rounded-full bg-forest px-6 py-3.5 text-sm font-semibold text-paper shadow-[0_12px_32px_-12px_rgba(10,36,22,0.55)] transition-colors duration-200 hover:bg-pine"
            >
              Open Gill Tract demo
              <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-1" />
            </Link>
            <a
              href="#how"
              className="group inline-flex items-center gap-2 rounded-full border border-line/80 bg-card/90 px-6 py-3.5 text-sm font-medium text-ink backdrop-blur-sm transition-colors duration-200 hover:border-green/30"
            >
              <Play className="size-4 text-green" weight="fill" />
              How it works
            </a>
          </div>

          <HeroStats />
        </div>
      </div>
    </section>
  )
}
