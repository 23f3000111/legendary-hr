import { useMemo, useState } from 'react'
import { PageHeader } from '../../components/ui/PageHeader'
import { Panel, PanelHeader, Rule } from '../../components/ui/Panel'
import { Button } from '../../components/ui/Button'
import { MonthBars, SERIES } from '../../components/charts/MonthBars'
import { useData } from '../../store/useData'
import { useCtx } from '../../lib/hooks'
import { dayOf, runOf } from '../../store/selectors'
import { payByMonth } from '../../store/insights'
import { addDays, addMonths, formatMonth, lastDayOf, monthOf, yearOf } from '../../domain/dates'
import { LEAVE_ORDER, LEAVE_TYPES } from '../../domain/leave'
import { rmWhole } from '../../domain/money'
import { STORES, TOWNS, isOpenOn } from '../../data/stores'
import { downloadCsv } from '../../lib/csv'
import { useCan } from '../../store/useAuth'

/** A bar inside a table row, with the figure written beside it. */
function RowBar({ value, max, label }: { value: number; max: number; label: string }) {
  return (
    <div className="flex items-center gap-3">
      <div className="h-2 flex-1 overflow-hidden rounded-full bg-sunken">
        <div className="h-full rounded-full bg-primary" style={{ width: `${max ? (value / max) * 100 : 0}%` }} />
      </div>
      <span className="readout w-[64px] shrink-0 text-right text-[12px] text-ink">{label}</span>
    </div>
  )
}

export function ReportsPage() {
  const s = useData()
  const can = useCan()
  const ctx = useCtx()
  const year = yearOf(ctx.today)
  const [weeks] = useState(4)

  const staff = s.people.filter((p) => p.employee && p.status !== 'left' && p.joinedOn <= ctx.today)
  const headcount = [
    { label: 'Leadership', n: staff.filter((p) => p.department === 'Leadership').length },
    { label: 'Finance', n: staff.filter((p) => p.department === 'Finance').length },
    { label: 'Warehouse', n: staff.filter((p) => p.department === 'Warehouse').length },
    ...TOWNS.map((t) => ({ label: `Promoters, ${t}`, n: staff.filter((p) => p.town === t).length })),
  ]
  const maxHead = Math.max(...headcount.map((h) => h.n))

  const months: string[] = []
  for (let m = `${year}-01`; m <= monthOf(ctx.today); m = addMonths(m, 1)) months.push(m)
  const turnover = months.map((m) => ({
    month: m,
    joined: s.people.filter((p) => p.employee && p.joinedOn.startsWith(m)).length,
    left: s.people.filter((p) => p.leftOn?.startsWith(m)).length,
    end: s.people.filter((p) => p.employee && p.joinedOn <= lastDayOf(m) && (!p.leftOn || p.leftOn > lastDayOf(m))).length,
  }))

  // On time at each counter over the last four weeks.
  const punctuality = useMemo(() => {
    const from = addDays(ctx.today, -7 * weeks)
    return STORES.filter((st) => isOpenOn(st, ctx.today))
      .map((st) => {
        let shifts = 0
        let onTime = 0
        for (let d = from; d < ctx.today; d = addDays(d, 1)) {
          for (const p of s.people) {
            if (p.town !== st.town) continue
            const day = dayOf(s, p.id, d, ctx)
            if (!day || day.place !== st.id || !day.in) continue
            shifts++
            if (day.lateMin === 0) onTime++
          }
        }
        return { store: st, shifts, pct: shifts ? Math.round((onTime / shifts) * 100) : 0 }
      })
      .sort((a, b) => b.pct - a.pct)
  }, [s, ctx, weeks])

  const leaveTaken = LEAVE_ORDER.map((t) => ({
    type: t,
    days: s.leave.filter((l) => l.type === t && l.status === 'approved' && l.from.startsWith(String(year))).reduce((a, l) => a + l.days, 0),
  })).filter((x) => x.days > 0)
  const maxLeave = Math.max(1, ...leaveTaken.map((x) => x.days))

  const otRows = months
    .filter((m) => runOf(s, m) && runOf(s, m)!.status !== 'open')
    .map((m) => {
      const lines = runOf(s, m)!.lines
      return { month: addMonths(m, -1), hours: lines.reduce((a, l) => a + l.ot.normal + l.ot.rest + l.ot.holiday, 0), pay: lines.reduce((a, l) => a + l.otPay + l.restDayPay, 0) }
    })
    .filter((r) => r.month.startsWith(String(year)))
  const pay = payByMonth(s, ctx, year).filter((r) => runOf(s, r.month)?.status !== 'open')

  return (
    <div className="space-y-5">
      <PageHeader title="Reports" meta={`The team in figures for ${year}. Each one comes out as CSV.`} />
      <div className="grid gap-5 lg:grid-cols-2">
        <Panel>
          <PanelHeader
            title="Who works where"
            meta={`${staff.length} people today.`}
            action={<Button size="sm" variant="ghost" icon="download" onClick={() => downloadCsv('Headcount.csv', ['Group', 'People'], headcount.map((h) => [h.label, h.n]))}>CSV</Button>}
          />
          <Rule />
          <ul className="space-y-2.5 px-4 py-4 sm:px-5">
            {headcount.map((h) => (
              <li key={h.label} className="grid grid-cols-[170px_1fr] items-center gap-3 text-[12.5px]">
                <span className="truncate text-ink-2">{h.label}</span>
                <RowBar value={h.n} max={maxHead} label={String(h.n)} />
              </li>
            ))}
          </ul>
        </Panel>

        <Panel>
          <PanelHeader
            title="On time at each counter"
            meta={`Shifts started within five minutes, the last ${weeks} weeks.`}
            action={<Button size="sm" variant="ghost" icon="download" onClick={() => downloadCsv('Punctuality.csv', ['Counter', 'Shifts', 'On time %'], punctuality.map((p) => [p.store.shortName, p.shifts, p.pct]))}>CSV</Button>}
          />
          <Rule />
          <ul className="space-y-2.5 px-4 py-4 sm:px-5">
            {punctuality.map((p) => (
              <li key={p.store.id} className="grid grid-cols-[170px_1fr] items-center gap-3 text-[12.5px]">
                <span className="truncate text-ink-2">
                  {p.store.shortName} <span className="text-ink-3">· {p.shifts} shifts</span>
                </span>
                <RowBar value={p.pct} max={100} label={`${p.pct}%`} />
              </li>
            ))}
          </ul>
        </Panel>

        <Panel>
          <PanelHeader
            title="Joining and leaving"
            meta="By month, with the team's size at the month's end."
            action={<Button size="sm" variant="ghost" icon="download" onClick={() => downloadCsv('Joiners and leavers.csv', ['Month', 'Joined', 'Left', 'Team at month end'], turnover.map((t) => [formatMonth(t.month), t.joined, t.left, t.end]))}>CSV</Button>}
          />
          <Rule />
          <div className="scroll-x px-4 py-3 sm:px-5">
            <table className="w-full text-[12.5px]">
              <thead>
                <tr className="border-b border-line text-left text-ink-3">
                  <th className="py-1.5 font-medium">Month</th>
                  <th className="py-1.5 text-right font-medium">Joined</th>
                  <th className="py-1.5 text-right font-medium">Left</th>
                  <th className="py-1.5 text-right font-medium">Team</th>
                </tr>
              </thead>
              <tbody>
                {turnover.map((t) => (
                  <tr key={t.month} className="border-b border-line/60 last:border-0">
                    <td className="py-1.5 text-ink-2">{formatMonth(t.month)}</td>
                    <td className="readout py-1.5 text-right">{t.joined || ''}</td>
                    <td className="readout py-1.5 text-right">{t.left || ''}</td>
                    <td className="readout py-1.5 text-right text-ink">{t.end}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>

        <Panel>
          <PanelHeader
            title="Leave taken"
            meta={`Approved days in ${year}, by kind.`}
            action={<Button size="sm" variant="ghost" icon="download" onClick={() => downloadCsv('Leave taken.csv', ['Kind', 'Days'], leaveTaken.map((l) => [LEAVE_TYPES[l.type].label, l.days]))}>CSV</Button>}
          />
          <Rule />
          <ul className="space-y-2.5 px-4 py-4 sm:px-5">
            {leaveTaken.map((l) => (
              <li key={l.type} className="grid grid-cols-[170px_1fr] items-center gap-3 text-[12.5px]">
                <span className="truncate text-ink-2">{LEAVE_TYPES[l.type].label}</span>
                <RowBar value={l.days} max={maxLeave} label={`${l.days} days`} />
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <Panel>
        <PanelHeader title="Overtime worked" meta="Approved overtime by the month it was worked, paid the month after." />
        <Rule />
        <div className="px-4 py-4 sm:px-5">
          <MonthBars data={otRows} series={[{ key: 'hours', label: 'Overtime hours', color: '#0F766E' }]} format={(n) => `${Math.round(n)} h`} height={200} />
        </div>
      </Panel>

      {can.seePay && (
        <Panel>
          <PanelHeader title="What pay cost" meta="Each month's pay run, with the company's own statutory share." />
          <Rule />
          <div className="px-4 py-4 sm:px-5">
            <MonthBars
              data={pay}
              format={rmWhole}
              series={[
                { key: 'wages', label: 'Basic and allowances', color: SERIES[0] },
                { key: 'extras', label: 'Overtime and incentives', color: SERIES[1] },
                { key: 'employer', label: 'Employer EPF, SOCSO, EIS, HRDF', color: SERIES[2] },
              ]}
            />
          </div>
        </Panel>
      )}
    </div>
  )
}
