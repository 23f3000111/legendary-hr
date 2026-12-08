import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Panel, PanelHeader } from '../../components/ui/Panel'
import { Button } from '../../components/ui/Button'
import { Badge } from '../../components/ui/Badge'
import { ClockDial } from '../../components/ClockCard'
import { ApplyLeave } from '../../components/ApplyLeave'
import { NewClaim } from '../../components/NewClaim'
import { Hello } from '../../components/bento/Hello'
import { Bento, Cell } from '../../components/bento/Bento'
import { Spotlight } from '../../components/bento/Spotlight'
import { HourBars } from '../../components/bento/HourBars'
import { Checklist } from '../../components/bento/Checklist'
import { Accordion, FoldLine } from '../../components/bento/Accordion'
import { cellWords } from './MyRoster'
import { useData } from '../../store/useData'
import { useMe } from '../../store/useAuth'
import { useCtx } from '../../lib/hooks'
import { balancesOf, cellOf, dayOf, payslipsOf, storeName } from '../../store/selectors'
import { hoursByDay, hm } from '../../store/hours'
import { addDays, DAYS, DAYS_LONG, formatClock, formatDate, formatDay, formatMonth, formatShort, monthDays, monthOf, weekday, weekStart, yearOf } from '../../domain/dates'
import { LEAVE_TYPES } from '../../domain/leave'
import { compact, rm } from '../../domain/money'
import { greeting, CLAIM_WORD, REQUEST_WORD } from '../../lib/labels'
import { audienceIncludes } from '../notices/NoticesPage'
import type { IconName } from '../../components/ui/icons'

/** A person's own day: the clock, the week, what is left and what is waiting. */
export function MyToday() {
  const me = useMe()!
  const ctx = useCtx()
  const s = useData()
  const [leaveOpen, setLeaveOpen] = useState(false)
  const [claimOpen, setClaimOpen] = useState(false)
  const balances = balancesOf(s, me.id, yearOf(ctx.today), ctx.today).filter((b) => b.type !== 'hospital' && (b.type !== 'replacement' || b.earned > 0))
  const annual = balances.find((b) => b.type === 'annual')
  const slip = payslipsOf(s, me.id)[0]
  const requests = s.leave.filter((l) => l.personId === me.id && (l.status === 'pending' || (l.status === 'approved' && l.to >= ctx.today)))
  const claims = s.claims.filter((c) => c.personId === me.id && (c.status === 'submitted' || c.status === 'approved'))
  const notices = s.announcements
    .filter((a) => audienceIncludes(a.audience, me))
    .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.postedAt.localeCompare(a.postedAt))
    .slice(0, 4)
  const unread = notices.filter((a) => !(s.reads[a.id] ?? []).includes(me.id))
  const today = dayOf(s, me.id, ctx.today, ctx)

  // This month, day by day: worked, on leave, still to work, or a day off.
  const month = monthOf(ctx.today)
  let worked = 0
  let leave = 0
  let toCome = 0
  let off = 0
  for (const d of monthDays(month)) {
    const cell = cellOf(s, me.id, d)
    const working = cell.kind === 'shift' || cell.kind === 'office'
    if (cell.kind === 'leave') leave++
    else if (d < ctx.today || (d === ctx.today && today?.out)) {
      if (working && dayOf(s, me.id, d, ctx)?.in) worked++
      else off++
    } else if (working) toCome++
    else off++
  }

  // My hours, the last seven days.
  const dates = Array.from({ length: 7 }, (_, i) => addDays(ctx.today, i - 6))
  const hours = hoursByDay(s, ctx, [me.id], dates)
  const past = hours.slice(0, 6).filter((h) => h.people > 0)
  const avg = past.length ? past.reduce((a, h) => a + h.minutes, 0) / past.length : 0

  // This week, Monday to Sunday.
  const monday = weekStart(ctx.today)
  const week = Array.from({ length: 7 }, (_, i) => addDays(monday, i))
  const ICON: Record<string, IconName> = { shift: 'store', rest: 'moon', leave: 'sun', off: 'sun' }
  const weekItems = week.map((d) => {
    const cell = cellOf(s, me.id, d)
    const w = cellWords(cell)
    const day = d <= ctx.today ? dayOf(s, me.id, d, ctx) : null
    const working = cell.kind === 'shift' || cell.kind === 'office'
    const done = !!day?.in && (d < ctx.today || !!day.out)
    const chip = d === ctx.today ? 'Today' : d > ctx.today ? (working ? 'Coming' : w.title.split(' ')[0]) : working ? 'No clock in' : w.title.split(' ')[0]
    return {
      id: d,
      label: `${DAYS[weekday(d)]} ${Number(d.slice(8))} · ${w.title || 'Nothing planned'}`,
      sub: day?.in ? `In ${formatClock(day.in)}${day.out ? `, out ${formatClock(day.out)}` : ''}` : w.detail || undefined,
      icon: cell.kind === 'office' ? ('briefcase' as IconName) : ICON[w.tone],
      done,
      owner: chip,
    }
  })
  const shifts = weekItems.filter((_, i) => {
    const c = cellOf(s, me.id, week[i])
    return c.kind === 'shift' || c.kind === 'office'
  }).length

  return (
    <div>
      <Hello
        kicker={`${DAYS_LONG[weekday(ctx.today)]}, ${formatDate(ctx.today)}${me.town ? ` · ${me.town}` : ''}`}
        title={`${greeting(ctx.nowMin)}, ${me.name}`}
        splitLabel={`${formatMonth(month)}, day by day`}
        split={[
          { label: 'Worked', value: worked, look: 'ink', unit: 'days' },
          { label: 'Leave', value: leave, look: 'honey', unit: 'days' },
          { label: 'Still to work', value: toCome, look: 'hatch', unit: 'days' },
          { label: 'Days off', value: off, look: 'outline', unit: 'days' },
        ]}
        figures={[
          { value: annual?.left ?? 0, label: 'Annual leave left', icon: 'sun', to: '/me/leave' },
          { value: requests.filter((l) => l.status === 'pending').length + claims.filter((c) => c.status === 'submitted').length, label: 'Waiting', icon: 'checkCircle', onClick: () => document.getElementById('requests')?.scrollIntoView({ behavior: 'smooth' }) },
          ...(me.payroll && slip ? [{ value: compact(slip.net), label: `RM, ${formatMonth(slip.month).split(' ')[0]} pay`, icon: 'coins' as IconName, to: `/me/payslips/${slip.month}` }] : []),
        ]}
      />

      <Bento className="grid-flow-dense md:grid-cols-2 xl:grid-cols-4">
        <Cell>
          <ClockDial person={me} ctx={ctx} />
        </Cell>

        <Cell className="xl:order-first">
          <Spotlight
            person={me}
            photo={today?.photo}
            label={today?.photo ? "Today's clock in" : 'You'}
            caption={me.town ? `${me.title}, ${me.town}` : me.title}
            chip={today?.in && !today.out ? `In at ${storeName(today.place)}` : me.username}
            to="/me/profile"
            className="h-full"
          />
        </Cell>

        <Cell>
          <HourBars
            title="My hours"
            to="/me/roster"
            toLabel="My roster"
            figure={avg ? `${(avg / 60).toFixed(1)} h` : '0 h'}
            figureNote={
              <>
                An average day,
                <br />
                the last seven days
              </>
            }
            bars={hours.map((h, i) => ({
              key: h.date,
              label: DAYS[weekday(h.date)].charAt(0),
              value: h.minutes,
              muted: h.people === 0,
              detail: h.people ? `${formatDay(h.date)} · ${hm(h.minutes)}${i === 6 ? ' so far' : ''}` : `${formatDay(h.date)} · not at work`,
            }))}
            highlight={6}
            format={hm}
            scaleTo={9 * 60}
          />
        </Cell>

        <Cell className="md:col-span-2 xl:relative xl:col-span-1 xl:row-span-2">
          <Panel className="flex h-full flex-col xl:absolute xl:inset-0">
            <PanelHeader title="This week" to="/me/roster" toLabel="My roster" />
            <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4 sm:px-5">
              <Checklist title={`${formatShort(monday)} to ${formatShort(addDays(monday, 6))}`} figure={`${weekItems.filter((i) => i.done).length}/${shifts}`} items={weekItems} />
            </div>
          </Panel>
        </Cell>

        <Cell>
          <Panel className="h-full">
            <PanelHeader
              title="Leave left"
              meta={`${yearOf(ctx.today)}, as it stands today.`}
              action={
                <Button size="sm" variant="primary" icon="plus" onClick={() => setLeaveOpen(true)}>
                  Apply
                </Button>
              }
            />
            <Accordion
              defaultOpen="annual"
              items={balances.map((b) => ({
                id: b.type,
                title: LEAVE_TYPES[b.type].label,
                value: `${b.left} left`,
                body: (
                  <>
                    <FoldLine label={b.type === 'replacement' ? 'Earned' : 'This year'} value={b.type === 'replacement' ? b.earned : b.entitled} />
                    {b.carried > 0 && <FoldLine label="Carried from last year" value={b.carried - b.lapsed} />}
                    <FoldLine label="Taken" value={b.taken} />
                    {b.pending > 0 && <FoldLine label="Waiting for approval" value={b.pending} />}
                  </>
                ),
              }))}
            />
          </Panel>
        </Cell>

        <Cell>
          <Panel id="requests" className="h-full">
            <PanelHeader
              title="My requests"
              action={
                <Button size="sm" variant="secondary" icon="receipt" onClick={() => setClaimOpen(true)}>
                  Claim
                </Button>
              }
            />
            <ul className="px-3 pb-3">
              {requests.length + claims.length === 0 && <li className="px-3 pb-3 text-[13px] text-ink-3">Nothing waiting. Leave and claims you send show here.</li>}
              {requests.map((l) => (
                <li key={l.id} className="flex items-center justify-between gap-3 rounded-[16px] px-3 py-2.5 text-[13px]">
                  <span className="min-w-0 text-ink">
                    {LEAVE_TYPES[l.type].label}, {formatShort(l.from)}
                    {l.to !== l.from ? ` to ${formatShort(l.to)}` : ''}
                  </span>
                  <Badge tone={REQUEST_WORD[l.status].tone}>{REQUEST_WORD[l.status].text}</Badge>
                </li>
              ))}
              {claims.map((c) => (
                <li key={c.id} className="flex items-center justify-between gap-3 rounded-[16px] px-3 py-2.5 text-[13px]">
                  <span className="min-w-0 text-ink">
                    {c.description} <span className="readout text-ink-3">{rm(c.amount)}</span>
                  </span>
                  <Badge tone={CLAIM_WORD[c.status].tone}>{c.status === 'approved' ? 'In next pay' : CLAIM_WORD[c.status].text}</Badge>
                </li>
              ))}
            </ul>
          </Panel>
        </Cell>

        <Cell>
          {me.payroll ? (
            <article className="relative flex h-full min-h-[230px] flex-col justify-between overflow-hidden rounded-card bg-[#1E1B16] p-5 text-white shadow-tile">
              <span aria-hidden="true" className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-honey/25 blur-3xl" />
              <span className="relative w-fit rounded-full bg-white/10 px-3 py-1 text-[12px]">Latest payslip</span>
              {slip ? (
                <>
                  <div className="relative">
                    <p className="font-display text-[40px] font-light leading-none tracking-[-0.035em]">{rm(slip.net)}</p>
                    <p className="mt-2 text-[13px] text-white/65">{formatMonth(slip.month)}, paid into your account.</p>
                  </div>
                  <Link to={`/me/payslips/${slip.month}`} className="relative w-fit rounded-full bg-honey px-4 py-2 text-[13px] font-medium text-[#1E1B16]">
                    Open the payslip
                  </Link>
                </>
              ) : (
                <p className="relative text-[13px] text-white/70">Your first payslip appears here after your first pay day.</p>
              )}
            </article>
          ) : (
            <Panel className="h-full">
              <PanelHeader title="Pay" meta="Directors are paid fees outside the monthly run." />
            </Panel>
          )}
        </Cell>

        <Cell className="md:col-span-2 xl:col-span-4">
          <Panel>
            <PanelHeader title="Notices" meta={unread.length ? `${unread.length} new for you.` : 'You are up to date.'} to="/notices" toLabel="All notices" />
            <ul className="grid gap-x-6 px-3 pb-3 md:grid-cols-2">
              {notices.map((a) => (
                <li key={a.id}>
                  <Link to="/notices" className="flex items-start gap-3 rounded-[16px] px-3 py-2.5 transition-colors hover:bg-sunken/60">
                    <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${(s.reads[a.id] ?? []).includes(me.id) ? 'bg-line-strong' : 'bg-honey'}`} />
                    <span className="min-w-0">
                      <span className="block text-[13.5px] text-ink">{a.title}</span>
                      <span className="block text-[12px] text-ink-3">{formatShort(a.postedAt.slice(0, 10))}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </Panel>
        </Cell>
      </Bento>

      <ApplyLeave person={me} ctx={ctx} open={leaveOpen} onClose={() => setLeaveOpen(false)} />
      <NewClaim person={me} ctx={ctx} open={claimOpen} onClose={() => setClaimOpen(false)} />
    </div>
  )
}
