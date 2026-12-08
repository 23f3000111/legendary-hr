import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Panel } from '../../components/ui/Panel'
import { Avatar } from '../../components/ui/Avatar'
import { Icon, type IconName } from '../../components/ui/icons'
import { TextInput } from '../../components/ui/Field'
import { useData } from '../../store/useData'
import { balancesOf, cellOf, dayOf, lineOf, payrollPeople, planOf, type Ctx } from '../../store/selectors'
import { workedMinutes } from '../../domain/attendance'
import { addMonths, formatDate, formatMonth, monthDays, monthOf, weekday, yearOf } from '../../domain/dates'
import { rm } from '../../domain/money'
import { LEAVE_TYPES } from '../../domain/leave'
import { DOCUMENT_LABEL } from '../../lib/labels'
import { ROLE_LABEL } from '../../data/people'
import type { ISODate, Person } from '../../domain/types'

const WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const h1 = (minutes: number) => `${(minutes / 60).toFixed(1)}h`

interface DayCell {
  date: ISODate
  worked: number
  planned: number
  ot: number
  leave?: string
  holiday?: string
  rest: boolean
  future: boolean
}

function dayCells(s: ReturnType<typeof useData.getState>, p: Person, month: string, ctx: Ctx): DayCell[] {
  return monthDays(month).map((date) => {
    const cell = cellOf(s, p.id, date)
    const plan = planOf(s, p.id, date)
    const day = date <= ctx.today ? dayOf(s, p.id, date, ctx) : null
    return {
      date,
      worked: day ? workedMinutes(day, date === ctx.today ? ctx.nowMin : undefined) : 0,
      planned: plan ? plan.paidHours * 60 : 0,
      ot: day?.otMin ?? 0,
      leave: cell.kind === 'leave' ? LEAVE_TYPES[cell.type].label.replace(' leave', '') : undefined,
      holiday: cell.kind === 'off' && cell.reason === 'holiday' ? cell.holiday : cell.kind === 'shift' ? cell.holiday : undefined,
      rest: cell.kind === 'rest' || cell.kind === 'off',
      future: date > ctx.today,
    }
  })
}

function Meter({ label, value, max, text }: { label: string; value: number; max: number; text: string }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2 text-[12.5px]">
        <span className="text-ink-2">{label}</span>
        <span className="readout text-ink">{text}</span>
      </div>
      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-ink/10">
        <div className="h-full rounded-full bg-[#1E1B16]" style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

/**
 * Pay, one person at a time: the team down the left, the month's hours on a
 * calendar in the middle, and the person on the right with their papers and
 * how the month is going. The client's favourite screen in the reference.
 */
export function PersonPay({ ctx, personId, onPerson }: { ctx: Ctx; personId: string | null; onPerson: (id: string) => void }) {
  const s = useData()
  const [month, setMonth] = useState(monthOf(ctx.today))
  const [q, setQ] = useState('')
  const team = payrollPeople(s, month)
  const shown = team.filter((p) => !q.trim() || p.name.toLowerCase().includes(q.trim().toLowerCase()) || p.title.toLowerCase().includes(q.trim().toLowerCase()))
  // Someone who clocks in, unless a person is chosen: their month has the most to show.
  const p = team.find((x) => x.id === personId) ?? team.find((x) => x.clocks) ?? team[0]

  const cells = useMemo(() => (p ? dayCells(s, p, month, ctx) : []), [s, p, month, ctx])
  if (!p) return <Panel className="p-8 text-[13px] text-ink-3">Nobody is on the payroll in {formatMonth(month)}.</Panel>

  const worked = cells.reduce((a, c) => a + c.worked, 0)
  const plannedToDate = cells.filter((c) => !c.future).reduce((a, c) => a + c.planned, 0)
  const ot = cells.reduce((a, c) => a + c.ot, 0)
  const leaveDays = cells.filter((c) => c.leave).length
  const line = lineOf(s, month, p.id, ctx)
  const annual = balancesOf(s, p.id, yearOf(month), ctx.today).find((b) => b.type === 'annual')
  const claims = s.claims.filter((c) => c.personId === p.id && c.paidMonth === month && (c.status === 'approved' || c.status === 'paid'))
  const docs = s.documents.filter((d) => d.personId === p.id).slice(0, 4)
  const pad = (weekday(`${month}-01`) + 6) % 7
  const workPct = plannedToDate ? Math.round((worked / plannedToDate) * 100) : 0
  const earliest = '2026-01'

  const details: [IconName, string, string][] = [
    ['heart', 'Birthday', `${formatDate(p.dateOfBirth).replace(/ \d{4}$/, '')} (sample)`],
    ['user', 'Phone', p.phone],
    ['send', 'Email', p.email],
    ['pin', 'Based in', p.town ?? (p.role === 'warehouse' ? 'Warehouse' : 'Head office')],
    ['calendar', 'Started', formatDate(p.joinedOn)],
  ]

  return (
    <div className="grid gap-4 lg:grid-cols-[240px_minmax(0,1fr)] xl:grid-cols-[240px_minmax(0,1fr)_280px]">
      {/* The team */}
      <Panel className="flex max-h-[300px] flex-col p-3 lg:max-h-[760px]">
        <p className="px-2 pb-2 pt-1 font-display text-[18px] text-ink">Team</p>
        <div className="relative mb-2">
          <Icon name="search" className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-3" />
          <TextInput value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a person" className="h-9 pl-9 text-[13px]" aria-label="Find a person" />
        </div>
        <ul className="-mr-1 min-h-0 flex-1 space-y-0.5 overflow-y-auto pr-1">
          {shown.map((x) => {
            const on = x.id === p.id
            return (
              <li key={x.id}>
                <button
                  onClick={() => onPerson(x.id)}
                  aria-pressed={on}
                  className={`flex w-full items-center gap-2.5 rounded-[16px] px-2 py-2 text-left transition-colors ${on ? 'bg-[#1E1B16] text-white' : 'hover:bg-sunken/70'}`}
                >
                  <Avatar person={x} size="sm" />
                  <span className="min-w-0">
                    <span className={`block truncate text-[13px] ${on ? 'text-white' : 'text-ink'}`}>{x.name}</span>
                    <span className={`block truncate text-[11px] ${on ? 'text-white/60' : 'text-ink-3'}`}>{x.town ? `${x.title}, ${x.town}` : x.title}</span>
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      </Panel>

      {/* The month */}
      <Panel className="min-w-0 p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <p className="font-display text-[32px] font-light leading-none tracking-[-0.03em] text-ink sm:text-[38px]">
            {p.clocks ? (
              <>
                {(worked / 60).toFixed(1)}
                <span className="text-[16px] text-ink-3"> hrs </span>/{' '}
              </>
            ) : null}
            {line ? rm(line.gross) : 'RM 0.00'}
          </p>
          <div className="flex items-center gap-1 rounded-full bg-surface p-1 ring-1 ring-line">
            <button
              onClick={() => setMonth(addMonths(month, -1))}
              disabled={month <= earliest}
              aria-label="The month before"
              className="rounded-full p-1.5 text-ink-2 hover:bg-sunken disabled:opacity-30"
            >
              <Icon name="chevronLeft" className="h-4 w-4" />
            </button>
            <span className="min-w-[120px] text-center text-[13px] text-ink">{formatMonth(month)}</span>
            <button
              onClick={() => setMonth(addMonths(month, 1))}
              disabled={month >= monthOf(ctx.today)}
              aria-label="The month after"
              className="rounded-full p-1.5 text-ink-2 hover:bg-sunken disabled:opacity-30"
            >
              <Icon name="chevronRight" className="h-4 w-4" />
            </button>
          </div>
        </div>
        <p className="mt-1.5 text-[12.5px] text-ink-3">
          {p.clocks ? 'Hours at work so far, and gross pay worked out for the month.' : `${ROLE_LABEL[p.role]}: salaried, does not clock in. Gross pay for the month.`}{' '}
          <Link to={`/payroll/${month}/${p.id}`} className="text-honey-ink underline-offset-2 hover:underline">
            The payslip
          </Link>
        </p>

        {p.clocks && (
          <div className="mt-5 grid grid-cols-[minmax(0,1fr)_auto_auto] items-end gap-2">
            <div className="min-w-0">
              <p className="mb-1.5 text-[12px] text-ink-3">Work hours against the roster</p>
              <div className="h-8 overflow-hidden rounded-full bg-ink/[0.07]">
                <div className="flex h-full items-center rounded-full bg-honey px-3 text-[12px] font-medium text-[#1E1B16]" style={{ width: `${Math.max(14, Math.min(100, workPct))}%` }}>
                  {workPct}%
                </div>
              </div>
            </div>
            <div>
              <p className="mb-1.5 text-[12px] text-ink-3">Overtime</p>
              <span className="flex h-8 items-center rounded-full bg-[#1E1B16] px-3 text-[12px] font-medium text-white">{h1(ot)}</span>
            </div>
            <div>
              <p className="mb-1.5 text-[12px] text-ink-3">Leave</p>
              <span className="flex h-8 items-center rounded-full bg-sunken px-3 text-[12px] font-medium text-ink-2">
                {leaveDays} {leaveDays === 1 ? 'day' : 'days'}
              </span>
            </div>
          </div>
        )}

        <div className="mt-5 grid grid-cols-7 gap-1.5 text-center text-[11.5px] text-ink-3">
          {WEEK.map((d) => (
            <span key={d}>{d}</span>
          ))}
        </div>
        <div className="mt-1.5 grid grid-cols-7 gap-1.5">
          {Array.from({ length: pad }, (_, i) => (
            <span key={`pad${i}`} />
          ))}
          {cells.map((c) => {
            const today = c.date === ctx.today
            // `short` is what fits a phone's narrow day: the hours, or a letter.
            let chip: { text: string; short: string; look: string } | null = null
            if (c.leave) chip = { text: c.leave, short: 'L', look: 'bg-sunken text-ink-2' }
            else if (c.worked > 0) chip = { text: h1(c.worked), short: String(Math.round(c.worked / 60)), look: c.ot > 0 ? 'bg-[#1E1B16] text-white' : 'bg-honey-soft text-[#1E1B16]' }
            else if (!p.clocks && c.planned) chip = { text: 'Office', short: 'O', look: 'bg-sunken text-ink-3' }
            else if (c.future && c.planned) chip = { text: h1(c.planned), short: String(Math.round(c.planned / 60)), look: 'text-ink-3 ring-1 ring-inset ring-line-strong' }
            else if (!c.future && c.planned) chip = { text: 'No clock in', short: '!', look: 'bg-critical-soft text-critical' }
            return (
              <div
                key={c.date}
                title={`${formatDate(c.date)}${c.holiday ? `, ${c.holiday}` : ''}${c.ot ? `, ${h1(c.ot)} overtime` : ''}`}
                className={`flex min-h-[58px] flex-col justify-between rounded-[14px] p-1.5 sm:min-h-[66px] sm:p-2 ${
                  today ? 'ring-2 ring-[#1E1B16]' : 'ring-1 ring-line/80'
                } ${c.rest && !chip ? 'bg-transparent' : 'bg-surface'}`}
              >
                <span className={`text-left text-[11.5px] ${today ? 'font-medium text-ink' : 'text-ink-3'}`}>{Number(c.date.slice(8))}</span>
                {chip && (
                  <span className={`w-fit max-w-full truncate rounded-full px-1.5 py-0.5 text-[10.5px] font-medium sm:px-2 sm:text-[11px] ${chip.look}`}>
                    <span className="sm:hidden">{chip.short}</span>
                    <span className="hidden sm:inline">{chip.text}</span>
                  </span>
                )}
                {!chip && c.holiday && <span className="hidden truncate text-left text-[10px] text-info sm:block">{c.holiday}</span>}
                {!chip && c.holiday && <span className="h-1.5 w-1.5 rounded-full bg-info sm:hidden" aria-hidden="true" />}
              </div>
            )
          })}
        </div>
        <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[11.5px] text-ink-3">
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-honey-soft" /> Hours at work</span>
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#1E1B16]" /> With overtime</span>
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-sunken ring-1 ring-line-strong" /> Leave</span>
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full ring-1 ring-line-strong" /> Rostered, still to come</span>
        </p>
      </Panel>

      {/* The person */}
      <Panel className="p-5 lg:col-span-2 xl:col-span-1">
        <div className="flex flex-col items-center text-center">
          <Avatar person={p} size="xl" />
          <p className="mt-3 font-display text-[20px] text-ink">{p.name}</p>
          <p className="text-[12.5px] text-ink-3">
            {p.title} · {p.department}
          </p>
        </div>
        <div className="mt-5 grid gap-x-8 gap-y-5 lg:grid-cols-3 xl:grid-cols-1">
          <ul className="space-y-2 text-[12.5px]">
            {details.map(([icon, label, value]) => (
              <li key={label} className="flex items-center gap-2.5">
                <Icon name={icon} className="h-3.5 w-3.5 shrink-0 text-ink-3" />
                <span className="w-[64px] shrink-0 text-ink-3">{label}</span>
                <span className="min-w-0 truncate text-ink">{value}</span>
              </li>
            ))}
          </ul>
          <div>
            <p className="mb-2 text-[13px] text-ink">Documents</p>
            <div className="flex flex-wrap gap-1.5">
              {docs.map((d) => (
                <Link key={d.id} to={`/people/${p.id}`} className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-sunken px-3 py-1.5 text-[12px] text-ink-2 hover:text-ink">
                  <Icon name="file" className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{DOCUMENT_LABEL[d.kind]}</span>
                </Link>
              ))}
              <Link to={`/payroll/${month}/${p.id}`} className="inline-flex items-center gap-1.5 rounded-full bg-sunken px-3 py-1.5 text-[12px] text-ink-2 hover:text-ink">
                <Icon name="download" className="h-3.5 w-3.5" />
                Payslip, {formatMonth(month).split(' ')[0].slice(0, 3)}
              </Link>
            </div>
          </div>
          <div className="space-y-3.5">
            <p className="text-[13px] text-ink">This month</p>
            {annual && <Meter label="Annual leave taken" value={annual.taken} max={annual.entitled + annual.carried - annual.lapsed} text={`${annual.taken} / ${annual.entitled + annual.carried - annual.lapsed}`} />}
            <Meter label="Claims repaid with this pay" value={claims.reduce((a, c) => a + c.amount, 0)} max={Math.max(500, claims.reduce((a, c) => a + c.amount, 0))} text={rm(claims.reduce((a, c) => a + c.amount, 0))} />
            {p.clocks && <Meter label="Hours against the roster" value={worked} max={plannedToDate} text={`${Math.round(worked / 60)} / ${Math.round(plannedToDate / 60)}`} />}
          </div>
        </div>
      </Panel>
    </div>
  )
}
