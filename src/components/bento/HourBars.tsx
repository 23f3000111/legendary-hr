import type { ReactNode } from 'react'
import { Panel, PanelHeader } from '../ui/Panel'

export interface Bar {
  key: string
  /** Under the bar: "M", "Jan". */
  label: string
  value: number
  /** For the tooltip: "Mon 7 Dec · 7h 12m · 18 people". */
  detail: string
  /** A day off or a figure still to come: drawn faint. */
  muted?: boolean
}

/**
 * Thin columns, one per day (or month), rising from dots on the baseline. The
 * one the card is about is honey and carries its value; hover gives the rest.
 */
export function HourBars({
  title,
  to,
  toLabel,
  figure,
  figureNote,
  bars,
  highlight,
  format,
  footer,
  scaleTo,
}: {
  title: string
  to?: string
  toLabel?: string
  figure: ReactNode
  figureNote: ReactNode
  bars: Bar[]
  /** The index of the bar the card is about: today, this month. */
  highlight?: number
  format: (n: number) => string
  footer?: ReactNode
  /** The top of the scale, when it should not be the tallest bar: a long day, say. */
  scaleTo?: number
}) {
  const max = Math.max(1, scaleTo ?? 0, ...bars.map((b) => b.value))
  return (
    <Panel className="flex h-full flex-col">
      <PanelHeader title={title} to={to} toLabel={toLabel} />
      <div className="flex items-end gap-2.5 px-5 sm:px-6">
        <span className="font-display text-[38px] font-light leading-none tracking-[-0.035em] text-ink">{figure}</span>
        <span className="pb-1 text-[12.5px] leading-tight text-ink-3">{figureNote}</span>
      </div>
      <div
        className="mt-auto flex h-[168px] items-end justify-between gap-1 px-5 pb-5 pt-9 sm:px-6"
        role="img"
        aria-label={`${title}: ${bars.map((b) => b.detail).join('; ')}`}
      >
        {bars.map((b, i) => {
          const hot = i === highlight
          const pct = b.value > 0 ? Math.max(6, (b.value / max) * 100) : 4
          return (
            <div key={b.key} tabIndex={0} className="group relative flex h-full min-w-0 flex-1 flex-col items-center justify-end outline-none">
              {hot && b.value > 0 && (
                // Anchored just above the bar's tip: the bar area is the column less the dot and label (36px).
                <span className="absolute z-[1] whitespace-nowrap rounded-full bg-honey px-2 py-0.5 text-[11px] font-medium text-[#1E1B16]" style={{ bottom: `calc(42px + (100% - 36px) * ${pct / 100})` }}>
                  {format(b.value)}
                </span>
              )}
              <span className="relative flex w-full flex-1 items-end justify-center">
                <span
                  className={`block w-[5px] rounded-t-full transition-[height] duration-700 ease-luxe ${
                    hot ? 'bg-honey' : b.muted || b.value === 0 ? 'bg-ink/15' : 'bg-[#1E1B16]'
                  }`}
                  style={{ height: `${pct}%` }}
                />
              </span>
              <span
                className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                  hot ? 'bg-honey' : b.muted || b.value === 0 ? 'border border-ink/25 bg-surface' : 'bg-[#1E1B16]'
                }`}
              />
              <span className={`mt-1.5 text-[11.5px] ${hot ? 'font-medium text-ink' : 'text-ink-3'}`}>{b.label}</span>
              <span
                role="tooltip"
                className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 whitespace-nowrap rounded-full bg-[#1E1B16] px-3 py-1 text-[11.5px] text-white shadow-lift group-focus:block group-hover:block"
              >
                {b.detail}
              </span>
            </div>
          )
        })}
      </div>
      {footer}
    </Panel>
  )
}
