import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Panel, PanelHeader } from '../../components/ui/Panel'
import { buttonClasses } from '../../components/ui/Button'
import { Avatar } from '../../components/ui/Avatar'
import { Icon } from '../../components/ui/icons'
import { CountersBoard } from '../../components/StoreBoard'
import { ClaimDecision, FixDecision, LeaveDecision, OvertimeDecision, RunDecision } from '../../components/Decisions'
import { Hello } from '../../components/bento/Hello'
import { Bento, Cell } from '../../components/bento/Bento'
import { Dial, DialCard, RoundAction } from '../../components/bento/Dial'
import { Accordion, FoldLine } from '../../components/bento/Accordion'
import { TeamCalendar } from '../../components/bento/TeamCalendar'
import { Messages, homeMessages } from '../../components/bento/Messages'
import { useData } from '../../store/useData'
import { useCan, useMe } from '../../store/useAuth'
import { useCtx } from '../../lib/hooks'
import { boardOf, pendingFor, runLines, runOf } from '../../store/selectors'
import { awayToday, companyPending, payByMonth } from '../../store/insights'
import { teamToday } from '../../store/today'
import { addMonths, DAYS_LONG, formatDate, formatDay, formatMonth, monthOf, weekday, yearOf } from '../../domain/dates'
import { rm, rmWhole } from '../../domain/money'
import { runTotals } from '../../domain/payroll'
import { shiftOf, storeById } from '../../data/stores'
import { firstName, greeting, RUN_WORD } from '../../lib/labels'

/** A card that opens like a drop-down menu: closed, it shows one line and a figure. */
function DropCard({ title, figure, children }: { title: string; figure: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false)
  return (
    <Panel className="h-full">
      <button onClick={() => setOpen((v) => !v)} aria-expanded={open} className="flex w-full items-center gap-3 px-5 py-5 text-left sm:px-6">
        <span className="min-w-0 flex-1">
          <span className="block font-display text-[18px] text-ink">{title}</span>
          <span className="block text-[13px] text-ink-3">{open ? 'Close to fold it away.' : 'Open for the figures.'}</span>
        </span>
        <span className="readout text-[15px] text-ink">{figure}</span>
        <span className={`flex h-8 w-8 items-center justify-center rounded-full bg-sunken transition-transform duration-300 ${open ? 'rotate-180' : ''}`}>
          <Icon name="chevronDown" className="h-4 w-4 text-ink-2" />
        </span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }} className="overflow-hidden">
            {children}
          </motion.div>
        )}
      </AnimatePresence>
    </Panel>
  )
}

/** Davy's screen, and the founder's, which is the same with every button gone. */
export function LeadershipHome() {
  const me = useMe()!
  const can = useCan()
  const ctx = useCtx()
  const s = useData()

  const team = teamToday(s, ctx)
  const boards = boardOf(s, ctx)
  const onShiftNow = boards.flatMap((b) => b.people).filter((p) => p.state !== 'upcoming' && p.state !== 'done')
  const inNow = onShiftNow.filter((p) => p.state === 'in' || p.state === 'late').length
  const shortToday = boards.filter((b) => b.short > 0)
  const away = awayToday(s, ctx)
  const mine = pendingFor(s, me.id, ctx)
  const company = companyPending(s, ctx)
  const waiting = can.canEdit ? mine.total : company.leave + company.claims + company.overtime + company.fixes + company.runs
  const staff = s.people.filter((p) => p.employee && p.status !== 'left' && p.joinedOn <= ctx.today)

  // Pay this year, the runs already sent.
  const lastMonth = addMonths(monthOf(ctx.today), -1)
  const run = runOf(s, lastMonth)
  const runTotal = run ? runTotals(runLines(s, lastMonth, ctx)) : null
  const pay = payByMonth(s, ctx, yearOf(ctx.today)).filter((r) => runOf(s, r.month)?.status !== 'open')
  const ytd = (f: (r: (typeof pay)[number]) => number) => pay.reduce((a, r) => a + f(r), 0)
  const through = formatMonth(pay[pay.length - 1]?.month ?? lastMonth).split(' ')[0]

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
        <Cell className="md:col-span-2 xl:col-span-3">
          <TeamCalendar ctx={ctx} kinds={['pay', 'statutory', 'holidays', 'training', 'joiners', 'leave', 'probation', 'birthdays']} />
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
            foot={`${team.late.length} in late today.`}
            action={<RoundAction to="/roster" label="Open the roster" icon="calendar" />}
          />
        </Cell>

        <Cell>
          <Panel className="h-full">
            <PanelHeader title="Away today" meta={away.length ? `${away.length} off work.` : 'Nobody is off today.'} to="/leave" toLabel="Leave" />
            <ul className="px-3 pb-3">
              {away.map((a) => (
                <li key={a.person.id}>
                  <Link to={`/people/${a.person.id}`} className="flex items-center gap-3 rounded-[16px] px-2 py-2 transition-colors hover:bg-sunken/60">
                    <Avatar person={a.person} size="sm" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13.5px] text-ink">{a.person.name}</span>
                      <span className="block truncate text-[11.5px] text-ink-3">
                        {a.pending ? 'Reported sick this morning' : `${a.leave.type === 'sick' ? 'Sick leave' : 'On leave'}${a.leave.to === ctx.today ? ', back tomorrow' : ` until ${formatDay(a.leave.to)}`}`}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </Panel>
        </Cell>

        <Cell>
          <Panel className="h-full">
            <PanelHeader title="Counters short today" meta={shortToday.length ? 'Kelly fills these from the people free.' : 'Every counter is covered today.'} to="/roster" toLabel="Roster" />
            <ul className="px-3 pb-3">
              {shortToday.flatMap((b) =>
                b.coverage
                  .filter((c) => c.short > 0)
                  .map((c) => (
                    <li key={b.storeId + c.shift} className="flex items-center justify-between gap-3 rounded-[16px] px-3 py-2.5 text-[13px]">
                      <span className="text-ink">
                        {storeById(b.storeId)?.shortName} {shiftOf(b.storeId, c.shift)?.label.toLowerCase()}
                      </span>
                      <span className="rounded-full bg-critical-soft px-2.5 py-0.5 text-[11.5px] text-critical">{c.short === c.need ? 'nobody' : `${c.short} short`}</span>
                    </li>
                  )),
              )}
            </ul>
          </Panel>
        </Cell>
      </Bento>

      <div className="mt-4">
        <CountersBoard ctx={ctx} />
      </div>

      <div className="mt-4 grid items-start gap-4 xl:grid-cols-2">
        <Messages items={homeMessages(s, ctx, ['joiners', 'hours', 'probation', 'documents', 'holidays'])} />
        <DropCard title="Pay this year" figure={rmWhole(ytd((r) => r.wages + r.extras + r.employer))}>
          <Accordion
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
              { id: 'wages', title: 'Basic and allowances', value: rmWhole(ytd((r) => r.wages)), body: <FoldLine label={`January to ${through}`} value={rm(ytd((r) => r.wages))} /> },
              { id: 'extras', title: 'Overtime and incentives', value: rmWhole(ytd((r) => r.extras)), body: <FoldLine label={`January to ${through}`} value={rm(ytd((r) => r.extras))} /> },
              {
                id: 'employer',
                title: 'EPF, SOCSO, EIS, HRDF',
                value: rmWhole(ytd((r) => r.employer)),
                body: <FoldLine label="The company's share" value={rm(ytd((r) => r.employer))} />,
              },
            ]}
          />
        </DropCard>
      </div>
    </div>
  )
}
