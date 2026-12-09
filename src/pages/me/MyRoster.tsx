import { useState } from 'react'
import { PageHeader } from '../../components/ui/PageHeader'
import { SegmentedControl } from '../../components/ui/Field'
import { Icon } from '../../components/ui/icons'
import { Panel, PanelHeader, Rule } from '../../components/ui/Panel'
import { Badge } from '../../components/ui/Badge'
import { useData } from '../../store/useData'
import { useMe } from '../../store/useAuth'
import { useCtx } from '../../lib/hooks'
import { cellOf, isPublished, storeName, type Ctx } from '../../store/selectors'
import { addDays, addMonths, formatClock, formatDay, formatMonth, formatRange, monthDays, monthOf, weekday, weekStart } from '../../domain/dates'
import { shiftOf } from '../../data/stores'
import { LEAVE_TYPES } from '../../domain/leave'
import type { Person, RosterCell } from '../../domain/types'

export function cellWords(cell: RosterCell): { title: string; detail: string; tone: 'shift' | 'rest' | 'leave' | 'off' } {
  switch (cell.kind) {
    case 'shift': {
      const sh = shiftOf(cell.storeId, cell.shift)
      return {
        title: `${storeName(cell.storeId)} ${sh?.label ?? ''}`,
        detail: sh ? `${formatClock(sh.start)} to ${formatClock(sh.end)}` : '',
        tone: 'shift',
      }
    }
    case 'rest':
      return { title: 'Rest day', detail: '', tone: 'rest' }
    case 'leave':
      return { title: LEAVE_TYPES[cell.type].label, detail: cell.pending ? 'MC with Kelly' : '', tone: 'leave' }
    case 'office':
      return { title: 'Office', detail: `${formatClock(cell.start)} to ${formatClock(cell.end)}`, tone: 'shift' }
    case 'off':
      return { title: cell.reason === 'holiday' ? (cell.holiday ?? 'Holiday') : cell.reason === 'removed' ? 'Off the roster' : 'Weekend', detail: '', tone: 'off' }
    default:
      return { title: '', detail: '', tone: 'off' }
  }
}

const look = {
  shift: 'border-ink/30 bg-honey-soft/50',
  rest: 'border-line bg-surface-2',
  leave: 'border-info/25 bg-info-soft',
  off: 'border-line bg-surface-2',
}

/** Seven days side by side, for the person's own week. */
export function WeekStrip({ person, monday, ctx }: { person: Person; monday: string; ctx: Ctx }) {
  const s = useData()
  const town = person.town
  // A week already gone was out by definition; only weeks to come wait for Kelly.
  if (town && monday >= weekStart(ctx.today) && !isPublished(s, town, monday)) {
    return <p className="text-[12.5px] text-ink-3">Kelly has not published this week yet. It appears here once it is out.</p>
  }
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
      {Array.from({ length: 7 }, (_, i) => addDays(monday, i)).map((d) => {
        const cell = cellOf(s, person.id, d)
        const w = cellWords(cell)
        return (
          <div key={d} className={`rounded-xl border px-2.5 py-2 ${look[w.tone]} ${d === ctx.today ? 'ring-2 ring-ink/40' : ''}`}>
            <p className={`text-[11px] font-medium ${d === ctx.today ? 'text-honey-ink' : 'text-ink-3'}`}>{d === ctx.today ? 'Today' : formatDay(d)}</p>
            <p className="mt-0.5 text-[12.5px] font-medium leading-snug text-ink">{w.title}</p>
            {w.detail && <p className="text-[11px] text-ink-3">{w.detail}</p>}
            {cell.kind === 'shift' && cell.holiday && <p className="mt-0.5 text-[10.5px] text-info">{cell.holiday}</p>}
          </div>
        )
      })}
    </div>
  )
}

/** A month of the person's own days: each shift, rest day and leave, and the weeks not out yet. */
function MonthOfShifts({ person, month, ctx }: { person: Person; month: string; ctx: Ctx }) {
  const s = useData()
  const days = monthDays(month)
  const pad = (weekday(days[0]) + 6) % 7
  return (
    <div>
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
          const out = !person.town || d < weekStart(ctx.today) || isPublished(s, person.town, d)
          const cell = cellOf(s, person.id, d)
          const w = cellWords(cell)
          return (
            <div
              key={d}
              title={out ? `${formatDay(d)}: ${w.title}${w.detail ? `, ${w.detail}` : ''}` : `${formatDay(d)}: not out yet`}
              className={`flex min-h-[74px] flex-col gap-0.5 rounded-[14px] border p-1.5 sm:p-2 ${out ? look[w.tone] : 'border-dashed border-line bg-transparent'} ${d === ctx.today ? 'ring-2 ring-ink/50' : ''}`}
            >
              <span className={`text-[11.5px] ${d === ctx.today ? 'font-medium text-honey-ink' : 'text-ink-3'}`}>{Number(d.slice(8))}</span>
              {out ? (
                <>
                  <span className="line-clamp-2 text-[11px] font-medium leading-tight text-ink sm:text-[12px]">{w.title}</span>
                  {w.detail && <span className="hidden text-[10.5px] leading-tight text-ink-3 sm:block">{w.detail}</span>}
                </>
              ) : (
                <span className="text-[10.5px] text-ink-3">Not out yet</span>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

type View = 'week' | 'two' | 'month'

export function MyRoster() {
  const me = useMe()!
  const ctx = useCtx()
  const s = useData()
  const [view, setView] = useState<View>('week')
  const [offset, setOffset] = useState(0)
  const monday = weekStart(ctx.today)
  const step = view === 'week' ? 1 : 2
  const start = addDays(monday, offset * 7 * step)
  const weeks = view === 'week' ? [start] : [start, addDays(start, 7)]
  const month = addMonths(monthOf(ctx.today), offset)
  const label =
    view === 'month' ? formatMonth(month) : formatRange(weeks[0], addDays(weeks[weeks.length - 1], 6))
  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <PageHeader
        title="My roster"
        meta={`Your shifts at the ${me.town} counters. Kelly publishes each week, and any change after that comes to your messages.`}
        actions={
          <>
            <SegmentedControl
              value={view}
              onChange={(v) => {
                setView(v)
                setOffset(0)
              }}
              options={[
                { value: 'week', label: '1 week' },
                { value: 'two', label: '2 weeks' },
                { value: 'month', label: '1 month' },
              ]}
            />
            <div className="flex items-center gap-1 rounded-full bg-surface p-1 ring-1 ring-line">
              <button onClick={() => setOffset((o) => o - 1)} aria-label="Earlier" className="rounded-full p-1.5 text-ink-2 hover:bg-sunken">
                <Icon name="chevronLeft" className="h-4 w-4" />
              </button>
              <button onClick={() => setOffset(0)} className="min-w-[150px] px-2 text-center text-[13px] text-ink">
                {label}
              </button>
              <button onClick={() => setOffset((o) => o + 1)} aria-label="Later" className="rounded-full p-1.5 text-ink-2 hover:bg-sunken">
                <Icon name="chevronRight" className="h-4 w-4" />
              </button>
            </div>
          </>
        }
      />
      {view === 'month' ? (
        <Panel>
          <PanelHeader title={formatMonth(month)} meta="Every day of the month. Weeks Kelly has not published yet show as not out." />
          <div className="px-5 pb-5 sm:px-6">
            <MonthOfShifts person={me} month={month} ctx={ctx} />
          </div>
        </Panel>
      ) : (
        weeks.map((w) => (
          <Panel key={w}>
            <PanelHeader
              title={w === monday ? 'This week' : w === addDays(monday, 7) ? 'Next week' : w === addDays(monday, -7) ? 'Last week' : `Week of ${formatDay(w)}`}
              meta={formatRange(w, addDays(w, 6))}
              action={!me.town || w < monday || isPublished(s, me.town, w) ? <Badge tone="good">Published</Badge> : <Badge tone="neutral">Not out yet</Badge>}
            />
            <Rule />
            <div className="px-5 pb-5 sm:px-6">
              <WeekStrip person={me} monday={w} ctx={ctx} />
            </div>
          </Panel>
        ))
      )}
    </div>
  )
}
