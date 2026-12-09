import { useState, type ReactNode } from 'react'
import { Icon } from './ui/icons'
import { addMonths, DAYS, formatMonth, monthDays, monthOf, weekday } from '../domain/dates'
import type { ISODate, Month } from '../domain/types'

/** How a day looks on the calendar, and the word that says so. */
export interface DayMark {
  tone: 'leave' | 'waiting' | 'holiday' | 'off' | 'pay' | 'alert'
  label: string
}

const TONE: Record<DayMark['tone'], string> = {
  leave: 'bg-info text-white',
  waiting: 'hatch text-warn ring-1 ring-inset ring-warn/30',
  holiday: 'bg-good text-white',
  off: 'bg-sunken text-ink-3',
  pay: 'bg-[#1E1B16] text-white',
  alert: 'bg-critical-soft text-critical',
}

/**
 * A month of days. As a picker it takes a click (or two, for a range); as a
 * display it colours each day by `mark` and says why underneath.
 */
export function MonthCalendar({
  month,
  onMonth,
  from,
  to,
  onPick,
  min,
  today,
  mark,
  footer,
  size = 'md',
}: {
  month: Month
  onMonth: (m: Month) => void
  from?: ISODate | null
  to?: ISODate | null
  onPick?: (date: ISODate) => void
  min?: ISODate
  today: ISODate
  mark?: (date: ISODate) => DayMark | undefined
  footer?: ReactNode
  size?: 'sm' | 'md'
}) {
  const days = monthDays(month)
  const pad = (weekday(days[0]) + 6) % 7
  const cell = size === 'sm' ? 'h-9 text-[12.5px]' : 'h-11 text-[13.5px]'
  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <button type="button" onClick={() => onMonth(addMonths(month, -1))} aria-label="The month before" className="rounded-full p-1.5 text-ink-2 hover:bg-sunken hover:text-ink">
          <Icon name="chevronLeft" className="h-4 w-4" />
        </button>
        <span className="font-display text-[16px] text-ink">{formatMonth(month)}</span>
        <button type="button" onClick={() => onMonth(addMonths(month, 1))} aria-label="The month after" className="rounded-full p-1.5 text-ink-2 hover:bg-sunken hover:text-ink">
          <Icon name="chevronRight" className="h-4 w-4" />
        </button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-[11px] text-ink-3">
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
          <span key={d}>{d}</span>
        ))}
      </div>
      <div className="mt-1 grid grid-cols-7 gap-1">
        {Array.from({ length: pad }, (_, i) => (
          <span key={`p${i}`} />
        ))}
        {days.map((d) => {
          const m = mark?.(d)
          const inRange = from && to && d >= from && d <= to
          const edge = d === from || d === to
          const disabled = !!min && d < min
          const look = edge ? 'bg-[#1E1B16] text-white' : inRange ? 'bg-honey-soft text-ink' : m ? TONE[m.tone] : 'text-ink hover:bg-sunken'
          const inner = (
            <span className={`flex ${cell} w-full items-center justify-center rounded-full ${look} ${d === today && !edge ? 'ring-2 ring-[#1E1B16]/70 ring-offset-1 ring-offset-surface' : ''}`}>
              {Number(d.slice(8))}
            </span>
          )
          const title = `${DAYS[weekday(d)]} ${Number(d.slice(8))}${m ? `: ${m.label}` : ''}`
          return onPick ? (
            <button key={d} type="button" disabled={disabled} onClick={() => onPick(d)} title={title} className="disabled:cursor-not-allowed disabled:opacity-30">
              {inner}
            </button>
          ) : (
            <span key={d} title={title}>
              {inner}
            </span>
          )
        })}
      </div>
      {footer}
    </div>
  )
}

/**
 * Two clicks on one calendar: the first day, then the last. A single click
 * twice on the same day picks that one day.
 */
export function RangePicker({
  from,
  to,
  onChange,
  min,
  today,
  mark,
}: {
  from: ISODate
  to: ISODate
  onChange: (from: ISODate, to: ISODate) => void
  min?: ISODate
  today: ISODate
  mark?: (date: ISODate) => DayMark | undefined
}) {
  const [month, setMonth] = useState<Month>(monthOf(from))
  const [picking, setPicking] = useState<'from' | 'to'>('from')
  return (
    <MonthCalendar
      month={month}
      onMonth={setMonth}
      from={from}
      to={to}
      min={min}
      today={today}
      mark={mark}
      size="sm"
      onPick={(d) => {
        if (picking === 'from' || d < from) {
          onChange(d, d)
          setPicking('to')
        } else {
          onChange(from, d)
          setPicking('from')
        }
      }}
      footer={<p className="mt-2 text-[12px] text-ink-3">{picking === 'to' ? 'Now pick the last day.' : 'Pick the first day, then the last.'}</p>}
    />
  )
}

/** One day on a calendar, for a last day at work or the like. */
export function DatePicker({ value, onChange, min, today }: { value: ISODate; onChange: (d: ISODate) => void; min?: ISODate; today: ISODate }) {
  const [month, setMonth] = useState<Month>(monthOf(value))
  return <MonthCalendar month={month} onMonth={setMonth} from={value} to={value} min={min} today={today} size="sm" onPick={onChange} />
}
