import type { ReactNode } from 'react'
import { Icon, type IconName } from './icons'

export type Tone = 'neutral' | 'active' | 'good' | 'warn' | 'critical' | 'info'

const tones: Record<Tone, { pill: string; dot: string }> = {
  neutral: { pill: 'bg-sunken text-ink-2', dot: 'bg-ink-3' },
  // Black, like a new arrival: the state that wants looking at first.
  active: { pill: 'bg-primary text-on-primary', dot: 'bg-honey' },
  good: { pill: 'bg-good-soft text-good', dot: 'bg-good' },
  warn: { pill: 'bg-warn-soft text-warn', dot: 'bg-warn' },
  critical: { pill: 'bg-critical-soft text-critical', dot: 'bg-critical' },
  info: { pill: 'bg-info-soft text-info', dot: 'bg-info' },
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
  const t = tones[tone]
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-[5px] text-[11.5px] font-medium leading-none ${t.pill} ${className}`}
    >
      {icon ? (
        <Icon name={icon} className="h-3 w-3" strokeWidth={2} />
      ) : (
        <span aria-hidden="true" className={`h-1.5 w-1.5 shrink-0 rounded-full ${t.dot}`} />
      )}
      {children}
    </span>
  )
}

/** A live indicator: a dot with a slow ring behind it. */
export function LiveDot({ label = 'Live', onDark = false }: { label?: string; onDark?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-2 text-[12px] font-medium ${onDark ? 'text-white/85' : 'text-ink-3'}`}>
      <span className="relative flex h-2 w-2">
        <span className={`absolute inline-flex h-full w-full animate-pulse-ring rounded-full ${onDark ? 'bg-white' : 'bg-honey'}`} />
        <span className={`relative inline-flex h-2 w-2 rounded-full ${onDark ? 'bg-white' : 'bg-honey'}`} />
      </span>
      {label}
    </span>
  )
}

/** A count in a pill: "3". Honey by default: something is waiting. */
export function Count({ n, tone = 'honey' }: { n: number; tone?: 'honey' | 'critical' | 'onDark' | 'neutral' }) {
  if (n <= 0) return null
  const look =
    tone === 'onDark'
      ? 'bg-white/25 text-white'
      : tone === 'neutral'
        ? 'bg-sunken text-ink-2'
        : tone === 'critical'
          ? 'bg-critical text-white'
          : 'bg-honey text-[#1E1B16]'
  return (
    <span className={`readout inline-flex min-w-[18px] justify-center rounded-full px-1.5 text-[10.5px] font-semibold leading-[18px] ${look}`}>
      {n}
    </span>
  )
}
