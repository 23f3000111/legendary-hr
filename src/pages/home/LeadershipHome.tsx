import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Panel, PanelHeader } from '../../components/ui/Panel'
import { buttonClasses } from '../../components/ui/Button'
import { CountersBoard } from '../../components/StoreBoard'
import { ClaimDecision, FixDecision, LeaveDecision, OvertimeDecision, RunDecision } from '../../components/Decisions'
import { Hello } from '../../components/bento/Hello'
import { Bento, Cell } from '../../components/bento/Bento'
import { Spotlight } from '../../components/bento/Spotlight'
import { HourBars } from '../../components/bento/HourBars'
import { Dial, DialCard, RoundAction } from '../../components/bento/Dial'
import { Accordion, FoldLine } from '../../components/bento/Accordion'
import { WeekCalendar } from '../../components/bento/WeekCalendar'
import { useData } from '../../store/useData'
import { useCan, useMe } from '../../store/useAuth'
import { useCtx } from '../../lib/hooks'
import { boardOf, pendingFor, runLines, runOf } from '../../store/selectors'
import { companyPending, payByMonth, upcoming } from '../../store/insights'
import { teamToday } from '../../store/today'
import { hoursByDay, hm } from '../../store/hours'
import { weekEvents } from '../../store/week'
import { runTotals } from '../../domain/payroll'
import { addDays, addMonths, DAYS, DAYS_LONG, formatDate, formatDay, formatMonth, formatShort, monthOf, weekday, weekStart, yearOf } from '../../domain/dates'
import { rm, rmWhole } from '../../domain/money'
import { firstName, greeting, RUN_WORD } from '../../lib/labels'

/** Davy's screen, and the founder's, which is the same with every button gone. */
export function LeadershipHome() {
  const me = useMe()!
  const can = useCan()
  const ctx = useCtx()
  const s = useData()
  const [monday, setMonday] = useState(() => weekStart(ctx.today))

  const team = teamToday(s, ctx)
  const boards = boardOf(s, ctx)
  const onShiftNow = boards.flatMap((b) => b.people).filter((p) => p.state !== 'upcoming' && p.state !== 'done')
  const inNow = onShiftNow.filter((p) => p.state === 'in' || p.state === 'late').length
  const shortToday = boards.reduce((a, b) => a + b.short, 0)
  const mine = pendingFor(s, me.id, ctx)
  const company = companyPending(s, ctx)
  const waiting = can.canEdit ? mine.total : company.leave + company.claims + company.overtime + company.fixes + company.runs
  const staff = s.people.filter((p) => p.employee && p.status !== 'left' && p.joinedOn <= ctx.today)

  // Hours at the counters, the last seven days.
  const promoters = staff.filter((p) => p.role === 'promoter').map((p) => p.id)
  const dates = Array.from({ length: 7 }, (_, i) => addDays(ctx.today, i - 6))
  const hours = hoursByDay(s, ctx, promoters, dates)
  const past = hours.slice(0, 6).filter((h) => h.people > 0)
  const avg = past.length ? past.reduce((a, h) => a + h.minutes, 0) / past.length : 0

  // Pay this year, the runs already sent.
  const lastMonth = addMonths(monthOf(ctx.today), -1)
  const run = runOf(s, lastMonth)
  const runTotal = run ? runTotals(runLines(s, lastMonth, ctx)) : null
  const pay = payByMonth(s, ctx, yearOf(ctx.today)).filter((r) => runOf(s, r.month)?.status !== 'open')
  const ytd = (f: (r: (typeof pay)[number]) => number) => pay.reduce((a, r) => a + f(r), 0)
  const through = formatMonth(pay[pay.length - 1]?.month ?? lastMonth).split(' ')[0]

  const joiner = upcoming(s, ctx).joiners[0]

  return (
    <div>
      <Hello
        kicker={`${DAYS_LONG[weekday(ctx.today)]}, ${formatDate(ctx.today)}`}
        title={`${greeting(ctx.nowMin)}, ${firstName(me.name)}`}
        splitLabel="Everyone who clocks in, right now"
        split={[
          { label: 'At work now', value: team.atWork.length, look: 'ink', unit: 'people' },
          { label: 'Not in yet', value: team.notIn.length, look: 'hatch', unit: 'people' },
          { label: 'On leave', value: team.onLeave.length, look: 'honey', unit: 'people' },
          { label: 'Not on shift now', value: team.notNow.length, look: 'outline', unit: 'people' },
        ]}
        figures={[
          { value: staff.length, label: 'Team', icon: 'users', to: '/people' },
          { value: boards.length, label: 'Counters open', icon: 'store', onClick: () => document.getElementById('counters')?.scrollIntoView({ behavior: 'smooth' }) },
          { value: waiting, label: can.canEdit ? 'Waiting for you' : 'Waiting', icon: 'checkCircle', onClick: () => document.getElementById('waiting')?.scrollIntoView({ behavior: 'smooth' }) },
        ]}
      />

      <Bento className="grid-flow-dense md:grid-cols-2 xl:grid-cols-4">
        <Cell>
          {joiner ? (
            <Spotlight
              person={joiner}
              label="Joins next"
              caption={`${joiner.title}, ${joiner.town ?? 'head office'}`}
              chip={formatShort(joiner.joinedOn)}
              to="/onboarding"
              className="h-full"
            />
          ) : (
            <Spotlight person={me} label="You" chip={me.title} className="h-full" />
          )}
        </Cell>

        <Cell>
          <HourBars
            title="Hours at the counters"
            to="/attendance"
            toLabel="Attendance"
            figure={`${(avg / 60).toFixed(1)} h`}
            figureNote={
              <>
                A promoter's average day,
                <br />
                the last seven days
              </>
            }
            bars={hours.map((h, i) => ({
              key: h.date,
              label: DAYS[weekday(h.date)].charAt(0),
              value: h.minutes,
              muted: h.people === 0,
              detail: h.people ? `${formatDay(h.date)} · ${hm(h.minutes)} on average · ${h.people} clocked in${i === 6 ? ' so far' : ''}` : `${formatDay(h.date)} · nobody clocked in`,
            }))}
            highlight={6}
            format={hm}
            scaleTo={9 * 60}
          />
        </Cell>

        <Cell>
          <DialCard
            title="At the counters now"
            to="/attendance"
            toLabel="Attendance"
            dial={
              <Dial
                fraction={onShiftNow.length ? inNow / onShiftNow.length : 0}
                centre={onShiftNow.length ? `${inNow}/${onShiftNow.length}` : inNow}
                caption={onShiftNow.length ? 'on shift and clocked in' : 'nobody is on shift right now'}
                label={`${inNow} of ${onShiftNow.length} people on shift are clocked in`}
              />
            }
            foot={
              shortToday > 0
                ? `${shortToday} ${shortToday === 1 ? 'shift is' : 'shifts are'} short today. ${team.late.length} in late.`
                : `Every counter is covered today. ${team.late.length} in late.`
            }
            action={<RoundAction to="/roster" label="Open the roster" icon="calendar" />}
          />
        </Cell>

        <Cell className="md:col-span-2 xl:relative xl:col-span-1 xl:row-span-2">
          <Panel dark id="waiting" className="flex h-full flex-col xl:absolute xl:inset-0">
            <PanelHeader
              title={can.canEdit ? 'Waiting for you' : 'Waiting on decisions'}
              meta={
                can.canEdit
                  ? mine.total === 0
                    ? 'Nothing needs you right now.'
                    : 'Kelly decides the counters, the warehouse and Finance. These are yours.'
                  : 'Who is waiting on whom. Only Davy, Kelly and Finance act on these.'
              }
              action={<span className="readout font-display text-[30px] font-light leading-none text-ink">{waiting}</span>}
            />
            <div className="max-h-[640px] min-h-0 flex-1 overflow-y-auto px-5 pb-3 sm:px-6 xl:max-h-none">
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
                  {mine.total === 0 && <li className="py-6 text-[13px] text-ink-3">All done. Decisions arrive here as they are sent.</li>}
                </ul>
              ) : (
                <ul className="divide-y divide-line text-[13.5px]">
                  {[
                    [company.runs, 'pay run waiting for Davy', 'pay runs waiting for Davy', '/payroll'],
                    [company.leave, 'leave request', 'leave requests', '/leave'],
                    [company.claims, 'claim', 'claims', '/claims'],
                    [company.overtime, 'overtime day to decide', 'overtime days to decide', '/attendance'],
                    [company.fixes, 'missing clock out', 'missing clock outs', '/attendance'],
                  ].map(([n, one, many, to]) => (
                    <li key={String(one)} className="flex items-center justify-between py-3">
                      <Link to={String(to)} className="text-ink-2 hover:text-ink">
                        {Number(n) === 1 ? one : many}
                      </Link>
                      <span className="readout font-medium text-ink">{n}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </Panel>
        </Cell>

        <Cell>
          <Panel className="h-full">
            <PanelHeader title="Pay this year" to="/payroll" toLabel="Payroll" />
            <Accordion
              defaultOpen="run"
              items={[
                {
                  id: 'run',
                  title: `${formatMonth(lastMonth)} run`,
                  value: run ? RUN_WORD[run.status].text : 'Not started',
                  body: (
                    <>
                      <FoldLine label="Net pay" value={rm(runTotal?.net ?? 0)} />
                      <FoldLine label="People paid" value={runTotal?.people ?? 0} />
                      <FoldLine label="Cost to the company" value={rm(runTotal?.employerCost ?? 0)} />
                      <FoldLine label="Pay day" value={run ? formatDate(run.payDate) : 'n/a'} />
                      <Link to={`/payroll/${lastMonth}`} className={`${buttonClasses('secondary', 'sm')} mt-2`}>
                        Open the run
                      </Link>
                    </>
                  ),
                },
                {
                  id: 'wages',
                  title: 'Basic and allowances',
                  value: rmWhole(ytd((r) => r.wages)),
                  body: <FoldLine label={`January to ${through}`} value={rm(ytd((r) => r.wages))} />,
                },
                {
                  id: 'extras',
                  title: 'Overtime and incentives',
                  value: rmWhole(ytd((r) => r.extras)),
                  body: <FoldLine label={`January to ${through}`} value={rm(ytd((r) => r.extras))} />,
                },
                {
                  id: 'employer',
                  title: 'EPF, SOCSO, EIS, HRDF',
                  value: rmWhole(ytd((r) => r.employer)),
                  body: (
                    <>
                      <FoldLine label="The company's share" value={rm(ytd((r) => r.employer))} />
                      <FoldLine label={`January to ${through}, all of it`} value={rm(ytd((r) => r.wages + r.extras + r.employer))} />
                    </>
                  ),
                },
              ]}
            />
          </Panel>
        </Cell>

        <Cell className="md:col-span-2">
          <Panel className="h-full">
            <PanelHeader title="This week" meta="Leave, holidays, training, first days and pay day." />
            <WeekCalendar
              monday={monday}
              today={ctx.today}
              onWeek={(d) => setMonday(addDays(monday, 7 * d))}
              events={weekEvents(s, ctx, monday, ['pay', 'statutory', 'holidays', 'training', 'joiners', 'leave', 'probation', 'birthdays'])}
            />
          </Panel>
        </Cell>
      </Bento>

      <div className="mt-4">
        <CountersBoard ctx={ctx} />
      </div>
    </div>
  )
}
