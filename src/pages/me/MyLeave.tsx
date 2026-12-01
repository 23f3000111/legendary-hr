import { useState } from 'react'
import { PageHeader } from '../../components/ui/PageHeader'
import { Panel, PanelHeader, Rule } from '../../components/ui/Panel'
import { Button } from '../../components/ui/Button'
import { Badge } from '../../components/ui/Badge'
import { DataTable } from '../../components/ui/DataTable'
import { ApplyLeave } from '../../components/ApplyLeave'
import { useAct } from '../../components/Decisions'
import { useData } from '../../store/useData'
import { useMe } from '../../store/useAuth'
import { useCtx } from '../../lib/hooks'
import { balancesOf, holidaysIn, leaveOf, personOf } from '../../store/selectors'
import { addDays, formatDay, formatRange, yearOf } from '../../domain/dates'
import { LEAVE_TYPES } from '../../domain/leave'
import { REQUEST_WORD } from '../../lib/labels'
import { STATE_NAME } from '../../data/stores'

export function MyLeave() {
  const me = useMe()!
  const ctx = useCtx()
  const s = useData()
  const act = useAct()
  const [open, setOpen] = useState(false)
  const year = yearOf(ctx.today)
  const balances = balancesOf(s, me.id, year, ctx.today)
  const mine = [...leaveOf(s, me.id)].sort((a, b) => b.from.localeCompare(a.from))
  const holidays = holidaysIn(s, me.state, ctx.today, addDays(ctx.today, 90))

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
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {balances.map((b) => (
          <div key={b.type} className="panel px-4 py-3.5">
            <p className="text-[12px] text-ink-3">{LEAVE_TYPES[b.type].label}</p>
            <p className="readout mt-1.5 font-display text-[26px] font-semibold leading-none text-ink">{b.left}</p>
            <p className="mt-1.5 text-[11.5px] leading-snug text-ink-3">
              {b.type === 'replacement'
                ? `${b.earned} earned for holidays worked, ${b.taken} taken`
                : b.type === 'annual'
                  ? `${b.entitled} for ${year}${b.carried ? `, ${b.carried} carried in${b.lapsed ? ` (${b.lapsed} lapsed)` : ''}` : ''}, ${b.taken} taken`
                  : b.type === 'hospital'
                    ? '60 a year, sick days included'
                    : `${b.entitled} for ${year}, ${b.taken} taken`}
              {b.pending > 0 ? `, ${b.pending} waiting` : ''}
            </p>
          </div>
        ))}
      </div>

      <Panel>
        <PanelHeader title="My requests" />
        <Rule />
        <div className="px-4 py-2 sm:px-5">
          <DataTable
            rows={mine}
            rowKey={(l) => l.id}
            empty={<p className="py-5 text-[12.5px] text-ink-3">No leave this year yet.</p>}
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
        </div>
      </Panel>

      <Panel>
        <PanelHeader title={`Public holidays in ${STATE_NAME[me.state]}`} meta="The next three months, for the state your work is in." />
        <Rule />
        <ul className="divide-y divide-line/70 px-4 sm:px-5">
          {holidays.length === 0 && <li className="py-5 text-[12.5px] text-ink-3">None in the next three months.</li>}
          {holidays.map((h) => (
            <li key={h.date} className="flex justify-between py-2.5 text-[12.5px]">
              <span className="text-ink">{h.name}</span>
              <span className="text-ink-3">{formatDay(h.date)}</span>
            </li>
          ))}
        </ul>
      </Panel>
      <ApplyLeave person={me} ctx={ctx} open={open} onClose={() => setOpen(false)} />
    </div>
  )
}
