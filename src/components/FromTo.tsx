import { TextInput } from './ui/Field'
import { addDays, daysBetween } from '../domain/dates'
import type { ISODate } from '../domain/types'

/**
 * From and To, two calendars, as in the CRM: "from this date to that date".
 * The dates are kept in order, and the span is held to `maxDays`.
 */
export function FromTo({
  from,
  to,
  onChange,
  min,
  maxDays = 42,
  label,
}: {
  from: ISODate
  to: ISODate
  onChange: (from: ISODate, to: ISODate) => void
  min?: ISODate
  maxDays?: number
  /** Names the dates for a screen reader: "Roster". */
  label?: string
}) {
  const set = (a: ISODate, b: ISODate) => {
    if (!a || !b) return
    let [f, t] = a <= b ? [a, b] : [b, a]
    if (daysBetween(f, t) >= maxDays) t = addDays(f, maxDays - 1)
    onChange(f, t)
  }
  return (
    <div className="flex flex-wrap items-end gap-2">
      <label className="block">
        <span className="eyebrow mb-1 block">From</span>
        <TextInput
          type="date"
          aria-label={label ? `${label}: from` : 'From'}
          value={from}
          min={min}
          onChange={(e) => set(e.target.value, to)}
          className="h-10 w-[160px] text-[13.5px]"
        />
      </label>
      <label className="block">
        <span className="eyebrow mb-1 block">To</span>
        <TextInput
          type="date"
          aria-label={label ? `${label}: to` : 'To'}
          value={to}
          min={min}
          onChange={(e) => set(from, e.target.value)}
          className="h-10 w-[160px] text-[13.5px]"
        />
      </label>
    </div>
  )
}
