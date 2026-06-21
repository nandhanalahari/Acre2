import type { Metadata } from 'next'
import { AppProviders } from '@/components/app/app-providers'

export const metadata: Metadata = {
  title: 'Acre — Gill Tract Farm Intelligence',
  description:
    '3D digital twin, AI health diagnostics, zone profit estimates, and weather for Gill Tract Community Farm.',
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return <AppProviders>{children}</AppProviders>
}
