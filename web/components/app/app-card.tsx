import { cn } from '@/lib/utils'

export function AppCard({
  children,
  className,
  padding = 'md',
}: {
  children: React.ReactNode
  className?: string
  padding?: 'none' | 'sm' | 'md' | 'lg'
}) {
  const pad = { none: '', sm: 'p-3', md: 'p-5', lg: 'p-6' }[padding]
  return (
    <div
      className={cn(
        'overflow-hidden rounded-2xl border border-line bg-card card-soft',
        pad,
        className,
      )}
    >
      {children}
    </div>
  )
}

export function AppCardHeader({
  title,
  subtitle,
  action,
}: {
  title: string
  subtitle?: string
  action?: React.ReactNode
}) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-line pb-4">
      <div>
        <h2 className="font-display text-lg font-semibold text-ink">{title}</h2>
        {subtitle && (
          <p className="mt-0.5 font-mono text-[10px] uppercase tracking-wider text-muted">
            {subtitle}
          </p>
        )}
      </div>
      {action}
    </div>
  )
}

export function AppStat({
  label,
  value,
  hint,
  tone = 'default',
}: {
  label: string
  value: string
  hint?: string
  tone?: 'default' | 'green' | 'gold' | 'alert'
}) {
  const tones = {
    default: 'text-ink',
    green: 'text-green',
    gold: 'text-gold-deep',
    alert: 'text-alert',
  }
  return (
    <div className="rounded-xl border border-line bg-paper/60 px-4 py-3">
      <p className="font-mono text-[10px] uppercase tracking-wider text-muted">{label}</p>
      <p className={cn('mt-1 font-display text-2xl font-bold', tones[tone])}>{value}</p>
      {hint && <p className="mt-0.5 text-[11px] text-muted">{hint}</p>}
    </div>
  )
}

export function AppPage({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn('mx-auto max-w-7xl space-y-6', className)}>{children}</div>
}
