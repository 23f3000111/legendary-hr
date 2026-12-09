import { Link } from 'react-router-dom'
import { Icon } from '../ui/icons'
import { AvatarStack } from '../ui/Avatar'
import { addDays, daysBetween, DAYS, formatShort, MONTHS, weekday } from '../../domain/dates'
import { layoutLanes } from '../../lib/lanes'
import type { ChipLook, WeekEvent } from '../../store/week'
import type { ISODate } from '../../domain/types'

const CHIP: Record<ChipLook, { box: string; sub: string }> = {
  ink: { box: 'bg-[#1E1B16] text-white', sub: 'text-white/60' },
  honey: { box: 'bg-honey text-[#1E1B16]', sub: 'text-[#1E1B16]/65' },
  light: { box: 'bg-sunken text-ink', sub: 'text-ink-3' },
  outline: { box: 'bg-surface text-ink ring-1 ring-inset ring-line-strong', sub: 'text-ink-3' },
  hatch: { box: 'hatch-ink text-ink ring-1 ring-inset ring-line-strong', sub: 'text-ink-2' },
  alert: { box: 'bg-critical-soft text-critical', sub: 'text-critical/80' },
}

const MAX_LANES = 7

/** `fill`: stretch to the lane's height, on the week grid; a phone's list lets chips size themselves. */
function Chip({ e, fill = false }: { e: WeekEvent; fill?: boolean }) {
  const look = CHIP[e.look]
  const body = (
    <span className={`flex min-w-0 items-center gap-2 rounded-[14px] px-2.5 py-1.5 ${fill ? 'h-full' : ''} ${look.box}`}>
      {e.icon && <Icon name={e.icon} className="h-3.5 w-3.5 shrink-0 opacity-80" />}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[12px] font-medium leading-tight">{e.title}</span>
        {e.sub && <span className={`block truncate text-[10.5px] leading-tight ${look.sub}`}>{e.sub}</span>}
      </span>
      {e.people && e.people.length > 0 && e.look !== 'light' && e.look !== 'hatch' && <AvatarStack people={e.people} max={3} />}
    </span>
  )
  return e.link ? (
    <Link to={e.link} title={`${e.title}${e.sub ? `, ${e.sub}` : ''}`} className={`block transition-opacity hover:opacity-85 ${fill ? 'h-full' : ''}`}>
      {body}
    </Link>
  ) : (
    <span title={`${e.title}${e.sub ? `, ${e.sub}` : ''}`} className={`block ${fill ? 'h-full' : ''}`}>
      {body}
    </span>
  )
}

const rangeWords = (monday: ISODate) => {
  const sunday = addDays(monday, 6)
  const m1 = MONTHS[Number(monday.slice(5, 7)) - 1]
  const m2 = MONTHS[Number(sunday.slice(5, 7)) - 1]
  return m1 === m2 ? `${Number(monday.slice(8))} – ${Number(sunday.slice(8))} ${m2}` : `${Number(monday.slice(8))} ${m1} – ${Number(sunday.slice(8))} ${m2}`
}

/**
 * A week across, Monday to Sunday: today's date in a black circle, and the
 * week's events as chips spanning their days, each on the first free lane.
 * On a phone it becomes a list, day by day.
 */
export function WeekCalendar({
  monday,
  today,
  events,
  onWeek,
  onDay,
  empty = 'A quiet week: nothing on the calendar.',
}: {
  monday: ISODate
  today: ISODate
  events: WeekEvent[]
  onWeek: (delta: number) => void
  /** Opens a day: each store and each member on it. */
  onDay?: (date: ISODate) => void
  empty?: string
}) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(monday, i))
  const spans = events.map((e) => ({ start: Math.max(0, daysBetween(monday, e.from)), end: Math.min(6, daysBetween(monday, e.to)) }))
  const lanes = layoutLanes(spans)
  const laneCount = Math.min(MAX_LANES, Math.max(0, ...lanes.map((l) => l + 1)))
  const hidden = lanes.filter((l) => l >= MAX_LANES).length
  const todayCol = days.indexOf(today)

  return (
    <div className="px-5 pb-5 sm:px-6">
      <div className="mb-3 flex items-center justify-between gap-2 text-[12.5px]">
        <button onClick={() => onWeek(-1)} className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-ink-3 transition-colors hover:bg-sunken hover:text-ink">
          <Icon name="chevronLeft" className="h-3.5 w-3.5" />
          {formatShort(addDays(monday, -7))}
        </button>
        <span className="font-display text-[16px] text-ink">{rangeWords(monday)}</span>
        <button onClick={() => onWeek(1)} className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-ink-3 transition-colors hover:bg-sunken hover:text-ink">
          {formatShort(addDays(monday, 7))}
          <Icon name="chevronRight" className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Laptop and up: the week across. */}
      <div className="relative hidden sm:block">
        {todayCol >= 0 && (
          <span
            aria-hidden="true"
            className="absolute inset-y-0 rounded-[16px] bg-honey-soft/35"
            style={{ left: `calc(${(todayCol / 7) * 100}% + 2px)`, width: `calc(${100 / 7}% - 4px)` }}
          />
        )}
        <div className="relative grid grid-cols-7 gap-1 pb-2">
          {days.map((d) => {
            const head = (
              <>
                <span className="text-[11.5px] text-ink-3">{DAYS[weekday(d)]}</span>
                <span
                  className={`flex h-8 w-8 items-center justify-center rounded-full text-[14px] transition-colors ${
                    d === today ? 'bg-[#1E1B16] font-medium text-white' : 'text-ink group-hover:bg-honey-soft'
                  }`}
                >
                  {Number(d.slice(8))}
                </span>
              </>
            )
            return onDay ? (
              <button key={d} onClick={() => onDay(d)} title="See each store and each member" className="group flex flex-col items-center gap-1 rounded-[14px] pt-1.5 text-center">
                {head}
              </button>
            ) : (
              <div key={d} className="flex flex-col items-center gap-1 pt-1.5 text-center">
                {head}
              </div>
            )
          })}
        </div>
        {onDay && (
          <div className="absolute inset-x-0 bottom-0 top-[70px] grid grid-cols-7 gap-1" aria-hidden="true">
            {days.map((d) => (
              <button key={d} tabIndex={-1} onClick={() => onDay(d)} className="rounded-[14px] transition-colors hover:bg-honey-soft/30" />
            ))}
          </div>
        )}
        {events.length === 0 ? (
          <p className="pointer-events-none relative py-6 text-center text-[13px] text-ink-3">{empty}</p>
        ) : (
          <div className="pointer-events-none relative grid grid-cols-7 gap-x-1 gap-y-1.5 pb-1" style={{ gridTemplateRows: `repeat(${laneCount}, minmax(38px, auto))` }}>
            {events.map((e, i) =>
              lanes[i] >= MAX_LANES ? null : (
                <div key={e.id} className="pointer-events-auto min-w-0" style={{ gridColumn: `${spans[i].start + 1} / ${spans[i].end + 2}`, gridRow: lanes[i] + 1 }}>
                  <Chip e={e} fill />
                </div>
              ),
            )}
          </div>
        )}
        {hidden > 0 && <p className="relative mt-1 text-[12px] text-ink-3">And {hidden} more this week.</p>}
      </div>

      {/* A phone: the week as a list, day by day. */}
      <ol className="space-y-3 sm:hidden">
        {days.map((d) => {
          const on = events.filter((e) => e.from <= d && e.to >= d)
          return (
            <li key={d} className="flex gap-3">
              <span
                role={onDay ? 'button' : undefined}
                tabIndex={onDay ? 0 : undefined}
                onClick={onDay ? () => onDay(d) : undefined}
                className={`flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-full text-[10px] leading-none ${onDay ? 'cursor-pointer' : ''} ${
                  d === today ? 'bg-[#1E1B16] text-white' : 'bg-sunken text-ink-2'
                }`}
              >
                <span>{DAYS[weekday(d)]}</span>
                <span className="mt-0.5 text-[13px] font-medium">{Number(d.slice(8))}</span>
              </span>
              <div className="min-w-0 flex-1 space-y-1.5">
                {on.length === 0 ? <p className="pt-2.5 text-[12.5px] text-ink-3">Nothing on.</p> : on.map((e) => <Chip key={e.id} e={e} />)}
              </div>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
