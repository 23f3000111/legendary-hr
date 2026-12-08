import { motion } from 'framer-motion'
import type { ReactNode } from 'react'

export interface TabItem<T extends string> {
  value: T
  label: ReactNode
  count?: number
}

/**
 * Pills along the top of a page or panel: the chosen one is black, and the
 * black slides across to show what changed. A count rides beside its label.
 */
export function Tabs<T extends string>({
  items,
  value,
  onChange,
  id,
}: {
  items: TabItem<T>[]
  value: T
  onChange: (v: T) => void
  /** Distinguishes two tab rows on one page, so their pills do not swap. */
  id: string
}) {
  return (
    <div role="tablist" className="scroll-x flex gap-1.5 py-0.5">
      {items.map((t) => {
        const active = t.value === value
        return (
          <button
            key={t.value}
            role="tab"
            aria-selected={active}
            onClick={() => onChange(t.value)}
            className={`relative flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-medium transition-colors duration-200 ${
              active ? 'text-on-primary' : 'bg-surface/70 text-ink-2 ring-1 ring-line hover:text-ink hover:ring-line-strong'
            }`}
          >
            {active && (
              <motion.span
                layoutId={`tab-${id}`}
                className="absolute inset-0 rounded-full bg-primary"
                transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
              />
            )}
            <span className="relative">{t.label}</span>
            {t.count !== undefined && t.count > 0 && (
              <span className={`readout relative text-[11px] ${active ? 'text-on-primary/65' : 'rounded-full bg-honey px-1.5 leading-[17px] text-[#1E1B16]'}`}>
                {t.count}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}

/**
 * Filter chips with a count each, as a list's own header: "Everyone 40".
 * Counts are quiet here — they describe the list, they do not ask for work.
 */
export function FilterChips<T extends string>({
  items,
  value,
  onChange,
  id,
}: {
  items: { value: T; label: ReactNode; count?: number }[]
  value: T
  onChange: (v: T) => void
  id: string
}) {
  return (
    <div role="radiogroup" className="scroll-x flex gap-1.5 py-0.5">
      {items.map((t) => {
        const active = t.value === value
        return (
          <button
            key={t.value}
            role="radio"
            aria-checked={active}
            onClick={() => onChange(t.value)}
            className={`relative flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-medium transition-colors duration-200 ${
              active ? 'text-on-primary' : 'bg-surface/70 text-ink-2 ring-1 ring-line hover:text-ink hover:ring-line-strong'
            }`}
          >
            {active && (
              <motion.span
                layoutId={`chips-${id}`}
                className="absolute inset-0 rounded-full bg-primary"
                transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
              />
            )}
            <span className="relative">{t.label}</span>
            {t.count !== undefined && (
              <span className={`readout relative text-[11px] ${active ? 'text-on-primary/60' : 'text-ink-3'}`}>{t.count}</span>
            )}
          </button>
        )
      })}
    </div>
  )
}
