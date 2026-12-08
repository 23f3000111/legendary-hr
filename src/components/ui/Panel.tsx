import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Icon } from './icons'

/**
 * A warm white card floating on the room. Every surface in the app is one of
 * these; `dark` turns one around (the tokens invert inside it), which the app
 * keeps for the lists you work down: decisions, checklists, the week.
 */
export function Panel({
  children,
  className = '',
  as: Tag = 'section',
  id,
  dark = false,
}: {
  children: ReactNode
  className?: string
  as?: 'section' | 'div' | 'article'
  /** So a tile higher up the page can scroll to this panel. */
  id?: string
  dark?: boolean
}) {
  return (
    <Tag id={id} className={`panel scroll-mt-28 ${dark ? 'on-dark' : ''} ${className}`}>
      {children}
    </Tag>
  )
}

/** The round arrow in a card's corner: it opens the page the card summarises. */
export function OpenLink({ to, label }: { to: string; label: string }) {
  return (
    <Link
      to={to}
      aria-label={label}
      title={label}
      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-ink-2 transition-colors duration-200 hover:bg-sunken hover:text-ink"
    >
      <Icon name="arrowUpRight" className="h-4 w-4" />
    </Link>
  )
}

export function PanelHeader({
  eyebrow,
  title,
  meta,
  action,
  to,
  toLabel,
}: {
  eyebrow?: string
  title: ReactNode
  /** A short factual line under the title — never a second title. */
  meta?: ReactNode
  action?: ReactNode
  /** Adds the round arrow that opens the full page. */
  to?: string
  toLabel?: string
}) {
  return (
    // The header wraps rather than overflowing: what sits beside the title stays
    // on its line while it fits, and drops below the title when it does not.
    <header className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3 px-5 pt-5 pb-3 sm:px-6">
      <div className="min-w-[180px] flex-1">
        {eyebrow && <p className="eyebrow mb-1">{eyebrow}</p>}
        <h2 className="font-display text-[18px] font-normal leading-tight tracking-[-0.01em] text-ink">{title}</h2>
        {meta && <p className="mt-1 text-[13px] leading-snug text-ink-3">{meta}</p>}
      </div>
      {(action || to) && (
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {action}
          {to && <OpenLink to={to} label={toLabel ?? 'Open'} />}
        </div>
      )}
    </header>
  )
}

/** Kept for the panels that used to close their header with a hairline: space does that now. */
export function Rule() {
  return null
}

export function PanelBody({
  children,
  className = '',
}: {
  children: ReactNode
  className?: string
}) {
  return <div className={`px-5 py-4 sm:px-6 ${className}`}>{children}</div>
}
