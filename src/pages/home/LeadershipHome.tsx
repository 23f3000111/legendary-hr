import { Link } from 'react-router-dom'
import { PageHeader } from '../../components/ui/PageHeader'
import { StatTile } from '../../components/ui/StatTile'
import { Panel, PanelHeader, Rule } from '../../components/ui/Panel'
import { buttonClasses } from '../../components/ui/Button'
import { CountersBoard } from '../../components/StoreBoard'
import { ClaimDecision, FixDecision, LeaveDecision, OvertimeDecision, RunDecision } from '../../components/Decisions'
import { MonthBars, SERIES } from '../../components/charts/MonthBars'
import { UpcomingPanel } from './Upcoming'
import { useData } from '../../store/useData'
import { useCan, useMe } from '../../store/useAuth'
import { useCtx } from '../../lib/hooks'
import { boardOf, pendingFor, runLines, runOf } from '../../store/selectors'
import { awayToday, companyPending, payByMonth } from '../../store/insights'
import { runTotals } from '../../domain/payroll'
import { addMonths, DAYS_LONG, formatMonth, monthOf, weekday, yearOf } from '../../domain/dates'
import { rm, rmWhole } from '../../domain/money'
import { firstName, greeting, RUN_WORD } from '../../lib/labels'

/** Daniel's screen, and the founder's, which is the same with every button gone. */
export function LeadershipHome() {
  const me = useMe()!
  const can = useCan()
  const ctx = useCtx()
  const s = useData()

  const boards = boardOf(s, ctx)
  const shiftNow = boards.flatMap((b) => b.people).filter((p) => p.state !== 'upcoming' && p.state !== 'done')
  const inNow = shiftNow.filter((p) => p.state === 'in' || p.state === 'late').length
  const away = awayToday(s, ctx)
  const mine = pendingFor(s, me.id, ctx)
  const company = companyPending(s, ctx)
  const lastMonth = addMonths(monthOf(ctx.today), -1)
  const run = runOf(s, lastMonth)
  const runTotal = run ? runTotals(runLines(s, lastMonth, ctx)) : null
  const pay = payByMonth(s, ctx, yearOf(ctx.today)).filter((r) => runOf(s, r.month)?.status !== 'open')
  const ytd = pay.reduce((a, r) => a + r.wages + r.extras + r.employer, 0)
  const sick = away.filter((a) => a.leave.type === 'sick').length

  return (
    <div className="space-y-5">
      <PageHeader
        kicker={`${DAYS_LONG[weekday(ctx.today)]}`}
        title={`${greeting(ctx.nowMin)}, ${firstName(me.name)}`}
        meta={
          can.canEdit
            ? `${inNow} people are at their counters right now. ${mine.total === 0 ? 'Nothing is waiting for you.' : `${mine.total} ${mine.total === 1 ? 'thing is' : 'things are'} waiting for you.`}`
            : 'Everything across the team, as it stands. This sign in changes nothing.'
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile tone="emerald" icon="users" label="At work now" value={inNow} suffix={`of ${shiftNow.length}`} footnote="on shift at the counters" onClick={() => document.getElementById('counters')?.scrollIntoView({ behavior: 'smooth' })} />
        <StatTile tone="teal" icon="sun" label="Away today" value={away.length} footnote={sick ? `${sick} reported sick` : 'on leave'} to="/leave" />
        <StatTile
          tone="sky"
          icon="checkCircle"
          label={can.canEdit ? 'Waiting for you' : 'Waiting on decisions'}
          value={can.canEdit ? mine.total : company.leave + company.claims + company.overtime + company.fixes + company.runs}
          footnote={can.canEdit ? (mine.runs.length ? `${formatMonth(mine.runs[0].month)} pay run first` : 'requests to decide') : 'across the company'}
          onClick={() => document.getElementById('waiting')?.scrollIntoView({ behavior: 'smooth' })}
        />
        <StatTile
          tone="violet"
          icon="coins"
          label={`${formatMonth(lastMonth).split(' ')[0]} pay`}
          value={runTotal?.net ?? 0}
          format={rmWhole}
          footnote={run ? RUN_WORD[run.status].text : 'No run'}
          to={`/payroll/${lastMonth}`}
        />
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0 space-y-5">
          <CountersBoard ctx={ctx} />
          <Panel>
            <PanelHeader
              title="Pay this year"
              meta={`What each month's pay cost the company: ${rm(ytd)} from January to ${formatMonth(pay[pay.length - 1]?.month ?? lastMonth).split(' ')[0]}.`}
              action={
                <Link to="/payroll" className={buttonClasses('secondary', 'sm')}>
                  Payroll
                </Link>
              }
            />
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
        </div>

        <div className="min-w-0 space-y-5">
          <Panel id="waiting">
            <PanelHeader
              title={can.canEdit ? 'Waiting for you' : 'Waiting on decisions'}
              meta={
                can.canEdit
                  ? mine.total === 0
                    ? 'Nothing needs you right now.'
                    : 'Karen decides the promoters, the warehouse and Finance. These are yours.'
                  : 'Who is waiting on whom. Only Daniel, Karen and Finance act on these.'
              }
            />
            <Rule />
            <div className="px-4 sm:px-5">
              {can.canEdit ? (
                <ul>
                  {mine.runs.map((r) => (
                    <RunDecision key={r.month} run={r} ctx={ctx} />
                  ))}
                  {mine.leave.map((l) => (
                    <LeaveDecision key={l.id} req={l} ctx={ctx} />
                  ))}
                  {mine.claims.map((c) => (
                    <ClaimDecision key={c.id} claim={c} />
                  ))}
                  {mine.overtime.map((d) => (
                    <OvertimeDecision key={`${d.personId}${d.date}`} day={d} />
                  ))}
                  {mine.fixes.map((d) => (
                    <FixDecision key={`${d.personId}${d.date}`} day={d} />
                  ))}
                  {mine.total === 0 && <li className="py-5 text-[12.5px] text-ink-3">All done.</li>}
                </ul>
              ) : (
                <ul className="divide-y divide-line/70 text-[12.5px]">
                  {[
                    [company.runs, 'pay run waiting for Daniel', 'pay runs waiting for Daniel', '/payroll'],
                    [company.leave, 'leave request', 'leave requests', '/leave'],
                    [company.claims, 'claim', 'claims', '/claims'],
                    [company.overtime, 'overtime day to decide', 'overtime days to decide', '/attendance'],
                    [company.fixes, 'missing clock out', 'missing clock outs', '/attendance'],
                  ].map(([n, one, many, to]) => (
                    <li key={String(one)} className="flex items-center justify-between py-2.5">
                      <Link to={String(to)} className="text-ink-2 hover:text-ink">
                        {Number(n) === 1 ? one : many}
                      </Link>
                      <span className="readout font-semibold text-ink">{n}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </Panel>
          <UpcomingPanel ctx={ctx} />
        </div>
      </div>
    </div>
  )
}
