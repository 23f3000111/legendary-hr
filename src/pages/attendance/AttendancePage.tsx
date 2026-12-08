import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { PageHeader } from '../../components/ui/PageHeader'
import { Panel, PanelHeader, Rule } from '../../components/ui/Panel'
import { Tabs } from '../../components/ui/Tabs'
import { DataTable } from '../../components/ui/DataTable'
import { Select } from '../../components/ui/Field'
import { Button } from '../../components/ui/Button'
import { Avatar } from '../../components/ui/Avatar'
import { CountersBoard } from '../../components/StoreBoard'
import { FixDecision, OvertimeDecision, useAct } from '../../components/Decisions'
import { useData } from '../../store/useData'
import { useMe } from '../../store/useAuth'
import { useCtx } from '../../lib/hooks'
import { LOOKBACK_DAYS, attendanceLocked, attendanceMonth, dayOf } from '../../store/selectors'
import { canApprove } from '../../domain/access'
import { addDays, addMonths, formatMonth, monthOf } from '../../domain/dates'
import { isAway } from '../../store/selectors'
import { downloadCsv } from '../../lib/csv'
import type { AttendanceDay } from '../../domain/types'

type Tab = 'today' | 'check' | 'sheets'

export function AttendancePage() {
  const s = useData()
  const me = useMe()!
  const ctx = useCtx()
  const act = useAct()
  const [tab, setTab] = useState<Tab>('today')
  const [month, setMonth] = useState(monthOf(ctx.today))
  const [town, setTown] = useState('')

  // Everything waiting in the look-back, and whether this viewer may decide it.
  const { overtime, fixes } = useMemo(() => {
    const ot: AttendanceDay[] = []
    const fx: AttendanceDay[] = []
    for (let i = 1; i <= LOOKBACK_DAYS; i++) {
      const date = addDays(ctx.today, -i)
      if (attendanceLocked(s, date)) continue
      for (const p of s.people) {
        if (!p.clocks || p.status === 'left') continue
        const d = dayOf(s, p.id, date, ctx)
        if (!d) continue
        if (d.otMin > 0 && d.otStatus === 'pending') ot.push(d)
        if (d.missingOut) fx.push(d)
      }
    }
    return { overtime: ot, fixes: fx }
  }, [s, ctx])
  const mayDecide = (d: AttendanceDay) => {
    const p = s.people.find((x) => x.id === d.personId)!
    return canApprove(me, p, s.people, (id, date) => isAway(s, id, date), ctx.today)
  }
  const mine = overtime.filter(mayDecide)

  const sheets = s.people
    .filter((p) => p.clocks && p.status !== 'left' && p.joinedOn <= ctx.today && (!town || (town === 'hq' ? !p.town : p.town === town)))
    .map((p) => ({ person: p, sum: attendanceMonth(s, p.id, month, ctx) }))

  return (
    <div className="space-y-5">
      <PageHeader title="Attendance" meta="Clock ins with a photo at the counter. Overtime counts in half hours once it reaches thirty minutes, and Kelly approves it." />
      <Tabs
        id="attendance"
        value={tab}
        onChange={setTab}
        items={[
          { value: 'today', label: 'Today' },
          { value: 'check', label: 'To check', count: overtime.length + fixes.length },
          { value: 'sheets', label: 'Timesheets' },
        ]}
      />

      {tab === 'today' && <CountersBoard ctx={ctx} />}

      {tab === 'check' && (
        <div className="grid gap-5 lg:grid-cols-2">
          <Panel>
            <PanelHeader
              title="Overtime waiting"
              meta={`The last ${LOOKBACK_DAYS} days. Paid with next month's pay once approved.`}
              action={
                mine.length > 1 ? (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      let n = 0
                      for (const d of mine) if (s.decideOvertime(d.personId, d.date, true).ok) n++
                      act({ ok: true }, `Approved ${n} days of overtime.`)
                    }}
                  >
                    Approve all {mine.length}
                  </Button>
                ) : undefined
              }
            />
            <Rule />
            <ul className="px-5 sm:px-6">
              {overtime.length === 0 && <li className="py-5 text-[12.5px] text-ink-3">No overtime waiting.</li>}
              {overtime.map((d) => (
                <OvertimeDecision key={`${d.personId}${d.date}`} day={d} readOnly={!mayDecide(d)} />
              ))}
            </ul>
          </Panel>
          <Panel>
            <PanelHeader title="Missing clock outs" meta="Put in the time they left. The person is told." />
            <Rule />
            <ul className="px-5 sm:px-6">
              {fixes.length === 0 && <li className="py-5 text-[12.5px] text-ink-3">Every shift has its clock out.</li>}
              {fixes.map((d) => (
                <FixDecision key={`${d.personId}${d.date}`} day={d} readOnly={!mayDecide(d)} />
              ))}
            </ul>
          </Panel>
        </div>
      )}

      {tab === 'sheets' && (
        <Panel>
          <PanelHeader
            title={`Timesheets for ${formatMonth(month)}`}
            meta="Approved overtime by the kind of day it fell on. Open a person for their days."
            action={
              <div className="flex flex-wrap gap-2">
                <Select value={town} onChange={(e) => setTown(e.target.value)} className="w-[170px]">
                  <option value="">Everyone who clocks</option>
                  <option value="hq">Head office and warehouse</option>
                  {['Kuala Lumpur', 'KLIA', 'Langkawi', 'Genting Highlands', 'Melaka', 'Kota Kinabalu'].map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </Select>
                <Select value={month} onChange={(e) => setMonth(e.target.value)} className="w-[160px]">
                  {[0, -1, -2, -3].map((n) => {
                    const m = addMonths(monthOf(ctx.today), n)
                    return (
                      <option key={m} value={m}>
                        {formatMonth(m)}
                      </option>
                    )
                  })}
                </Select>
                <Button
                  size="sm"
                  variant="ghost"
                  icon="download"
                  onClick={() =>
                    downloadCsv(
                      `Timesheets ${formatMonth(month)}.csv`,
                      ['Name', 'Where', 'Days worked', 'Late', 'Late minutes', 'Missing clock outs', 'Overtime hours, working days', 'Overtime hours, rest days', 'Overtime hours, holidays', 'Overtime hours waiting'],
                      sheets.map(({ person, sum }) => [person.name, person.town ?? 'Head office', sum.worked, sum.late, sum.lateMin, sum.missingOut, sum.ot.normal, sum.ot.rest, sum.ot.holiday, sum.otPendingMin / 60]),
                    )
                  }
                >
                  CSV
                </Button>
              </div>
            }
          />
          <Rule />
          <div className="px-4 py-1 sm:px-5">
            <DataTable
              rows={sheets}
              rowKey={(r) => r.person.id}
              dense
              columns={[
                {
                  key: 'p',
                  header: 'Name',
                  render: (r) => (
                    <Link to={`/people/${r.person.id}`} className="flex items-center gap-2 hover:text-honey-ink">
                      <Avatar person={r.person} size="xs" />
                      {r.person.name}
                    </Link>
                  ),
                },
                { key: 'w', header: 'Where', render: (r) => <span className="text-ink-2">{r.person.town ?? 'Head office'}</span> },
                { key: 'd', header: 'Days', align: 'right', render: (r) => <span className="readout">{r.sum.worked}</span> },
                { key: 'l', header: 'Late', align: 'right', render: (r) => <span className={`readout ${r.sum.late ? 'text-warn' : ''}`}>{r.sum.late}</span> },
                { key: 'm', header: 'No clock out', align: 'right', render: (r) => <span className={`readout ${r.sum.missingOut ? 'text-critical' : ''}`}>{r.sum.missingOut}</span> },
                { key: 'o', header: 'Overtime', align: 'right', render: (r) => <span className="readout">{r.sum.ot.normal + r.sum.ot.rest + r.sum.ot.holiday} h</span> },
                { key: 'h', header: 'Holidays worked', align: 'right', render: (r) => <span className="readout">{r.sum.holidaysWorked}</span> },
                { key: 'q', header: 'Waiting', align: 'right', render: (r) => <span className="readout text-ink-3">{r.sum.otPendingMin ? `${r.sum.otPendingMin / 60} h` : ''}</span> },
              ]}
            />
          </div>
        </Panel>
      )}
    </div>
  )
}
