import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Icon, type IconName } from './icons'

export type TileTone = 'emerald' | 'teal' | 'sky' | 'violet' | 'plain'

const GRADIENT: Record<Exclude<TileTone, 'plain'>, string> = {
  emerald: 'bg-grad-emerald',
  teal: 'bg-grad-teal',
  sky: 'bg-grad-sky',
  violet: 'bg-grad-violet',
}

/** Counts to a value once. Numbers arriving rather than appearing is the KPI row's one motion. */
function useCountUp(target: number, duration = 820): number {
  const [value, setValue] = useState(target)
  const from = useRef(target)
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setValue(target)
      from.current = target
      return
    }
    const start = performance.now()
    const origin = from.current
    let raf = 0
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration)
      const eased = 1 - Math.pow(1 - t, 3)
      setValue(t < 1 ? origin + (target - origin) * eased : target)
      if (t < 1) raf = requestAnimationFrame(tick)
      else from.current = target
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [target, duration])
  return value
}

/**
 * A headline figure. Toned tiles are gradient blocks with white type; `plain`
 * is glass. Given `to` or `onClick`, the whole tile opens what is behind the
 * number, as the client asked of every figure in the CRM.
 */
export function StatTile({
  label,
  value,
  format = (n) => String(Math.round(n)),
  footnote,
  tone = 'plain',
  icon,
  to,
  onClick,
  suffix,
}: {
  label: string
  value: number
  format?: (n: number) => string
  footnote?: ReactNode
  tone?: TileTone
  icon?: IconName
  to?: string
  onClick?: () => void
  /** Small text after the figure: "of 28". */
  suffix?: string
}) {
  const shown = useCountUp(value)
  const toned = tone !== 'plain'
  const className = `relative block overflow-hidden rounded-2xl px-4 py-3.5 text-left ${
    toned ? `${GRADIENT[tone]} text-white shadow-tile` : 'border border-line bg-surface/85 shadow-glass backdrop-blur-xl'
  } ${
    to || onClick
      ? 'transition-all duration-200 ease-luxe hover:-translate-y-0.5 hover:brightness-[1.04] active:translate-y-0'
      : ''
  }`

  const body = (
    <>
      {toned && (
        <span aria-hidden="true" className="pointer-events-none absolute -right-8 -top-10 h-24 w-24 rounded-full bg-white/20 blur-2xl" />
      )}
      <div className="relative flex items-start justify-between gap-2">
        <p className={`eyebrow ${toned ? 'text-white/80' : ''}`}>{label}</p>
        {icon && <Icon name={icon} className={`h-4 w-4 shrink-0 ${toned ? 'text-white/65' : 'text-ink-3'}`} />}
      </div>
      <p className={`readout relative mt-2 font-display text-[26px] font-semibold leading-none tracking-tight ${toned ? 'text-white' : 'text-ink'}`}>
        {format(shown)}
        {suffix && <span className={`ml-1.5 font-sans text-[13px] font-medium ${toned ? 'text-white/75' : 'text-ink-3'}`}>{suffix}</span>}
      </p>
      <div className="relative mt-2 flex items-center gap-2">
        {footnote && <span className={`text-[11.5px] leading-snug ${toned ? 'text-white/80' : 'text-ink-3'}`}>{footnote}</span>}
        {(to || onClick) && (
          <Icon name="chevronRight" className={`ml-auto h-3.5 w-3.5 shrink-0 ${toned ? 'text-white/75' : 'text-ink-3'}`} />
        )}
      </div>
    </>
  )

  if (to) {
    return (
      <Link to={to} className={className}>
        {body}
      </Link>
    )
  }
  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={`${className} w-full`}>
        {body}
      </button>
    )
  }
  return <div className={className}>{body}</div>
}
