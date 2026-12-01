/**
 * The figures the home screens lead with. Built only from the selectors, so
 * they agree with every other page.
 */
import type { DocumentRecord, HrState, Holiday, LeaveRequest, Month, Person, StateCode } from '../domain/types'
import { addDays, addMonths, completedYears, daysBetween, monthOf } from '../domain/dates'
import { round2 } from '../domain/money'
import { HOLIDAYS } from '../data/holidays'
import {
  LOOKBACK_DAYS,
  approvedLeaveOn,
  attendanceLocked,
  cellOf,
  dayOf,
  personOf,
  runLines,
  runOf,
  type Ctx,
} from './selectors'

export interface Away {
  person: Person
  leave: LeaveRequest
  /** Reported sick, the MC not checked yet. */
  pending: boolean
}

/** Everyone off today: approved leave, and anyone who reported sick this morning. */
export function awayToday(s: HrState, ctx: Ctx): Away[] {
  const out: Away[] = []
  for (const p of s.people) {
    if (!p.employee || p.status === 'left') continue
    const approved = approvedLeaveOn(s, p.id, ctx.today)
    const cell = cellOf(s, p.id, ctx.today)
    if (approved) out.push({ person: p, leave: approved, pending: false })
    else if (cell.kind === 'leave' && cell.pending) {
      const leave = s.leave.find((l) => l.id === cell.leaveId)
      if (leave) out.push({ person: p, leave, pending: true })
    }
  }
  return out
}

export interface Upcoming {
  birthdays: Person[]
  anniversaries: { person: Person; years: number }[]
  probation: { person: Person; endsOn: string; overdue: boolean }[]
  papers: DocumentRecord[]
  joiners: Person[]
  holidays: { date: string; name: string; states: StateCode[] }[]
}

export function upcoming(s: HrState, ctx: Ctx): Upcoming {
  const month = ctx.today.slice(5, 7)
  const staff = s.people.filter((p) => p.employee && p.status !== 'left')
  const current = staff.filter((p) => p.joinedOn <= ctx.today)
  const in45 = addDays(ctx.today, 45)

  return {
    birthdays: current
      .filter((p) => p.dateOfBirth.slice(5, 7) === month)
      .sort((a, b) => a.dateOfBirth.slice(8).localeCompare(b.dateOfBirth.slice(8))),
    anniversaries: current
      .filter((p) => p.joinedOn.slice(5, 7) === month && p.joinedOn.slice(0, 4) < ctx.today.slice(0, 4))
      .map((p) => ({ person: p, years: completedYears(p.joinedOn, `${ctx.today.slice(0, 4)}-${p.joinedOn.slice(5)}`) }))
      .sort((a, b) => b.years - a.years),
    probation: current
      .filter((p) => !p.confirmedOn && p.probationEndsOn && p.probationEndsOn <= addDays(ctx.today, 31))
      .map((p) => ({ person: p, endsOn: p.probationEndsOn!, overdue: p.probationEndsOn! < ctx.today }))
      .sort((a, b) => a.endsOn.localeCompare(b.endsOn)),
    papers: s.documents
      .filter((d) => d.expiresOn && d.expiresOn <= in45 && personOf(s, d.personId)?.status !== 'left')
      .sort((a, b) => a.expiresOn!.localeCompare(b.expiresOn!)),
    joiners: staff.filter((p) => p.joinedOn > ctx.today).sort((a, b) => a.joinedOn.localeCompare(b.joinedOn)),
    holidays: HOLIDAYS.filter((h: Holiday) => h.date >= ctx.today && h.date <= addDays(ctx.today, 30))
      .map((h) => ({ date: h.date, name: h.name, states: h.states.filter((st) => !s.settings.holidaysOff.includes(`${st}|${h.date}`)) }))
      .filter((h) => h.states.length > 0),
  }
}

export interface MonthPay {
  month: Month
  /** Basic and allowances, after unpaid leave. */
  wages: number
  /** Overtime, rest day pay and incentives. */
  extras: number
  /** Employer EPF, SOCSO, EIS and HRDF. */
  employer: number
  net: number
  people: number
}

/** What each month's pay cost the company, from January to this month. */
export function payByMonth(s: HrState, ctx: Ctx, year: number): MonthPay[] {
  const rows: MonthPay[] = []
  for (let m = `${year}-01`; m <= monthOf(ctx.today) && m.startsWith(String(year)); m = addMonths(m, 1)) {
    if (!runOf(s, m)) continue
    const lines = runLines(s, m, ctx)
    const sum = (f: (l: (typeof lines)[number]) => number) => round2(lines.reduce((a, l) => a + f(l), 0))
    rows.push({
      month: m,
      wages: sum((l) => l.basic + l.fixedAllowance + l.travelAllowance - l.unpaidDeduction),
      extras: sum((l) => l.otPay + l.restDayPay + l.incentive),
      employer: sum((l) => l.epfEr + l.socsoEr + l.eisEr + l.hrdf),
      net: sum((l) => l.net),
      people: lines.length,
    })
  }
  return rows
}

/** What is waiting on anyone, for the founder's read-only view. */
export function companyPending(s: HrState, ctx: Ctx) {
  let overtime = 0
  let fixes = 0
  for (let i = 1; i <= LOOKBACK_DAYS; i++) {
    const date = addDays(ctx.today, -i)
    if (attendanceLocked(s, date)) continue
    for (const p of s.people) {
      if (!p.clocks || p.status === 'left') continue
      const d = dayOf(s, p.id, date, ctx)
      if (d?.otStatus === 'pending' && d.otMin > 0) overtime++
      if (d?.missingOut) fixes++
    }
  }
  return {
    leave: s.leave.filter((l) => l.status === 'pending').length,
    claims: s.claims.filter((c) => c.status === 'submitted').length,
    overtime,
    fixes,
    runs: s.runs.filter((r) => r.status === 'submitted').length,
  }
}

/** Service in words: "3 years", "8 months". */
export function serviceWords(joinedOn: string, today: string): string {
  const days = daysBetween(joinedOn, today)
  if (days < 0) return 'Not started yet'
  const years = completedYears(joinedOn, today)
  if (years >= 1) return `${years} ${years === 1 ? 'year' : 'years'}`
  const months = Math.floor(days / 30.4)
  return months >= 1 ? `${months} ${months === 1 ? 'month' : 'months'}` : `${days} ${days === 1 ? 'day' : 'days'}`
}
