import {
  Pulse,
  CloudSun,
  FileText,
  MapTrifold,
  SquaresFour,
  CloudArrowUp,
  CalendarCheck,
} from '@phosphor-icons/react/ssr'

type AppIcon = typeof Pulse

export type AppTab = {
  href: `/app/${string}`
  label: string
  desc: string
  icon: AppIcon
}

export const APP_TABS: AppTab[] = [
  {
    href: '/app',
    label: 'Command center',
    desc: '3D twin · profit · AI summary',
    icon: SquaresFour,
  },
  {
    href: '/app/health',
    label: 'Farm health',
    desc: 'Scores & zone breakdown',
    icon: Pulse,
  },
  {
    href: '/app/maps',
    label: 'Zone map',
    desc: 'Splat · Gaussian · ArUco',
    icon: MapTrifold,
  },
  {
    href: '/app/upload',
    label: 'Aerial upload',
    desc: "Bird's eye → heatmap",
    icon: CloudArrowUp,
  },
  {
    href: '/app/harvest',
    label: 'Harvest plan',
    desc: '140-crop schedule · zones',
    icon: CalendarCheck,
  },
  {
    href: '/app/reports',
    label: 'Reports',
    desc: 'Generate & export',
    icon: FileText,
  },
  {
    href: '/app/weather',
    label: 'Weather watch',
    desc: 'Spray windows & alerts',
    icon: CloudSun,
  },
]

export function tabFromPath(pathname: string): AppTab {
  if (pathname === '/app') return APP_TABS[0]
  return (
    APP_TABS.find((t) => t.href !== '/app' && pathname.startsWith(t.href)) ??
    APP_TABS[0]
  )
}
