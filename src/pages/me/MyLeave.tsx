import { useState } from 'react'
import { PageHeader } from '../../components/ui/PageHeader'
import { Panel, PanelHeader, Rule } from '../../components/ui/Panel'
import { Button } from '../../components/ui/Button'
import { Badge } from '../../components/ui/Badge'
import { DataTable } from '../../components/ui/DataTable'
import { ApplyLeave } from '../../components/ApplyLeave'
import { MonthCalendar, type DayMark } from '../../components/MonthCalendar'
import { Icon } from '../../components/ui/icons'
import { useAct } from '../../components/Decisions'
import { useData } from '../../store/useData'
import { useMe } from '../../store/useAuth'
import { useCtx } from '../../lib/hooks'
import { balancesOf, cellOf, holidayFor, holidaysIn, leaveOf, pendingLeaveOn, personOf } from '../../store/selectors'
import { addDays, formatDay, formatRange, monthOf, yearOf } from '../../domain/dates'
import { LEAVE_TYPES } from '../../domain/leave'
import { REQUEST_WORD } from '../../lib/labels'
import { STATE_NAME } from '../../data/stores'

/** How many requests show before the list opens out. */
const SHOWN = 6

export function MyLeave() {
  const me = useMe()!
  const ctx = useCtx()
  const s = useData()
  const act = useAct()
  const [open, setOpen] = useState(false)
  const [more, setMore] = useState(false)
  const [startOn, setStartOn] = useState<string | undefined>(undefined)
  const [month, setMonth] = useState(monthOf(ctx.today))
  const year = yearOf(ctx.today)
  const balances = balancesOf(s, me.id, year, ctx.today)
  const mine = [...leaveOf(s, me.id)].sort((a, b) => b.from.localeCompare(a.from))
  const holidays = holidaysIn(s, me.state, ctx.today, addDays(ctx.today, 90))
  const markDay = (d: string): DayMark | undefined => {
    const c = cellOf(s, me.id, d)
    const waiting = pendingLeaveOn(s, me.id, d)
    if (c.kind === 'leave') return { tone: c.pending ? 'waiting' : 'leave', label: LEAVE_TYPES[c.type].label + (c.pending ? ', waiting' : '') }
    if (waiting) return { tone: 'waiting', label: `${LEAVE_TYPES[waiting.type].label}, waiting for approval` }
    const h = holidayFor(s, me.state, d)
    if (h) return { tone: 'holiday', label: h.name }
    if (c.kind === 'rest') return { tone: 'off', label: 'Rest day' }
    if (c.kind === 'off') return { tone: 'off', label: c.reason === 'holiday' ? c.holiday ?? 'Holiday' : c.reason === 'removed' ? 'Off the roster' : 'Weekend' }
    return undefined
  }

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <PageHeader
        title="My leave"
        meta={`Leave runs by the calendar year. ${me.pattern === 'roster' ? 'Your rest day and public holidays are never counted.' : 'Weekends and public holidays are never counted.'}`}
        actions={
          <Button variant="primary" icon="plus" onClick={() => setOpen(true)}>
            Apply for leave
          </Button>
        }
      />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <Panel>
          <PanelHeader title="My calendar" meta="Your leave, public holidays and days off. Click a working day to apply from it." />
          <div className="px-5 pb-5 sm:px-6">
            <MonthCalendar
              month={month}
              onMonth={setMonth}
              today={ctx.today}
              mark={markDay}
              onPick={(d) => {
                const m = markDay(d)
                if (d >= ctx.today && (!m || m.tone === 'pay')) {
                  setStartOn(d)
                  setOpen(true)
                }
              }}
              footer={
                <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-[12px] text-ink-3">
                  <li className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-full bg-info" /> Leave approved</li>
                  <li className="flex items-center gap-1.5"><span className="hatch h-3 w-3 rounded-full ring-1 ring-warn/30" /> Waiting for approval</li>
                  <li className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-full bg-good" /> Public holiday</li>
                  <li className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-full bg-sunken ring-1 ring-line" /> {me.pattern === 'roster' ? 'Rest day' : 'Weekend'}</li>
                </ul>
              }
            />
          </div>
        </Panel>
        <div className="grid grid-cols-2 content-start gap-3">
          {balances.map((b) => (
            <div key={b.type} className="panel px-4 py-3.5">
              <p className="text-[12px] text-ink-3">{LEAVE_TYPES[b.type].label}</p>
              <p className="mt-1.5 font-display text-[30px] font-light leading-none text-ink">{b.left}</p>
              <p className="mt-1.5 text-[11.5px] leading-snug text-ink-3">
                {b.type === 'replacement'
                  ? `${b.earned} earned, ${b.taken} taken`
                  : b.type === 'annual'
                    ? `${b.entitled} for ${year}${b.carried ? `, ${b.carried} carried in` : ''}, ${b.taken} taken`
                    : b.type === 'hospital'
                      ? '60 a year, sick days included'
                      : `${b.entitled} for ${year}, ${b.taken} taken`}
                {b.pending > 0 ? `, ${b.pending} waiting` : ''}
              </p>
            </div>
          ))}
        </div>
      </div>

      <Panel>
        <PanelHeader title="My requests" meta={mine.length > SHOWN ? `The latest ${Math.min(SHOWN, mine.length)} of ${mine.length}.` : undefined} />
        <div className="px-3 pb-2 sm:px-4">
          <DataTable
            rows={more ? mine : mine.slice(0, SHOWN)}
            rowKey={(l) => l.id}
            empty={<p className="px-3 py-5 text-[13px] text-ink-3">No leave this year yet.</p>}
            columns={[
              { key: 'type', header: 'Leave', render: (l) => LEAVE_TYPES[l.type].label },
              { key: 'dates', header: 'Dates', render: (l) => formatRange(l.from, l.to) + (l.half ? (l.half === 'am' ? ', morning' : ', afternoon') : '') },
              { key: 'days', header: 'Days', align: 'right', render: (l) => <span className="readout">{l.days}</span> },
              {
                key: 'status',
                header: 'Status',
                render: (l) => (
                  <span className="flex items-center gap-2">
                    <Badge tone={REQUEST_WORD[l.status].tone}>{REQUEST_WORD[l.status].text}</Badge>
                    {l.decidedBy && l.decidedBy !== me.id && <span className="text-[11px] text-ink-3">by {personOf(s, l.decidedBy)?.name}</span>}
                  </span>
                ),
              },
              {
                key: 'act',
                header: '',
                align: 'right',
                render: (l) =>
                  (l.status === 'pending' || (l.status === 'approved' && l.from > ctx.today)) && (
                    <Button size="sm" variant="ghost" onClick={() => act(s.cancelLeave(l.id), 'Leave cancelled.')}>
                      Cancel
                    </Button>
                  ),
              },
            ]}
          />
          {mine.length > SHOWN && (
            <button
              onClick={() => setMore((v) => !v)}
              aria-expanded={more}
              className="mx-auto mb-2 mt-2 flex items-center gap-1.5 rounded-full bg-sunken px-4 py-2 text-[13px] text-ink-2 transition-colors hover:text-ink"
            >
              {more ? 'Show fewer' : `Show ${mine.length - SHOWN} more`}
              <Icon name="chevronDown" className={`h-4 w-4 transition-transform duration-300 ${more ? 'rotate-180' : ''}`} />
            </button>
          )}
        </div>
      </Panel>

      <Panel>
        <PanelHeader title={`Public holidays in ${STATE_NAME[me.state]}`} meta="The next three months, for the state your work is in." />
        <Rule />
        <ul className="divide-y divide-line/70 px-5 sm:px-6">
          {holidays.length === 0 && <li className="py-5 text-[12.5px] text-ink-3">None in the next three months.</li>}
          {holidays.map((h) => (
            <li key={h.date} className="flex justify-between py-2.5 text-[12.5px]">
              <span className="text-ink">{h.name}</span>
              <span className="text-ink-3">{formatDay(h.date)}</span>
            </li>
          ))}
        </ul>
      </Panel>
      <ApplyLeave
        person={me}
        ctx={ctx}
        open={open}
        startOn={startOn}
        onClose={() => {
          setOpen(false)
          setStartOn(undefined)
        }}
      />
    </div>
  )
}
