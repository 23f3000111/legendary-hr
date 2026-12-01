import type { ReactNode } from 'react'

/** A page's title, one factual line under it, and its actions on the right. */
export function PageHeader({
  kicker,
  title,
  meta,
  actions,
}: {
  kicker?: ReactNode
  title: ReactNode
  meta?: ReactNode
  actions?: ReactNode
}) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-3 sm:mb-6">
      <div className="min-w-0">
        {kicker && <p className="mb-1 text-[12px] font-medium text-primary">{kicker}</p>}
        <h1 className="page-title text-ink">{title}</h1>
        {meta && <p className="mt-1.5 max-w-2xl text-[13px] leading-relaxed text-ink-2">{meta}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}
