import { AnimationProvider } from '@/components/animation-provider'
import { Navbar } from '@/components/navbar'
import { Hero } from '@/components/hero'
import { Problem } from '@/components/problem'
import { TreeScrollStory } from '@/components/plants/tree-scroll-story'
import { HowItWorks } from '@/components/how-it-works'
import { DigitalTwin } from '@/components/digital-twin'
import { Dashboard } from '@/components/dashboard'
import { Platform } from '@/components/platform'
import { Stakes } from '@/components/stakes'
import { CTA } from '@/components/cta'
import { Footer } from '@/components/footer'

export default function Page() {
  return (
    <AnimationProvider>
      <Navbar />
      <main>
        <Hero />
        <Problem />
        <TreeScrollStory />
        <HowItWorks />
        <DigitalTwin />
        <Dashboard />
        <Platform />
        <Stakes />
        <CTA />
      </main>
      <Footer />
    </AnimationProvider>
  )
}
