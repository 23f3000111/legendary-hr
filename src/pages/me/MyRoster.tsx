import { PageHeader } from '../../components/ui/PageHeader'
import { Panel, PanelHeader, Rule } from '../../components/ui/Panel'
import { Badge } from '../../components/ui/Badge'
import { useData } from '../../store/useData'
import { useMe } from '../../store/useAuth'
import { useCtx } from '../../lib/hooks'
import { cellOf, isPublished, storeName, type Ctx } from '../../store/selectors'
import { addDays, formatClock, formatDay, formatRange, weekStart } from '../../domain/dates'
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
      return { title: cell.reason === 'holiday' ? (cell.holiday ?? 'Holiday') : 'Weekend', detail: '', tone: 'off' }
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
  if (town && !isPublished(s, town, monday)) {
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

export function MyRoster() {
  const me = useMe()!
  const ctx = useCtx()
  const s = useData()
  const monday = weekStart(ctx.today)
  const weeks = [monday, addDays(monday, 7), addDays(monday, 14)]
  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <PageHeader title="My roster" meta={`Your shifts at the ${me.town} counters. Kelly publishes each week, and any change after that comes to your messages.`} />
      {weeks.map((w, i) => (
        <Panel key={w}>
          <PanelHeader
            title={i === 0 ? 'This week' : i === 1 ? 'Next week' : 'The week after'}
            meta={formatRange(w, addDays(w, 6))}
            action={me.town && isPublished(s, me.town, w) ? <Badge tone="good">Published</Badge> : <Badge tone="neutral">Not out yet</Badge>}
          />
          <Rule />
          <div className="px-4 py-4 sm:px-5">
            <WeekStrip person={me} monday={w} ctx={ctx} />
          </div>
        </Panel>
      ))}
    </div>
  )
}
