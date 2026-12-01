import type { ReactNode } from 'react'
import { Icon, type IconName } from './icons'

export type Tone = 'neutral' | 'active' | 'good' | 'warn' | 'critical' | 'info'

const tones: Record<Tone, string> = {
  neutral: 'border-line-strong bg-sunken text-ink-2',
  active: 'border-primary/30 bg-primary/8 text-primary',
  good: 'border-good/30 bg-good/8 text-good',
  warn: 'border-warn/35 bg-warn/8 text-warn',
  critical: 'border-critical/30 bg-critical/8 text-critical',
  info: 'border-s3/30 bg-s3/8 text-s3',
}

/** Status never travels as colour alone: it always carries its own words. */
export function Badge({
  children,
  tone = 'neutral',
  icon,
  className = '',
}: {
  children: ReactNode
  tone?: Tone
  icon?: IconName
  className?: string
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border px-2 py-[3px] text-[11px] font-semibold leading-none ${tones[tone]} ${className}`}
    >
      {icon && <Icon name={icon} className="h-3 w-3" strokeWidth={2} />}
      {children}
    </span>
  )
}

/** A live indicator: a dot with a slow ring behind it. */
export function LiveDot({ label = 'Live', onDark = false }: { label?: string; onDark?: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wide2 ${onDark ? 'text-white/85' : 'text-ink-3'}`}
    >
      <span className="relative flex h-2 w-2">
        <span className={`absolute inline-flex h-full w-full animate-pulse-ring rounded-full ${onDark ? 'bg-white' : 'bg-good'}`} />
        <span className={`relative inline-flex h-2 w-2 rounded-full ${onDark ? 'bg-white' : 'bg-good'}`} />
      </span>
      {label}
    </span>
  )
}

/** A count in a pill: "3". */
export function Count({ n, tone = 'critical' }: { n: number; tone?: 'critical' | 'onDark' | 'neutral' }) {
  if (n <= 0) return null
  const look =
    tone === 'onDark' ? 'bg-white/25 text-white' : tone === 'neutral' ? 'bg-sunken text-ink-2' : 'bg-critical text-white'
  return <span className={`readout inline-flex min-w-[18px] justify-center rounded-full px-1.5 text-[10px] font-semibold leading-[18px] ${look}`}>{n}</span>
}
