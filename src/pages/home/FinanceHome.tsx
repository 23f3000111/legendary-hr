import { Link } from 'react-router-dom'
import { PageHeader } from '../../components/ui/PageHeader'
import { StatTile } from '../../components/ui/StatTile'
import { Panel, PanelHeader, Rule } from '../../components/ui/Panel'
import { buttonClasses } from '../../components/ui/Button'
import { Badge } from '../../components/ui/Badge'
import { Icon } from '../../components/ui/icons'
import { RunDecision } from '../../components/Decisions'
import { useData } from '../../store/useData'
import { useMe } from '../../store/useAuth'
import { useCtx } from '../../lib/hooks'
import { otForRun, payInputOf, pendingFor, payrollPeople, runLines, runOf, unpaidDaysIn } from '../../store/selectors'
import { runTotals } from '../../domain/payroll'
import { addMonths, DAYS_LONG, formatDate, formatMonth, lastDayOf, monthOf, weekday } from '../../domain/dates'
import { rm, rmWhole, round2 } from '../../domain/money'
import { firstName, greeting, RUN_WORD } from '../../lib/labels'

const RUN_SENTENCE = {
  open: 'is still open',
  submitted: 'is with Daniel for approval',
  approved: 'is approved and ready to pay',
  paid: 'is paid',
} as const

/** Finance's screen: the runs, what the next one still needs, and what is due to the authorities. */
export function FinanceHome() {
  const me = useMe()!
  const ctx = useCtx()
  const s = useData()
  const month = monthOf(ctx.today)
  const last = addMonths(month, -1)
  const current = runTotals(runLines(s, month, ctx))
  const lastRun = runOf(s, last)
  const lastTotals = runTotals(runLines(s, last, ctx))
  const statutory = round2(lastTotals.epfEe + lastTotals.epfEr + lastTotals.socsoEe + lastTotals.socsoEr + lastTotals.eisEe + lastTotals.eisEr + lastTotals.pcb + lastTotals.hrdf)
  const claimsNext = round2(s.claims.filter((c) => c.paidMonth === month && c.status === 'approved').reduce((a, c) => a + c.amount, 0))
  const pending = pendingFor(s, me.id, ctx)

  const people = payrollPeople(s, month)
  const promoters = people.filter((p) => p.role === 'promoter')
  const incentivesIn = promoters.filter((p) => payInputOf(s, month, p.id).incentive > 0).length
  const otWaiting = people.filter((p) => otForRun(s, p.id, month, ctx).pendingMin > 0).length
  const unpaid = people.filter((p) => unpaidDaysIn(s, p.id, month) > 0).length
  const partMonth = people.filter((p) => p.joinedOn > `${month}-01` || (p.leftOn && p.leftOn < lastDayOf(month))).length
  const recent = [...s.runs].sort((a, b) => b.month.localeCompare(a.month)).slice(0, 4)

  const checks = [
    { done: incentivesIn === promoters.length, text: `Sales incentives entered for ${incentivesIn} of ${promoters.length} promoters.` },
    { done: otWaiting === 0, text: otWaiting === 0 ? `${formatMonth(last)}'s overtime is all decided.` : `${otWaiting} people have ${formatMonth(last)} overtime still waiting for Karen.` },
    { done: true, text: unpaid === 0 ? 'Nobody has unpaid leave this month.' : `${unpaid} ${unpaid === 1 ? 'person has' : 'people have'} unpaid leave this month. It comes off by itself.` },
    { done: true, text: partMonth === 0 ? 'Everyone is paid for the whole month.' : `${partMonth} ${partMonth === 1 ? 'person is' : 'people are'} paid for part of the month, joining or leaving.` },
  ]

  return (
    <div className="space-y-5">
      <PageHeader
        kicker={DAYS_LONG[weekday(ctx.today)]}
        title={`${greeting(ctx.nowMin)}, ${firstName(me.name)}`}
        meta={`${formatMonth(last)}'s pay run ${lastRun ? RUN_SENTENCE[lastRun.status] : 'has not started'}. Pay day is ${formatDate(lastRun?.payDate ?? `${month}-07`)}.`}
        actions={
          <Link to={`/payroll/${month}`} className={buttonClasses('primary')}>
            <Icon name="coins" className="h-4 w-4" />
            {formatMonth(month)} run
          </Link>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile tone="emerald" icon="coins" label={`${formatMonth(month).split(' ')[0]} so far`} value={current.net} format={rmWhole} footnote={`${current.people} people, worked out live`} to={`/payroll/${month}`} />
        <StatTile tone="teal" icon="send" label={`${formatMonth(last).split(' ')[0]} run`} value={lastTotals.net} format={rmWhole} footnote={lastRun ? RUN_WORD[lastRun.status].text : 'No run'} to={`/payroll/${last}`} />
        <StatTile tone="sky" icon="shield" label="Due by the 15th" value={statutory} format={rmWhole} footnote="EPF, SOCSO, EIS, PCB, HRDF" to="/payroll?tab=statutory" />
        <StatTile tone="violet" icon="receipt" label="Claims to repay" value={claimsNext} format={rmWhole} footnote={`with ${formatMonth(month).split(' ')[0]} pay`} to="/claims" />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Panel>
          <PanelHeader title={`Before ${formatMonth(month)}'s run goes`} meta="What the run still needs. It can be sent once the month is over." />
          <Rule />
          <ul className="space-y-2.5 px-4 py-4 sm:px-5">
            {checks.map((c) => (
              <li key={c.text} className="flex items-start gap-2.5 text-[12.5px] text-ink-2">
                <Icon name={c.done ? 'checkCircle' : 'alert'} className={`mt-0.5 h-4 w-4 shrink-0 ${c.done ? 'text-good' : 'text-warn'}`} />
                {c.text}
              </li>
            ))}
          </ul>
        </Panel>

        <Panel>
          <PanelHeader title={`${formatMonth(last)}: due to the authorities`} meta={`Employee and employer shares together, payable by 15 ${formatMonth(month).split(' ')[0]}.`} />
          <Rule />
          <table className="mx-4 my-3 w-[calc(100%-2rem)] text-[12.5px] sm:mx-5 sm:w-[calc(100%-2.5rem)]">
            <tbody>
              {[
                ['EPF (KWSP)', lastTotals.epfEe + lastTotals.epfEr],
                ['SOCSO (PERKESO)', lastTotals.socsoEe + lastTotals.socsoEr],
                ['EIS', lastTotals.eisEe + lastTotals.eisEr],
                ['PCB (LHDN)', lastTotals.pcb],
                ['HRDF levy', lastTotals.hrdf],
              ].map(([label, n]) => (
                <tr key={String(label)} className="border-b border-line/70">
                  <td className="py-2 text-ink-2">{label}</td>
                  <td className="readout py-2 text-right text-ink">{rm(Number(n))}</td>
                </tr>
              ))}
              <tr>
                <td className="py-2 font-medium text-ink">Total</td>
                <td className="readout py-2 text-right font-semibold text-ink">{rm(statutory)}</td>
              </tr>
            </tbody>
          </table>
        </Panel>
      </div>

      <Panel>
        <PanelHeader title="Pay runs" meta="Finance sends, Daniel approves, Finance pays." />
        <Rule />
        <ul className="px-4 sm:px-5">
          {pending.runs.map((r) => (
            <RunDecision key={r.month} run={r} ctx={ctx} />
          ))}
          {recent
            .filter((r) => !pending.runs.includes(r))
            .map((r) => {
              const t = runTotals(runLines(s, r.month, ctx))
              return (
                <li key={r.month} className="flex flex-wrap items-center justify-between gap-3 border-b border-line/70 py-3 last:border-0">
                  <Link to={`/payroll/${r.month}`} className="text-[13px] font-medium text-ink hover:text-primary">
                    {formatMonth(r.month)}
                  </Link>
                  <span className="readout text-[12.5px] text-ink-2">
                    {t.people} people · {rm(t.net)}
                  </span>
                  <Badge tone={RUN_WORD[r.status].tone}>{RUN_WORD[r.status].text}</Badge>
                </li>
              )
            })}
        </ul>
      </Panel>
    </div>
  )
}
