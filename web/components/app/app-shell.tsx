'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Bell } from '@phosphor-icons/react/ssr'
import { LogoMark } from '@/components/logo'
import { cn } from '@/lib/utils'
import { useFarm } from '@/lib/farm-provider'
import { mapToSnapshot } from '@/lib/use-farm-data'
import { APP_TABS, tabFromPath } from '@/lib/app-tabs'
import { api } from '@/lib/api'
import { useEffect, useMemo, useState } from 'react'

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const active = tabFromPath(pathname)
  const { map, usingMock } = useFarm()
  const farm = useMemo(() => mapToSnapshot(map), [map])
  const [arizeUrl, setArizeUrl] = useState('https://app.arize.com')

  useEffect(() => {
    api.arizeRecent().then((d) => setArizeUrl(d.dashboard_url)).catch(() => {})
  }, [])

  return (
    <div className="flex min-h-screen bg-paper">
      <aside className="hidden w-56 shrink-0 flex-col border-r border-line bg-paper-2/80 backdrop-blur-sm md:flex lg:w-60">
        <div className="border-b border-line px-4 py-4">
          <Link href="/" className="flex items-center gap-2">
            <LogoMark className="size-7" tone="forest" />
            <span className="font-display text-lg font-semibold text-ink">Acre</span>
          </Link>
          <div className="mt-3 w-full rounded-xl border border-line bg-card px-2.5 py-2 shadow-sm">
            <span className="truncate font-mono text-[11px] font-medium text-ink">
              {farm.farm_name}
            </span>
          </div>
          <p className="mt-1.5 truncate font-mono text-[10px] text-muted">{farm.farm_id}</p>
        </div>

        <nav className="flex-1 space-y-0.5 overflow-y-auto p-2" aria-label="Farm dashboard">
          {APP_TABS.map((tab) => {
            const isActive =
              tab.href === '/app'
                ? pathname === '/app'
                : pathname === tab.href || pathname.startsWith(`${tab.href}/`)
            return (
              <Link
                key={tab.href}
                href={tab.href}
                className={cn(
                  'flex w-full flex-col rounded-xl px-3 py-2.5 text-left transition-all',
                  isActive
                    ? 'bg-card font-medium text-ink shadow-sm ring-1 ring-line'
                    : 'text-muted hover:bg-card/60 hover:text-ink',
                )}
              >
                <span className="flex items-center gap-2.5 text-[13px]">
                  <tab.icon className="size-4 shrink-0" weight={isActive ? 'bold' : 'regular'} />
                  {tab.label}
                </span>
                <span className="mt-0.5 pl-[26px] text-[10px] font-normal text-muted">
                  {tab.desc}
                </span>
              </Link>
            )
          })}
        </nav>

        <div className="space-y-2 border-t border-line p-3">
          <a
            href={arizeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="block rounded-xl border border-line bg-card px-2.5 py-2 font-mono text-[9px] text-muted transition-colors hover:text-green"
          >
            Arize · classifier monitoring →
          </a>
          <div className="flex items-center gap-2 rounded-xl bg-card px-2.5 py-2 ring-1 ring-line">
            <span className="grid size-7 place-items-center rounded-full bg-green text-[11px] font-semibold text-paper">
              GT
            </span>
            <div className="min-w-0">
              <p className="truncate text-[12px] font-medium text-ink">{farm.farm_name}</p>
              <p className="truncate font-mono text-[10px] text-muted">
                {usingMock ? 'offline demo' : 'live'}
              </p>
            </div>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-3 border-b border-line bg-card/90 px-4 py-3 backdrop-blur-md md:px-6">
          <div>
            <h1 className="font-display text-xl font-semibold text-ink md:text-2xl">
              {active.label}
            </h1>
            <p className="font-mono text-[10px] text-muted">
              {usingMock ? 'Demo mode · start backend :8000' : 'Live · all integrations connected'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span
              className={cn(
                'hidden items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[10px] sm:flex',
                usingMock
                  ? 'border-warn/30 bg-warn/10 text-gold-deep'
                  : 'border-line bg-paper text-muted',
              )}
            >
              <span
                className={cn('size-1.5 rounded-full', usingMock ? 'bg-warn' : 'bg-ok animate-pulse')}
              />
              {usingMock ? 'Offline' : 'Connected'}
            </span>
            <button
              type="button"
              className="grid size-9 place-items-center rounded-xl border border-line bg-paper text-muted"
              aria-label="Notifications"
            >
              <Bell className="size-4" />
            </button>
          </div>
        </header>

        <nav
          className="no-scrollbar flex gap-1 overflow-x-auto border-b border-line bg-paper-2/60 px-2 py-2 md:hidden"
          aria-label="Farm dashboard mobile"
        >
          {APP_TABS.map((tab) => {
            const isActive =
              tab.href === '/app'
                ? pathname === '/app'
                : pathname === tab.href || pathname.startsWith(`${tab.href}/`)
            return (
              <Link
                key={tab.href}
                href={tab.href}
                className={cn(
                  'flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-medium transition-colors',
                  isActive ? 'bg-card text-ink shadow-sm ring-1 ring-line' : 'text-muted',
                )}
              >
                <tab.icon className="size-3.5" />
                {tab.label}
              </Link>
            )
          })}
        </nav>

        <main className="flex-1 bg-gradient-to-b from-paper to-paper-2/40 p-4 md:p-6">
          {children}
        </main>
      </div>
    </div>
  )
}
