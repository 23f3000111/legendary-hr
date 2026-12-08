import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Icon, type IconName } from './icons'

export type TileTone = 'emerald' | 'teal' | 'sky' | 'violet' | 'plain'

/**
 * The four looks of a figure along a row, always in this order: ink, honey,
 * hatched, outlined. The names are the old ones, kept so callers stay put.
 */
const LOOK: Record<TileTone, { box: string; label: string; foot: string }> = {
  emerald: { box: 'bg-[#1E1B16] text-white shadow-tile', label: 'text-white/70', foot: 'text-white/70' },
  teal: { box: 'bg-honey text-[#1E1B16] shadow-tile', label: 'text-[#1E1B16]/70', foot: 'text-[#1E1B16]/70' },
  sky: { box: 'hatch-ink text-ink ring-1 ring-line-strong/70', label: 'text-ink-2', foot: 'text-ink-2' },
  violet: { box: 'bg-transparent text-ink ring-1 ring-ink/20', label: 'text-ink-2', foot: 'text-ink-3' },
  plain: { box: 'panel text-ink', label: 'text-ink-3', foot: 'text-ink-3' },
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
 * A headline figure. Given `to` or `onClick`, the whole tile opens what is
 * behind the number, as the client asked of every figure in the CRM.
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
  const look = LOOK[tone]
  const className = `relative block overflow-hidden rounded-card px-5 py-4 text-left ${look.box} ${
    to || onClick ? 'transition-transform duration-200 ease-luxe hover:-translate-y-0.5 active:translate-y-0' : ''
  }`

  const body = (
    <>
      <div className="relative flex items-start justify-between gap-2">
        <p className={`text-[13px] ${look.label}`}>{label}</p>
        {icon && <Icon name={icon} className={`h-4 w-4 shrink-0 ${look.label}`} />}
      </div>
      <p className="relative mt-3 font-display text-[34px] font-light leading-none tracking-[-0.03em]">
        {format(shown)}
        {suffix && <span className={`ml-2 text-[14px] font-normal tracking-normal ${look.foot}`}>{suffix}</span>}
      </p>
      <div className="relative mt-2.5 flex items-center gap-2">
        {footnote && <span className={`text-[12.5px] leading-snug ${look.foot}`}>{footnote}</span>}
        {(to || onClick) && <Icon name="arrowUpRight" className={`ml-auto h-4 w-4 shrink-0 ${look.label}`} />}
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
