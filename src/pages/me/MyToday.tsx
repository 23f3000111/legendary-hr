import { useState } from 'react'
import { Link } from 'react-router-dom'
import { PageHeader } from '../../components/ui/PageHeader'
import { Panel, PanelHeader, Rule } from '../../components/ui/Panel'
import { Button, buttonClasses } from '../../components/ui/Button'
import { Badge } from '../../components/ui/Badge'
import { ClockCard } from '../../components/ClockCard'
import { ApplyLeave } from '../../components/ApplyLeave'
import { NewClaim } from '../../components/NewClaim'
import { WeekStrip } from './MyRoster'
import { useData } from '../../store/useData'
import { useMe } from '../../store/useAuth'
import { useCtx } from '../../lib/hooks'
import { balancesOf, payslipsOf } from '../../store/selectors'
import { formatDay, formatMonth, formatShort, weekStart, yearOf } from '../../domain/dates'
import { LEAVE_TYPES } from '../../domain/leave'
import { rm } from '../../domain/money'
import { greeting, CLAIM_WORD, REQUEST_WORD } from '../../lib/labels'
import { audienceIncludes } from '../notices/NoticesPage'

/** A person's own day: the shift, the clock, the week, what is left and what is waiting. */
export function MyToday() {
  const me = useMe()!
  const ctx = useCtx()
  const s = useData()
  const [leaveOpen, setLeaveOpen] = useState(false)
  const [claimOpen, setClaimOpen] = useState(false)
  const balances = balancesOf(s, me.id, yearOf(ctx.today), ctx.today)
  const slip = payslipsOf(s, me.id)[0]
  const requests = s.leave.filter((l) => l.personId === me.id && (l.status === 'pending' || (l.status === 'approved' && l.to >= ctx.today)))
  const claims = s.claims.filter((c) => c.personId === me.id && (c.status === 'submitted' || c.status === 'approved'))
  const notices = s.announcements
    .filter((a) => audienceIncludes(a.audience, me))
    .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.postedAt.localeCompare(a.postedAt))
    .slice(0, 3)
  const unread = notices.filter((a) => !(s.reads[a.id] ?? []).includes(me.id))

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <PageHeader title={`${greeting(ctx.nowMin)}, ${me.name}`} meta={`${formatDay(ctx.today)}${me.town ? ` · ${me.town}` : ''}`} />
      <ClockCard person={me} ctx={ctx} />

      {me.pattern === 'roster' && (
        <Panel>
          <PanelHeader
            title="This week"
            action={
              <Link to="/me/roster" className={buttonClasses('secondary', 'sm')}>
                My roster
              </Link>
            }
          />
          <Rule />
          <div className="px-4 py-4 sm:px-5">
            <WeekStrip person={me} monday={weekStart(ctx.today)} ctx={ctx} />
          </div>
        </Panel>
      )}

      <div className="grid gap-5 md:grid-cols-2">
        <Panel>
          <PanelHeader
            title="Leave left this year"
            action={
              <Button size="sm" variant="primary" icon="plus" onClick={() => setLeaveOpen(true)}>
                Apply
              </Button>
            }
          />
          <Rule />
          <div className="grid grid-cols-2 gap-3 px-4 py-4 sm:px-5">
            {balances
              .filter((b) => b.type !== 'hospital' && (b.type !== 'replacement' || b.earned > 0))
              .map((b) => (
                <div key={b.type} className="rounded-xl border border-line bg-surface-2 px-3 py-2.5">
                  <p className="text-[11.5px] text-ink-3">{LEAVE_TYPES[b.type].label}</p>
                  <p className="readout mt-1 font-display text-[22px] font-semibold text-ink">
                    {b.left}
                    <span className="ml-1 font-sans text-[12px] font-normal text-ink-3">
                      of {b.type === 'replacement' ? b.earned : b.entitled + (b.type === 'annual' ? b.carried - b.lapsed : 0)}
                    </span>
                  </p>
                  {b.pending > 0 && <p className="text-[11px] text-warn">{b.pending} waiting for approval</p>}
                </div>
              ))}
          </div>
        </Panel>

        <Panel>
          <PanelHeader
            title="My requests"
            action={
              <Button size="sm" variant="secondary" icon="receipt" onClick={() => setClaimOpen(true)}>
                Claim
              </Button>
            }
          />
          <Rule />
          <ul className="divide-y divide-line/70 px-4 sm:px-5">
            {requests.length + claims.length === 0 && <li className="py-5 text-[12.5px] text-ink-3">Nothing waiting. Leave and claims you send show here.</li>}
            {requests.map((l) => (
              <li key={l.id} className="flex items-center justify-between gap-3 py-2.5 text-[12.5px]">
                <span className="text-ink">
                  {LEAVE_TYPES[l.type].label}, {formatShort(l.from)}
                  {l.to !== l.from ? ` to ${formatShort(l.to)}` : ''}
                </span>
                <Badge tone={REQUEST_WORD[l.status].tone}>{REQUEST_WORD[l.status].text}</Badge>
              </li>
            ))}
            {claims.map((c) => (
              <li key={c.id} className="flex items-center justify-between gap-3 py-2.5 text-[12.5px]">
                <span className="text-ink">
                  {c.description} <span className="readout text-ink-3">{rm(c.amount)}</span>
                </span>
                <Badge tone={CLAIM_WORD[c.status].tone}>{c.status === 'approved' ? 'In next pay' : CLAIM_WORD[c.status].text}</Badge>
              </li>
            ))}
          </ul>
        </Panel>

        {me.payroll && (
          <Panel>
            <PanelHeader title="Latest payslip" />
            <Rule />
            {slip ? (
              <div className="flex flex-wrap items-end justify-between gap-3 px-4 py-4 sm:px-5">
                <div>
                  <p className="text-[12px] text-ink-3">{formatMonth(slip.month)}, paid into your account</p>
                  <p className="readout mt-1 font-display text-[26px] font-semibold text-ink">{rm(slip.net)}</p>
                </div>
                <Link to={`/me/payslips/${slip.month}`} className={buttonClasses('secondary', 'sm')}>
                  Open the payslip
                </Link>
              </div>
            ) : (
              <p className="px-5 py-5 text-[12.5px] text-ink-3">Your first payslip appears here after your first pay day.</p>
            )}
          </Panel>
        )}

        <Panel>
          <PanelHeader
            title="Notices"
            meta={unread.length ? `${unread.length} new for you.` : 'You are up to date.'}
            action={
              <Link to="/notices" className={buttonClasses('secondary', 'sm')}>
                All notices
              </Link>
            }
          />
          <Rule />
          <ul className="divide-y divide-line/70 px-4 sm:px-5">
            {notices.map((a) => (
              <li key={a.id} className="py-2.5">
                <Link to="/notices" className="flex items-start gap-2">
                  {!(s.reads[a.id] ?? []).includes(me.id) && <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />}
                  <span>
                    <span className="block text-[12.5px] font-medium text-ink">{a.title}</span>
                    <span className="block text-[11.5px] text-ink-3">{formatShort(a.postedAt.slice(0, 10))}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <ApplyLeave person={me} ctx={ctx} open={leaveOpen} onClose={() => setLeaveOpen(false)} />
      <NewClaim person={me} ctx={ctx} open={claimOpen} onClose={() => setClaimOpen(false)} />
    </div>
  )
}
