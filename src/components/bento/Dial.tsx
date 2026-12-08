import type { ReactNode } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { Panel, PanelHeader } from '../ui/Panel'
import { Icon, type IconName } from '../ui/icons'

/**
 * A round meter: sixty ticks, a honey arc for the share filled, a dot where
 * it has reached, and the figure in the middle in words a person reads aloud.
 */
export function Dial({
  fraction,
  centre,
  caption,
  label,
}: {
  /** 0 to 1. */
  fraction: number
  centre: ReactNode
  caption?: ReactNode
  /** What the arc means, for screen readers: "10 of 12 at their counters". */
  label: string
}) {
  const reduce = useReducedMotion()
  const f = Math.min(1, Math.max(0, fraction))
  const r = 70
  const c = 2 * Math.PI * r
  const end = -Math.PI / 2 + f * 2 * Math.PI
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[210px]" role="img" aria-label={label}>
      <svg viewBox="0 0 200 200" className="h-full w-full">
        {Array.from({ length: 60 }, (_, i) => {
          const a = (i / 60) * 2 * Math.PI - Math.PI / 2
          const major = i % 5 === 0
          const r1 = major ? 84 : 87
          const r2 = 94
          return (
            <line
              key={i}
              x1={100 + r1 * Math.cos(a)}
              y1={100 + r1 * Math.sin(a)}
              x2={100 + r2 * Math.cos(a)}
              y2={100 + r2 * Math.sin(a)}
              stroke="currentColor"
              strokeWidth={major ? 1.6 : 1}
              strokeLinecap="round"
              className={i / 60 <= f && f > 0 ? 'text-ink/45' : 'text-ink/15'}
            />
          )
        })}
        <circle cx="100" cy="100" r={r} fill="none" stroke="currentColor" strokeWidth="9" className="text-ink/[0.06]" />
        <motion.circle
          cx="100"
          cy="100"
          r={r}
          fill="none"
          stroke="rgb(var(--honey))"
          strokeWidth="9"
          strokeLinecap="round"
          transform="rotate(-90 100 100)"
          strokeDasharray={c}
          initial={reduce ? false : { strokeDashoffset: c }}
          animate={{ strokeDashoffset: c * (1 - f) }}
          transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1], delay: 0.2 }}
        />
        {f > 0 && (
          <circle cx={100 + r * Math.cos(end)} cy={100 + r * Math.sin(end)} r="5" fill="rgb(var(--ink))" stroke="rgb(var(--surface))" strokeWidth="2.5" />
        )}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-display text-[38px] font-light leading-none tracking-[-0.035em] text-ink">{centre}</span>
        {caption && <span className="mt-1.5 max-w-[120px] text-[11.5px] leading-tight text-ink-3">{caption}</span>}
      </div>
    </div>
  )
}

/** A card around a dial, with a quiet line and one black round button at its foot. */
export function DialCard({
  title,
  to,
  toLabel,
  dial,
  foot,
  action,
}: {
  title: string
  to?: string
  toLabel?: string
  dial: ReactNode
  foot?: ReactNode
  action?: ReactNode
}) {
  return (
    <Panel className="flex h-full flex-col">
      <PanelHeader title={title} to={to} toLabel={toLabel} />
      <div className="flex flex-1 items-center justify-center px-5 pb-2">{dial}</div>
      {(foot || action) && (
        <div className="flex items-center justify-between gap-3 px-5 pb-5 sm:px-6">
          <div className="min-w-0 text-[12.5px] leading-snug text-ink-3">{foot}</div>
          {action}
        </div>
      )}
    </Panel>
  )
}

/** The black round button at a card's foot: it opens what the card is about. */
export function RoundAction({ to, label, icon = 'arrowUpRight', onClick }: { to?: string; label: string; icon?: IconName; onClick?: () => void }) {
  const cls = 'flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#1E1B16] text-white shadow-glow transition-transform duration-200 hover:scale-105 active:scale-95'
  if (to) {
    return (
      <Link to={to} aria-label={label} title={label} className={cls}>
        <Icon name={icon} className="h-[18px] w-[18px]" />
      </Link>
    )
  }
  return (
    <button type="button" onClick={onClick} aria-label={label} title={label} className={cls}>
      <Icon name={icon} className="h-[18px] w-[18px]" />
    </button>
  )
}
