import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Panel, PanelHeader } from '../../components/ui/Panel'
import { buttonClasses } from '../../components/ui/Button'
import { Badge } from '../../components/ui/Badge'
import { Icon } from '../../components/ui/icons'
import { RunDecision } from '../../components/Decisions'
import { Hello } from '../../components/bento/Hello'
import { Bento, Cell } from '../../components/bento/Bento'
import { HourBars } from '../../components/bento/HourBars'
import { Dial, DialCard, RoundAction } from '../../components/bento/Dial'
import { Accordion, FoldLine } from '../../components/bento/Accordion'
import { WeekCalendar } from '../../components/bento/WeekCalendar'
import { useData } from '../../store/useData'
import { useMe } from '../../store/useAuth'
import { useCtx } from '../../lib/hooks'
import { otForRun, payInputOf, pendingFor, payrollPeople, runLines, runOf, unpaidDaysIn } from '../../store/selectors'
import { payByMonth } from '../../store/insights'
import { weekEvents } from '../../store/week'
import { runTotals } from '../../domain/payroll'
import { addDays, addMonths, DAYS_LONG, formatDate, formatMonth, lastDayOf, monthOf, monthShort, weekday, weekStart, yearOf } from '../../domain/dates'
import { compact, rm, rmWhole, round2 } from '../../domain/money'
import { firstName, greeting, RUN_WORD } from '../../lib/labels'

const RUN_SENTENCE = {
  open: 'is still open',
  submitted: 'is with Davy for approval',
  approved: 'is approved and ready to pay',
  paid: 'is paid',
} as const

/** Finance's screen: the runs, what the next one still needs, and what is due to the authorities. */
export function FinanceHome() {
  const me = useMe()!
  const ctx = useCtx()
  const s = useData()
  const [monday, setMonday] = useState(() => weekStart(ctx.today))
  const month = monthOf(ctx.today)
  const last = addMonths(month, -1)
  const current = runTotals(runLines(s, month, ctx))
  const lastRun = runOf(s, last)
  const lt = runTotals(runLines(s, last, ctx))
  const statutory = round2(lt.epfEe + lt.epfEr + lt.socsoEe + lt.socsoEr + lt.eisEe + lt.eisEr + lt.pcb + lt.hrdf)
  const claimsNext = round2(s.claims.filter((c) => c.paidMonth === month && c.status === 'approved').reduce((a, c) => a + c.amount, 0))
  const pending = pendingFor(s, me.id, ctx)

  const people = payrollPeople(s, month)
  const promoters = people.filter((p) => p.role === 'promoter')
  const incentivesIn = promoters.filter((p) => payInputOf(s, month, p.id).incentive > 0).length
  const otWaiting = people.filter((p) => otForRun(s, p.id, month, ctx).pendingMin > 0).length
  const unpaid = people.filter((p) => unpaidDaysIn(s, p.id, month) > 0).length
  const partMonth = people.filter((p) => p.joinedOn > `${month}-01` || (p.leftOn && p.leftOn < lastDayOf(month))).length
  const recent = [...s.runs].sort((a, b) => b.month.localeCompare(a.month)).slice(0, 5)
  const pay = payByMonth(s, ctx, yearOf(ctx.today)).filter((r) => runOf(s, r.month)?.status !== 'open')
  const ytdNet = pay.reduce((a, r) => a + r.net, 0)

  const checks = [
    { done: incentivesIn === promoters.length, text: `Sales incentives entered for ${incentivesIn} of ${promoters.length} promoters.` },
    { done: otWaiting === 0, text: otWaiting === 0 ? `${formatMonth(last)}'s overtime is all decided.` : `${otWaiting} people have ${formatMonth(last)} overtime still waiting for Kelly.` },
    { done: true, text: unpaid === 0 ? 'Nobody has unpaid leave this month.' : `${unpaid} ${unpaid === 1 ? 'person has' : 'people have'} unpaid leave this month. It comes off by itself.` },
    { done: true, text: partMonth === 0 ? 'Everyone is paid for the whole month.' : `${partMonth} ${partMonth === 1 ? 'person is' : 'people are'} paid for part of the month, joining or leaving.` },
  ]
  const ready = checks.filter((c) => c.done).length
  const wages = round2(lt.gross - lt.otPay - lt.restDayPay - lt.incentive)
  const extras = round2(lt.otPay + lt.restDayPay + lt.incentive)
  const employer = round2(lt.epfEr + lt.socsoEr + lt.eisEr + lt.hrdf)
  const lastName = formatMonth(last).split(' ')[0]
  const due15 = formatDate(`${month}-15`)

  return (
    <div>
      <Hello
        kicker={`${DAYS_LONG[weekday(ctx.today)]}, ${formatDate(ctx.today)}`}
        title={`${greeting(ctx.nowMin)}, ${firstName(me.name)}`}
        aside={
          <Link to={`/payroll/${month}`} className={buttonClasses('primary')}>
            <Icon name="coins" className="h-4 w-4" />
            {formatMonth(month)} run
          </Link>
        }
        splitLabel={`What ${lastName}'s pay cost the company`}
        split={[
          { label: 'Basic and allowances', value: wages, look: 'ink', display: rm(wages) },
          { label: 'Overtime and incentives', value: extras, look: 'honey', display: rm(extras) },
          { label: 'Employer EPF, SOCSO, EIS, HRDF', value: employer, look: 'hatch', display: rm(employer) },
          { label: 'Claims', value: lt.claims, look: 'outline', display: rm(lt.claims) },
        ]}
        figures={[
          { value: compact(current.net), label: `RM, ${monthShort(month)} so far`, icon: 'coins', to: `/payroll/${month}` },
          { value: compact(statutory), label: `RM, due ${due15.replace(/ \d{4}$/, '')}`, icon: 'shield', to: '/payroll?tab=statutory' },
          { value: compact(claimsNext), label: 'RM, claims to repay', icon: 'receipt', to: '/claims' },
        ]}
      />

      <Bento className="grid-flow-dense md:grid-cols-2 xl:grid-cols-4">
        <Cell>
          <article className="relative flex h-full min-h-[290px] flex-col justify-between overflow-hidden rounded-card bg-[#1E1B16] p-5 text-white shadow-tile">
            <span aria-hidden="true" className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-honey/25 blur-3xl" />
            <div className="relative flex items-center justify-between gap-2">
              <span className="rounded-full bg-white/10 px-3 py-1 text-[12px]">{formatMonth(month)}, worked out live</span>
            </div>
            <div className="relative">
              <p className="font-display text-[46px] font-light leading-none tracking-[-0.035em]">{rmWhole(current.net)}</p>
              <p className="mt-2 text-[13px] text-white/65">
                Net pay so far for {current.people} people. It goes to Davy once the month is over.
              </p>
            </div>
            <Link to={`/payroll/${month}`} className="relative flex items-center justify-between gap-3 rounded-[20px] bg-white/10 p-2 pl-4 transition-colors hover:bg-white/15">
              <span className="text-[13px] text-white/80">Every line, live</span>
              <span className="rounded-full bg-honey px-4 py-2 text-[13px] font-medium text-[#1E1B16]">Open the run</span>
            </Link>
          </article>
        </Cell>

        <Cell>
          <HourBars
            title="Net pay by month"
            to="/payroll"
            toLabel="Payroll"
            figure={compact(ytdNet)}
            figureNote={
              <>
                RM net pay, January
                <br />
                to {formatMonth(pay[pay.length - 1]?.month ?? last).split(' ')[0]}
              </>
            }
            bars={pay.map((r) => ({
              key: r.month,
              label: monthShort(r.month).charAt(0),
              value: r.net,
              detail: `${formatMonth(r.month)} · ${rm(r.net)} to ${r.people} people`,
            }))}
            highlight={pay.length - 1}
            format={(n) => `RM ${compact(n)}`}
          />
        </Cell>

        <Cell>
          <DialCard
            title={`Before ${monthShort(month)}'s run goes`}
            to={`/payroll/${month}`}
            toLabel={`${formatMonth(month)} run`}
            dial={<Dial fraction={ready / checks.length} centre={`${ready}/${checks.length}`} caption="checks ready" label={`${ready} of ${checks.length} checks ready`} />}
            foot={checks.find((c) => !c.done)?.text ?? 'Ready to send once the month is over.'}
            action={<RoundAction to={`/payroll/${month}`} label={`Open the ${formatMonth(month)} run`} icon="coins" />}
          />
        </Cell>

        <Cell className="md:col-span-2 xl:relative xl:col-span-1 xl:row-span-2">
          <Panel dark className="flex h-full flex-col xl:absolute xl:inset-0">
            <PanelHeader title="Pay runs" meta="Finance sends, Davy approves, Finance pays." to="/payroll" toLabel="Payroll" />
            <div className="max-h-[640px] min-h-0 flex-1 overflow-y-auto px-5 pb-3 sm:px-6 xl:max-h-none">
              <ul>
                {pending.runs.map((r) => (
                  <RunDecision key={r.month} run={r} ctx={ctx} />
                ))}
                {recent
                  .filter((r) => !pending.runs.includes(r))
                  .map((r) => {
                    const t = runTotals(runLines(s, r.month, ctx))
                    return (
                      <li key={r.month} className="border-b border-line py-3 last:border-0">
                        <Link to={`/payroll/${r.month}`} className="flex items-center gap-3">
                          <span
                            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                              r.status === 'paid' ? 'bg-honey text-[#1E1B16]' : 'border-[1.5px] border-line-strong text-ink-3'
                            }`}
                          >
                            {r.status === 'paid' && <Icon name="check" className="h-4 w-4" strokeWidth={2.4} />}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block text-[13.5px] text-ink">{formatMonth(r.month)}</span>
                            <span className="readout block text-[11.5px] text-ink-3">
                              {t.people} people · {rm(t.net)}
                            </span>
                          </span>
                          <Badge tone={RUN_WORD[r.status].tone}>{RUN_WORD[r.status].text}</Badge>
                        </Link>
                      </li>
                    )
                  })}
              </ul>
              <p className="mt-2 text-[12px] text-ink-3">
                {formatMonth(last)}'s run {lastRun ? RUN_SENTENCE[lastRun.status] : 'has not started'}.
              </p>
            </div>
          </Panel>
        </Cell>

        <Cell>
          <Panel className="h-full">
            <PanelHeader title={`Due by ${due15.replace(/ \d{4}$/, '')}`} meta={`${lastName}'s, both shares.`} to="/payroll?tab=statutory" toLabel="Statutory" />
            <Accordion
              defaultOpen="epf"
              items={[
                {
                  id: 'epf',
                  title: 'EPF (KWSP)',
                  value: rmWhole(lt.epfEe + lt.epfEr),
                  body: (
                    <>
                      <FoldLine label="From pay" value={rm(lt.epfEe)} />
                      <FoldLine label="The company's share" value={rm(lt.epfEr)} />
                    </>
                  ),
                },
                {
                  id: 'socso',
                  title: 'SOCSO (PERKESO)',
                  value: rmWhole(lt.socsoEe + lt.socsoEr),
                  body: (
                    <>
                      <FoldLine label="From pay" value={rm(lt.socsoEe)} />
                      <FoldLine label="The company's share" value={rm(lt.socsoEr)} />
                    </>
                  ),
                },
                {
                  id: 'eis',
                  title: 'EIS',
                  value: rmWhole(lt.eisEe + lt.eisEr),
                  body: (
                    <>
                      <FoldLine label="From pay" value={rm(lt.eisEe)} />
                      <FoldLine label="The company's share" value={rm(lt.eisEr)} />
                    </>
                  ),
                },
                { id: 'pcb', title: 'PCB (LHDN)', value: rmWhole(lt.pcb), body: <FoldLine label="Tax taken from pay" value={rm(lt.pcb)} /> },
                { id: 'hrdf', title: 'HRDF levy', value: rmWhole(lt.hrdf), body: <FoldLine label="1% of wages, the company's" value={rm(lt.hrdf)} /> },
                { id: 'all', title: 'All of it', value: rmWhole(statutory), body: <FoldLine label={`Payable by ${due15}`} value={rm(statutory)} /> },
              ]}
            />
          </Panel>
        </Cell>

        <Cell className="md:col-span-2">
          <Panel className="h-full">
            <PanelHeader title="This week" meta="Pay day, payments due, holidays and leave." />
            <WeekCalendar
              monday={monday}
              today={ctx.today}
              onWeek={(d) => setMonday(addDays(monday, 7 * d))}
              events={weekEvents(s, ctx, monday, ['pay', 'statutory', 'holidays', 'joiners', 'leave'])}
            />
          </Panel>
        </Cell>
      </Bento>

      <Panel className="mt-4">
        <PanelHeader title={`Before ${formatMonth(month)}'s run goes`} meta="What the run still needs. It can be sent once the month is over." />
        <ul className="grid gap-x-8 gap-y-3 px-5 pb-5 sm:px-6 md:grid-cols-2">
          {checks.map((c) => (
            <li key={c.text} className="flex items-start gap-3 text-[13.5px] text-ink-2">
              <span className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${c.done ? 'bg-honey text-[#1E1B16]' : 'bg-warn-soft text-warn'}`}>
                <Icon name={c.done ? 'check' : 'alert'} className="h-3.5 w-3.5" strokeWidth={2.2} />
              </span>
              {c.text}
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  )
}
