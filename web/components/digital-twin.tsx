import { Cube, MapPin, ChartLineUp, Camera } from '@phosphor-icons/react/ssr'
import { Reveal, SplitText, SectionLabel } from './primitives'

export function DigitalTwin() {
  return (
    <section id="twin" className="relative bg-paper px-5 py-24 md:px-8 md:py-32">
      <div className="mx-auto max-w-6xl">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <div>
            <Reveal>
              <SectionLabel>Digital twin</SectionLabel>
            </Reveal>
            <h2 className="mt-6 font-display text-4xl font-semibold leading-[1.05] tracking-tight text-forest md:text-5xl">
              <SplitText text={'A real farm,'} />
              <SplitText text={'in 3D.'} className="text-green" />
            </h2>
            <Reveal className="mt-6 max-w-md text-[15px] leading-relaxed text-muted">
              Gill Tract Community Farm in Albany — captured with Gaussian splatting,
              overlaid with ArUco zone markers color-coded by health. Click a zone
              for detections, treatments, and profit numbers.
            </Reveal>

            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              {[
                { icon: Cube, title: 'Gaussian splat', body: 'Photorealistic navigable 3D map from a phone walk-through.' },
                { icon: MapPin, title: 'Zone overlays', body: '6 ArUco-marked plots — green, amber, red by health score.' },
                { icon: ChartLineUp, title: 'Profit layer', body: 'Revenue minus costs per zone, ranked across the farm.' },
                { icon: Camera, title: 'Photo diagnostics', body: 'Upload close-ups — cloud vision pipeline tags issues.' },
              ].map((item) => (
                <Reveal key={item.title}>
                  <div className="rounded-xl border border-line bg-card p-4">
                    <item.icon className="size-5 text-green" />
                    <p className="mt-2 font-display text-lg font-semibold text-ink">{item.title}</p>
                    <p className="mt-1 text-[13px] text-muted">{item.body}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>

          <Reveal className="relative">
            <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-line bg-[#1a2e12] shadow-xl">
              <div className="absolute inset-0 bg-gradient-to-br from-[#2d4a22] to-[#0c2b1b]" />
              <div className="absolute inset-0 opacity-30" style={{
                backgroundImage: 'radial-gradient(circle at 30% 40%, rgba(52,199,89,0.4) 0%, transparent 50%), radial-gradient(circle at 70% 60%, rgba(244,165,34,0.3) 0%, transparent 40%)',
              }} />
              {/* Zone pins mock */}
              {[
                { id: '1', x: 21, y: 28, c: '#22c55e' },
                { id: '2', x: 50, y: 26, c: '#ef4444' },
                { id: '3', x: 79, y: 30, c: '#f4a522' },
                { id: '4', x: 24, y: 68, c: '#22c55e' },
                { id: '5', x: 52, y: 70, c: '#f4a522' },
                { id: '6', x: 82, y: 66, c: '#22c55e' },
              ].map((z) => (
                <span
                  key={z.id}
                  className="absolute flex size-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 font-mono text-[10px] font-bold text-white"
                  style={{ left: `${z.x}%`, top: `${z.y}%`, backgroundColor: z.c + 'cc', borderColor: z.c }}
                >
                  {z.id}
                </span>
              ))}
              <div className="absolute bottom-4 left-4 rounded-lg bg-black/50 px-3 py-2 backdrop-blur">
                <p className="font-mono text-[10px] text-paper/80">gill-tract-1 · splat viewer</p>
                <p className="font-display text-sm font-semibold text-paper">Zone 2 · $840 treat gain</p>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  )
}
