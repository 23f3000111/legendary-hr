import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Icon, type IconName } from '../ui/icons'

export type SplitLook = 'ink' | 'honey' | 'hatch' | 'outline'

export interface SplitPart {
  label: string
  value: number
  look: SplitLook
  /** The unit, for the tooltip: "people". */
  unit?: string
  /** The value as words, when a bare number will not do: "RM 74,210". */
  display?: string
}

export interface Figure {
  value: ReactNode
  label: string
  icon: IconName
  to?: string
  onClick?: () => void
}

const LOOK: Record<SplitLook, string> = {
  ink: 'bg-[#1E1B16] text-white',
  honey: 'bg-honey text-[#1E1B16]',
  hatch: 'hatch-ink text-ink ring-1 ring-inset ring-line-strong/80',
  outline: 'text-ink ring-1 ring-inset ring-ink/25',
}

/**
 * One whole split into its parts, as a row of pills whose widths are their
 * shares. Each part's name sits above it; its share is printed inside when
 * the pill is wide enough, and hover or focus gives the count.
 */
export function SplitBar({ parts, label }: { parts: SplitPart[]; label: string }) {
  const total = parts.reduce((a, p) => a + p.value, 0)
  const shown = parts.filter((p) => p.value > 0)
  return (
    <figure aria-label={`${label}: ${parts.map((p) => `${p.label} ${p.display ?? p.value}`).join(', ')}`} className="min-w-0">
      <figcaption className="sr-only">{label}</figcaption>
      <div className="flex w-full gap-1.5">
        {shown.map((p) => {
          const share = total ? p.value / total : 0
          const pct = Math.round(share * 100)
          return (
            // Never narrower than its own name: a small part keeps its label and prints its true share inside.
            <div key={p.label} className="group relative" style={{ flexGrow: p.value, flexBasis: 0, minWidth: Math.max(52, Math.ceil(p.label.length * 6.9) + 6) }}>
              <p className="mb-1.5 whitespace-nowrap text-[12.5px] text-ink-2">
                {p.label}
              </p>
              <div
                tabIndex={0}
                aria-label={`${p.label}: ${p.display ?? `${p.value} ${p.unit ?? ''}`}, ${pct}%`}
                className={`flex h-[30px] items-center rounded-full px-3 text-[12px] font-medium outline-none ${LOOK[p.look]}`}
              >
                {share >= 0.08 ? `${pct}%` : ''}
              </div>
              <span
                role="tooltip"
                className="pointer-events-none absolute left-0 top-[52px] z-10 hidden whitespace-nowrap rounded-full bg-[#1E1B16] px-3 py-1 text-[12px] text-white shadow-lift group-focus-within:block group-hover:block"
              >
                {p.display ?? `${p.value} ${p.unit ?? ''}`} · {pct}%
              </span>
            </div>
          )
        })}
      </div>
    </figure>
  )
}

function FigureItem({ f }: { f: Figure }) {
  const inner = (
    <>
      <span className="block font-display text-[40px] font-light leading-none tracking-[-0.035em] text-ink sm:text-[50px]">{f.value}</span>
      <span className="mt-1.5 flex items-center gap-1.5 text-[12.5px] text-ink-3">
        <Icon name={f.icon} className="h-3.5 w-3.5" />
        {f.label}
      </span>
    </>
  )
  const cls = 'block text-left transition-opacity hover:opacity-75'
  if (f.to) {
    return (
      <Link to={f.to} className={cls}>
        {inner}
      </Link>
    )
  }
  if (f.onClick) {
    return (
      <button type="button" onClick={f.onClick} className={cls}>
        {inner}
      </button>
    )
  }
  return <div>{inner}</div>
}

/**
 * A home screen's opening: the greeting, large and light; under it the day's
 * whole split into its parts, and a few figures on the right.
 */
export function Hello({
  kicker,
  title,
  aside,
  split,
  splitLabel,
  figures,
}: {
  kicker?: ReactNode
  title: ReactNode
  aside?: ReactNode
  split: SplitPart[]
  splitLabel: string
  figures: Figure[]
}) {
  return (
    <section className="mb-5 sm:mb-6">
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-2">
        <div className="min-w-0">
          {kicker && <p className="mb-1 text-[13.5px] text-ink-3">{kicker}</p>}
          <h1 className="font-display text-[36px] font-light leading-[1.04] tracking-[-0.03em] text-ink sm:text-[54px]">{title}</h1>
        </div>
        {aside && <div className="flex flex-wrap items-center gap-2 pb-1.5">{aside}</div>}
      </div>
      <div className="mt-5 grid items-end gap-x-10 gap-y-5 lg:grid-cols-[minmax(0,1fr)_auto]">
        <SplitBar parts={split} label={splitLabel} />
        <div className="flex items-end gap-7 sm:gap-9">
          {figures.map((f) => (
            <FigureItem key={f.label} f={f} />
          ))}
        </div>
      </div>
    </section>
  )
}
