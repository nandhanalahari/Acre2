'use client'

import { useCallback, useEffect, useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { CircleNotch } from '@phosphor-icons/react/ssr'
import { FarmProvider } from '@/lib/farm-provider'
import { AppShell } from '@/components/app/app-shell'
import { api, FARM_ID } from '@/lib/api'

export function AppProviders({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const [ready, setReady] = useState(false)

  const check = useCallback(async () => {
    if (pathname.startsWith('/app/onboarding')) {
      setReady(true)
      return
    }
    try {
      const profile = await api.farmProfile(FARM_ID)
      if (!profile.onboarding_complete) {
        router.replace('/app/onboarding')
        return
      }
    } catch {
      /* offline demo — continue */
    }
    setReady(true)
  }, [pathname, router])

  useEffect(() => {
    check()
  }, [check])

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-paper">
        <CircleNotch className="size-8 animate-spin text-green" />
      </div>
    )
  }

  return (
    <FarmProvider>
      <AppShell>{children}</AppShell>
    </FarmProvider>
  )
}
