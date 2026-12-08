import { useState, type ReactNode } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Icon, type IconName } from '../ui/icons'

export interface CheckItem {
  id: string
  label: string
  sub?: string
  icon?: IconName
  done: boolean
  /** Ticks the item; returns false when the store refused. Absent when it is someone else's. */
  onTick?: () => boolean
  /** Whose it is, when it is not the viewer's: "Kelly". */
  owner?: string
}

/** A small burst of honey and paper from a tick: the one celebration in the app. */
function Burst() {
  const bits = Array.from({ length: 12 }, (_, i) => {
    const a = (i / 12) * Math.PI * 2 + (i % 2 ? 0.2 : -0.1)
    const d = 22 + (i % 3) * 9
    return { x: Math.cos(a) * d, y: Math.sin(a) * d, r: (i * 47) % 180, c: ['#F0B23C', '#F8F3E9', '#E8D3DA', '#D9E2CB'][i % 4], w: i % 3 === 0 ? 6 : 4 }
  })
  return (
    <span aria-hidden="true" className="pointer-events-none absolute inset-0 flex items-center justify-center">
      {bits.map((b, i) => (
        <motion.span
          key={i}
          className="absolute block rounded-[1px]"
          style={{ width: b.w, height: b.w === 6 ? 3 : 4, background: b.c }}
          initial={{ x: 0, y: 0, opacity: 1, rotate: 0, scale: 1 }}
          animate={{ x: b.x, y: b.y, opacity: 0, rotate: b.r, scale: 0.7 }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        />
      ))}
    </span>
  )
}

function Row({ item }: { item: CheckItem }) {
  const reduce = useReducedMotion()
  const [burst, setBurst] = useState(0)
  const canTick = !item.done && !!item.onTick
  return (
    <li className="flex items-center gap-3 py-2">
      <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${item.done ? 'bg-sunken/60 text-ink-3' : 'bg-sunken text-ink-2'}`}>
        <Icon name={item.icon ?? 'check'} className="h-4 w-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className={`block truncate text-[13.5px] leading-snug ${item.done ? 'text-ink-3 line-through decoration-ink-3/60' : 'text-ink'}`}>{item.label}</span>
        {item.sub && <span className="block truncate text-[11.5px] text-ink-3">{item.sub}</span>}
      </span>
      {item.done ? (
        <span className="relative flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-honey text-[#1E1B16]" aria-label="Done">
          <Icon name="check" className="h-4 w-4" strokeWidth={2.4} />
          <AnimatePresence>{burst > 0 && !reduce && <Burst key={burst} />}</AnimatePresence>
        </span>
      ) : canTick ? (
        <button
          onClick={() => {
            if (item.onTick!()) setBurst((n) => n + 1)
          }}
          aria-label={`Mark "${item.label}" done`}
          className="h-7 w-7 shrink-0 rounded-full border-[1.5px] border-line-strong transition-colors hover:border-honey hover:bg-honey/15"
        />
      ) : (
        <span className="shrink-0 rounded-full bg-sunken px-2.5 py-1 text-[11px] text-ink-2">{item.owner}</span>
      )}
    </li>
  )
}

export interface Phase {
  label: string
  done: number
  total: number
}

/** A few pills along a top edge, one per part of a job: honey when done, ink while under way. */
export function Phases({ phases, selected, onSelect }: { phases: Phase[]; selected?: number; onSelect?: (i: number) => void }) {
  return (
    <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${phases.length}, minmax(0, 1fr))` }}>
      {phases.map((p, i) => {
        const pct = p.total ? Math.round((p.done / p.total) * 100) : 0
        const inside = pct >= 45
        const pill = (
          <>
            <p className="readout mb-1.5 text-left text-[11.5px] text-ink-3">{pct}%</p>
            <div
              className={`relative h-8 overflow-hidden rounded-full bg-ink/[0.07] ${selected === i ? 'ring-2 ring-ink/70 ring-offset-2 ring-offset-surface' : ''}`}
              role="img"
              aria-label={`${p.label}: ${p.done} of ${p.total} done`}
            >
              <span className={`absolute inset-y-0 left-0 rounded-full ${pct === 100 ? 'bg-honey' : 'bg-[#1E1B16]'}`} style={{ width: `${pct}%` }} />
              <span
                className={`relative flex h-full items-center truncate pr-3 text-[12px] font-medium ${
                  inside ? (pct === 100 ? 'pl-3 text-[#1E1B16]' : 'pl-3 text-white') : 'text-ink-2'
                }`}
                style={inside ? undefined : { paddingLeft: `calc(${pct}% + 8px)` }}
              >
                {p.label}
              </span>
            </div>
          </>
        )
        return onSelect ? (
          <button key={p.label} type="button" onClick={() => onSelect(i)} aria-pressed={selected === i} className="min-w-0">
            {pill}
          </button>
        ) : (
          <div key={p.label} className="min-w-0">
            {pill}
          </div>
        )
      })}
    </div>
  )
}

/**
 * The dark card the client liked: a list to work down, ticked off in honey.
 * Ticking one off throws a small burst, and the count in the corner moves.
 */
export function Checklist({
  title,
  items,
  empty,
  footer,
  figure,
  className = '',
}: {
  title: string
  /** The figure in the corner, when done-of-all is not the right count. */
  figure?: ReactNode
  items: CheckItem[]
  empty?: ReactNode
  footer?: ReactNode
  className?: string
}) {
  const done = items.filter((i) => i.done).length
  return (
    <div className={`on-dark rounded-[24px] p-4 sm:p-5 ${className}`}>
      <div className="mb-1 flex items-baseline justify-between gap-3">
        <p className="text-[15px] font-medium text-ink">{title}</p>
        {items.length > 0 && (
          <p className="readout font-display text-[30px] font-light leading-none tracking-[-0.03em] text-ink">
            {figure ?? `${done}/${items.length}`}
          </p>
        )}
      </div>
      {items.length === 0 ? (
        <div className="py-4 text-[13px] text-ink-3">{empty ?? 'Nothing on the list.'}</div>
      ) : (
        <ul>
          {items.map((i) => (
            <Row key={i.id} item={i} />
          ))}
        </ul>
      )}
      {footer}
    </div>
  )
}
