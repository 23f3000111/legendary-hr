import { motion } from 'framer-motion'
import type { ReactNode } from 'react'
import { Count } from './Badge'

export interface TabItem<T extends string> {
  value: T
  label: ReactNode
  count?: number
}

/** Tabs along the top of a page or panel. The underline moves to show what changed. */
export function Tabs<T extends string>({
  items,
  value,
  onChange,
  id,
}: {
  items: TabItem<T>[]
  value: T
  onChange: (v: T) => void
  /** Distinguishes two tab rows on one page, so their underlines do not swap. */
  id: string
}) {
  return (
    <div role="tablist" className="scroll-x flex gap-1 border-b border-line">
      {items.map((t) => {
        const active = t.value === value
        return (
          <button
            key={t.value}
            role="tab"
            aria-selected={active}
            onClick={() => onChange(t.value)}
            className={`relative flex shrink-0 items-center gap-1.5 px-3 pb-2.5 pt-1 text-[13px] font-medium transition-colors ${
              active ? 'text-primary-deep' : 'text-ink-2 hover:text-ink'
            }`}
          >
            {t.label}
            {t.count !== undefined && <Count n={t.count} tone={active ? 'critical' : 'neutral'} />}
            {active && (
              <motion.span
                layoutId={`tab-${id}`}
                className="absolute inset-x-2 -bottom-px h-[2px] rounded-full bg-grad-command"
                transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              />
            )}
          </button>
        )
      })}
    </div>
  )
}
