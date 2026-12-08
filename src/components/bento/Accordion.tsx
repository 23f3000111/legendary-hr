import { useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Icon } from '../ui/icons'

export interface Fold {
  id: string
  title: ReactNode
  /** A figure on the closed row: "RM 812,340". */
  value?: ReactNode
  body: ReactNode
}

/** Rows that open one at a time to show their lines: the benefits-list shape. */
export function Accordion({ items, defaultOpen }: { items: Fold[]; defaultOpen?: string }) {
  const [open, setOpen] = useState<string | null>(defaultOpen ?? null)
  return (
    <ul className="px-2 pb-2">
      {items.map((it) => {
        const isOpen = open === it.id
        return (
          <li key={it.id} className="border-b border-line/70 last:border-0">
            <button
              onClick={() => setOpen(isOpen ? null : it.id)}
              aria-expanded={isOpen}
              className="flex w-full items-center gap-3 rounded-[16px] px-3 py-3 text-left transition-colors hover:bg-sunken/60"
            >
              <span className="min-w-0 flex-1 truncate text-[14px] text-ink">{it.title}</span>
              {it.value !== undefined && <span className="readout shrink-0 text-[13px] text-ink-2">{it.value}</span>}
              <Icon name="chevronDown" className={`h-4 w-4 shrink-0 text-ink-3 transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`} />
            </button>
            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                  className="overflow-hidden"
                >
                  <div className="px-3 pb-3 pt-0.5 text-[13px] text-ink-2">{it.body}</div>
                </motion.div>
              )}
            </AnimatePresence>
          </li>
        )
      })}
    </ul>
  )
}

/** A label and its figure on one line, inside an open fold. */
export function FoldLine({ label, value }: { label: ReactNode; value: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-1">
      <span className="text-ink-3">{label}</span>
      <span className="readout text-right text-ink">{value}</span>
    </div>
  )
}
