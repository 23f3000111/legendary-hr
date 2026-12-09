import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Panel, PanelHeader } from '../ui/Panel'
import { Modal } from '../ui/Modal'
import { Avatar } from '../ui/Avatar'
import { Badge } from '../ui/Badge'
import { Icon } from '../ui/icons'
import { TextInput, SegmentedControl } from '../ui/Field'
import { FilterChips } from '../ui/Tabs'
import { WeekCalendar } from './WeekCalendar'
import { useData } from '../../store/useData'
import { cellOf, dayOf, personOf, townDay, type Ctx } from '../../store/selectors'
import { weekEvents, type WeekKind, type ChipLook } from '../../store/week'
import { cellWords } from '../../pages/me/MyRoster'
import { addDays, addMonths, DAYS_LONG, formatClock, formatDate, formatMonth, monthDays, monthOf, weekday, weekStart } from '../../domain/dates'
import { employedOn } from '../../domain/roster'
import { LEAVE_TYPES } from '../../domain/leave'
import { storesInTown, TOWNS } from '../../data/stores'
import type { HrState, ISODate, Month, Person } from '../../domain/types'

/** How a person stands on a day at the counter: planned, or for today, in, late or not in. */
function stateOn(s: HrState, p: Person, date: ISODate, ctx: Ctx): { text: string; tone: 'good' | 'warn' | 'critical' | 'neutral' } | null {
  if (date !== ctx.today || !p.clocks) return null
  const day = dayOf(s, p.id, date, ctx)
  if (day?.out) return { text: `Done ${formatClock(day.out)}`, tone: 'neutral' }
  if (day?.in) return day.lateMin > 0 ? { text: `Late, in ${formatClock(day.in)}`, tone: 'warn' } : { text: `In ${formatClock(day.in)}`, tone: 'good' }
  if (day?.notIn) return { text: 'Not in yet', tone: 'critical' }
  return { text: 'Later today', tone: 'neutral' }
}

const CHIP_TONE: Record<ChipLook, string> = {
  ink: 'bg-[#1E1B16] text-white',
  honey: 'bg-honey text-[#1E1B16]',
  light: 'bg-sunken text-ink',
  outline: 'bg-surface text-ink ring-1 ring-inset ring-line-strong',
  hatch: 'hatch-ink text-ink ring-1 ring-inset ring-line-strong',
  alert: 'bg-critical-soft text-critical',
}

/**
 * One day, opened from the calendar: every counter with who is on each shift,
 * and every member with where they are.
 */
export function DayModal({ date, ctx, kinds, onClose }: { date: ISODate | null; ctx: Ctx; kinds: WeekKind[]; onClose: () => void }) {
  const s = useData()
  const [view, setView] = useState<'stores' | 'members'>('stores')
  const [town, setTown] = useState<string>('all')
  const [q, setQ] = useState('')
  if (!date) return null
  const events = weekEvents(s, ctx, weekStart(date), kinds.filter((k) => k !== 'leave' && k !== 'gaps')).filter((e) => e.from <= date && e.to >= date)
  const towns = TOWNS.filter((t) => storesInTown(t, date).length > 0)
  const shownTowns = town === 'all' ? towns : towns.filter((t) => t === town)
  const members = s.people
    .filter((p) => p.employee && !p.hidden && p.status !== 'left' && employedOn(p, date))
    .filter((p) => town === 'all' || p.town === town || (town === 'Head office' && !p.town))
    .filter((p) => !q.trim() || p.name.toLowerCase().includes(q.trim().toLowerCase()))
    .sort((a, b) => (a.town ?? '').localeCompare(b.town ?? '') || a.name.localeCompare(b.name))

  return (
    <Modal open onClose={onClose} title={`${DAYS_LONG[weekday(date)]}, ${formatDate(date)}`} subtitle={date === ctx.today ? 'Today, as it stands now.' : date < ctx.today ? 'As it was.' : 'As planned on the roster.'} width="max-w-4xl">
      <div className="space-y-4">
        {events.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {events.map((e) => (
              <span key={e.id} className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] ${CHIP_TONE[e.look]}`}>
                {e.icon && <Icon name={e.icon} className="h-3.5 w-3.5" />}
                {e.title}
                {e.sub ? <span className="opacity-70">· {e.sub}</span> : null}
              </span>
            ))}
          </div>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <SegmentedControl
            value={view}
            onChange={setView}
            options={[
              { value: 'stores', label: 'Each store' },
              { value: 'members', label: 'Each member' },
            ]}
          />
          <FilterChips
            id="day-town"
            value={town}
            onChange={setTown}
            items={[{ value: 'all', label: 'Everywhere' }, ...towns.map((t) => ({ value: t, label: t })), ...(view === 'members' ? [{ value: 'Head office', label: 'Head office' }] : [])]}
          />
        </div>

        {view === 'stores' ? (
          <div className="space-y-5">
            {shownTowns.map((t) => {
              const { cells, coverage } = townDay(s, t, date)
              return (
                <section key={t}>
                  <p className="mb-2 text-[13px] text-ink-3">{t}</p>
                  <div className="grid gap-3 md:grid-cols-2">
                    {storesInTown(t, date).map((store) => {
                      const short = coverage.filter((c) => c.storeId === store.id).reduce((a, c) => a + c.short, 0)
                      const away = [...cells].filter(([, c]) => c.kind === 'leave' && c.underlying?.storeId === store.id).map(([id]) => personOf(s, id)!)
                      return (
                        <div key={store.id} className="rounded-[20px] bg-surface-2 p-4 ring-1 ring-line/70">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="text-[14.5px] font-medium text-ink">{store.shortName}</p>
                              <p className="text-[11.5px] text-ink-3">{store.hours[0]}</p>
                            </div>
                            {short > 0 ? <Badge tone="critical">{short} short</Badge> : <Badge tone="good">Covered</Badge>}
                          </div>
                          <div className="mt-3 space-y-2.5">
                            {store.shifts.map((sh) => {
                              const c = coverage.find((x) => x.storeId === store.id && x.shift === sh.code)
                              const people = (c?.people ?? []).map((id) => personOf(s, id)!).filter(Boolean)
                              return (
                                <div key={sh.code}>
                                  <p className="text-[11.5px] text-ink-3">
                                    {sh.label} · {formatClock(sh.start)} to {formatClock(sh.end)}
                                  </p>
                                  {people.length === 0 ? (
                                    <p className="mt-1 rounded-[12px] bg-critical-soft px-3 py-1.5 text-[12px] text-critical">Nobody on this shift</p>
                                  ) : (
                                    <ul className="mt-1 space-y-1">
                                      {people.map((p) => {
                                        const st = stateOn(s, p, date, ctx)
                                        return (
                                          <li key={p.id} className="flex items-center gap-2">
                                            <Avatar person={p} size="sm" />
                                            <Link to={`/people/${p.id}`} onClick={onClose} className="min-w-0 flex-1 truncate text-[13px] text-ink hover:text-honey-ink">
                                              {p.name}
                                              {p.town !== t ? <span className="text-ink-3"> · lent from {p.town}</span> : null}
                                            </Link>
                                            {st && <Badge tone={st.tone}>{st.text}</Badge>}
                                          </li>
                                        )
                                      })}
                                    </ul>
                                  )}
                                </div>
                              )
                            })}
                          </div>
                          {away.length > 0 && <p className="mt-2.5 text-[11.5px] text-ink-3">Away: {away.map((p) => p.name).join(', ')}.</p>}
                        </div>
                      )
                    })}
                  </div>
                </section>
              )
            })}
          </div>
        ) : (
          <div>
            <div className="relative mb-2 max-w-xs">
              <Icon name="search" className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-3" />
              <TextInput value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a member" className="h-9 pl-9 text-[13px]" aria-label="Find a member" />
            </div>
            <ul className="grid gap-x-4 md:grid-cols-2">
              {members.map((p) => {
                const cell = cellOf(s, p.id, date)
                const w = cellWords(cell)
                const st = cell.kind === 'shift' || cell.kind === 'office' ? stateOn(s, p, date, ctx) : null
                return (
                  <li key={p.id} className="flex items-center gap-3 border-b border-line/60 py-2">
                    <Avatar person={p} size="sm" />
                    <span className="min-w-0 flex-1">
                      <Link to={`/people/${p.id}`} onClick={onClose} className="block truncate text-[13px] text-ink hover:text-honey-ink">
                        {p.name}
                      </Link>
                      <span className="block truncate text-[11.5px] text-ink-3">
                        {cell.kind === 'leave' ? LEAVE_TYPES[cell.type].label : w.title || 'Not working'}
                        {w.detail && cell.kind !== 'leave' ? ` · ${w.detail}` : ''}
                      </span>
                    </span>
                    {cell.kind === 'leave' ? <Badge tone="info">Away</Badge> : st ? <Badge tone={st.tone}>{st.text}</Badge> : null}
                  </li>
                )
              })}
            </ul>
          </div>
        )}
      </div>
    </Modal>
  )
}

/** A month at a glance: each day says how many are away, what is short, and what is on. */
function MonthGrid({ month, ctx, onDay }: { month: Month; ctx: Ctx; onDay: (d: ISODate) => void }) {
  const s = useData()
  const days = monthDays(month)
  const pad = (weekday(days[0]) + 6) % 7
  const staff = s.people.filter((p) => p.employee && !p.hidden && p.status !== 'left')
  const events = new Map<ISODate, ReturnType<typeof weekEvents>>()
  for (let m = weekStart(days[0]); m <= days[days.length - 1]; m = addDays(m, 7)) {
    for (const e of weekEvents(s, ctx, m, ['pay', 'statutory', 'holidays', 'training', 'joiners'])) {
      if (!events.has(e.from)) events.set(e.from, [])
      events.get(e.from)!.push(e)
    }
  }
  return (
    <div className="px-5 pb-5 sm:px-6">
      <div className="grid grid-cols-7 gap-1.5 text-center text-[11.5px] text-ink-3">
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
          <span key={d}>{d}</span>
        ))}
      </div>
      <div className="mt-1.5 grid grid-cols-7 gap-1.5">
        {Array.from({ length: pad }, (_, i) => (
          <span key={`p${i}`} />
        ))}
        {days.map((d) => {
          const away = staff.filter((p) => employedOn(p, d) && cellOf(s, p.id, d).kind === 'leave').length
          const short = d >= ctx.today ? TOWNS.reduce((a, t) => a + townDay(s, t, d).coverage.reduce((b, c) => b + c.short, 0), 0) : 0
          const on = (events.get(d) ?? []).filter((e) => e.from === d)
          const holiday = on.find((e) => e.icon === 'sun')
          const pay = on.find((e) => e.icon === 'coins')
          return (
            <button
              key={d}
              onClick={() => onDay(d)}
              className={`flex min-h-[78px] flex-col gap-1 rounded-[14px] p-1.5 text-left transition-colors hover:bg-honey-soft/40 sm:p-2 ${
                d === ctx.today ? 'ring-2 ring-[#1E1B16]' : 'ring-1 ring-line/80'
              } ${holiday ? 'bg-good-soft/60' : 'bg-surface'}`}
            >
              <span className={`text-[12px] ${d === ctx.today ? 'font-medium text-ink' : 'text-ink-3'}`}>{Number(d.slice(8))}</span>
              {holiday && <span className="hidden truncate text-[10.5px] font-medium text-good sm:block">{holiday.title}</span>}
              {pay && <span className="hidden w-fit rounded-full bg-[#1E1B16] px-1.5 text-[10px] text-white sm:block">Pay day</span>}
              {away > 0 && <span className="w-fit rounded-full bg-info-soft px-1.5 text-[10px] text-info">{away} away</span>}
              {short > 0 && <span className="w-fit rounded-full bg-critical-soft px-1.5 text-[10px] text-critical">{short} short</span>}
            </button>
          )
        })}
      </div>
      <p className="mt-3 text-[11.5px] text-ink-3">Click a day to see each store and each member that day.</p>
    </div>
  )
}

/**
 * The home screens' calendar: the week as chips, or the month as days, and
 * any day opens to show each store and each member.
 */
export function TeamCalendar({ ctx, kinds, title = 'Calendar', meta }: { ctx: Ctx; kinds: WeekKind[]; title?: string; meta?: string }) {
  const s = useData()
  const [view, setView] = useState<'week' | 'month'>('week')
  const [monday, setMonday] = useState(() => weekStart(ctx.today))
  const [month, setMonth] = useState<Month>(monthOf(ctx.today))
  const [day, setDay] = useState<ISODate | null>(null)
  return (
    <Panel className="h-full">
      <PanelHeader
        title={title}
        meta={meta ?? 'Click a day to see each store and each member.'}
        action={
          <div className="flex items-center gap-2">
            {view === 'month' && (
              <span className="flex items-center gap-1">
                <button onClick={() => setMonth(addMonths(month, -1))} aria-label="The month before" className="rounded-full p-1.5 text-ink-2 hover:bg-sunken">
                  <Icon name="chevronLeft" className="h-4 w-4" />
                </button>
                <span className="min-w-[110px] text-center text-[13px] text-ink">{formatMonth(month)}</span>
                <button onClick={() => setMonth(addMonths(month, 1))} aria-label="The month after" className="rounded-full p-1.5 text-ink-2 hover:bg-sunken">
                  <Icon name="chevronRight" className="h-4 w-4" />
                </button>
              </span>
            )}
            <SegmentedControl
              size="sm"
              value={view}
              onChange={setView}
              options={[
                { value: 'week', label: 'Week' },
                { value: 'month', label: 'Month' },
              ]}
            />
          </div>
        }
      />
      {view === 'week' ? (
        <WeekCalendar
          monday={monday}
          today={ctx.today}
          onWeek={(d) => setMonday(addDays(monday, 7 * d))}
          onDay={setDay}
          events={weekEvents(s, ctx, monday, kinds)}
        />
      ) : (
        <MonthGrid month={month} ctx={ctx} onDay={setDay} />
      )}
      <DayModal date={day} ctx={ctx} kinds={kinds} onClose={() => setDay(null)} />
    </Panel>
  )
}
