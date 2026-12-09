/**
 * Every figure any screen shows comes from a function here. Pages never add
 * things up themselves, so two screens cannot disagree about a number.
 *
 * Results are cached against the parts of the state they read (people,
 * leave, roster edits, attendance, settings…), so a change to claims does not
 * make the roster work itself out again.
 */
import type {
  AttendanceDay,
  Claim,
  Compensation,
  HrState,
  Holiday,
  ISODate,
  LeaveRequest,
  Month,
  OtHours,
  PayInput,
  PayLine,
  PayRun,
  PayYtd,
  Person,
  RosterCell,
  Slot,
  StateCode,
  Town,
} from '../domain/types'
import { addDays, addMonths, eachDay, firstDayOf, lastDayOf, monthDays, monthOf, weekStart, yearOf } from '../domain/dates'
import { baseTown, cellFor, coverage, employedOn, weekIssues, type Coverage, type RosterIssue } from '../domain/roster'
import { merge, monthSummary, planFor, simulate, type MonthAttendance, type Plan } from '../domain/attendance'
import { balances, countDays, type Balance } from '../domain/leave'
import { computeLine, emptyYtd, noOt, prorate } from '../domain/payroll'
import { approverFor, can } from '../domain/access'
import { holidayOn, holidaysFor } from '../data/holidays'
import { ROSTER_DAILY_HOURS, STORES, isOpenOn, storeById } from '../data/stores'
import { round2 } from '../domain/money'

/** Who is looking, and when. */
export interface Ctx {
  today: ISODate
  /** Minutes since midnight, Malaysia time. */
  nowMin: number
  /** The person signed in: their own day today is never simulated. */
  viewerId: string | null
}

// ── Caching ────────────────────────────────────────────────────────────────

const roots = new Map<string, WeakMap<object, unknown>>()

/** A cache for `family`, valid while every object in `deps` is unchanged. */
function cache<V>(family: string, deps: object[]): Map<string, V> {
  let root = roots.get(family)
  if (!root) roots.set(family, (root = new WeakMap()))
  let node = root as WeakMap<object, unknown>
  for (let i = 0; i < deps.length - 1; i++) {
    let next = node.get(deps[i]) as WeakMap<object, unknown> | undefined
    if (!next) node.set(deps[i], (next = new WeakMap()))
    node = next
  }
  const last = deps[deps.length - 1]
  let map = node.get(last) as Map<string, V> | undefined
  if (!map) node.set(last, (map = new Map()))
  return map
}

function remember<V>(map: Map<string, V>, key: string, make: () => V): V {
  if (map.has(key)) return map.get(key) as V
  const v = make()
  map.set(key, v)
  return v
}

// ── People ─────────────────────────────────────────────────────────────────

export function personOf(s: HrState, id: string): Person | undefined {
  const map = cache<Map<string, Person>>('people', [s.people])
  return remember(map, 'index', () => new Map(s.people.map((p) => [p.id, p]))).get(id)
}

/** Everyone a screen should list: not Imran, not people who have left. */
export const activePeople = (s: HrState): Person[] =>
  s.people.filter((p) => !p.hidden && p.status !== 'left')

// ── Holidays ───────────────────────────────────────────────────────────────

export const holidayFor = (s: HrState, state: StateCode, date: ISODate): Holiday | undefined =>
  holidayOn(state, date, s.settings.holidaysOff)

export const holidaysIn = (s: HrState, state: StateCode, from: ISODate, to: ISODate): Holiday[] =>
  holidaysFor(state, from, to, s.settings.holidaysOff)

// ── Leave ──────────────────────────────────────────────────────────────────

function leaveIndex(s: HrState): Map<string, LeaveRequest[]> {
  const map = cache<Map<string, LeaveRequest[]>>('leave-index', [s.leave])
  return remember(map, 'all', () => {
    const idx = new Map<string, LeaveRequest[]>()
    for (const l of s.leave) {
      const list = idx.get(l.personId) ?? []
      list.push(l)
      idx.set(l.personId, list)
    }
    return idx
  })
}

export const leaveOf = (s: HrState, personId: string): LeaveRequest[] => leaveIndex(s).get(personId) ?? []

const covers = (l: LeaveRequest, date: ISODate) => l.from <= date && date <= l.to

export const approvedLeaveOn = (s: HrState, personId: string, date: ISODate): LeaveRequest | undefined =>
  leaveOf(s, personId).find((l) => l.status === 'approved' && covers(l, date))

export const pendingLeaveOn = (s: HrState, personId: string, date: ISODate): LeaveRequest | undefined =>
  leaveOf(s, personId).find((l) => l.status === 'pending' && covers(l, date))

/** On approved leave for the whole day. */
export const isAway = (s: HrState, personId: string, date: ISODate): boolean => {
  const l = approvedLeaveOn(s, personId, date)
  return !!l && !l.half
}

// ── Roster ─────────────────────────────────────────────────────────────────

export function townBase(s: HrState, town: Town, date: ISODate): Map<string, Slot | 'rest'> {
  const map = cache<Map<string, Slot | 'rest'>>('base', [s.people, s.settings])
  return remember(map, `${town}|${date}`, () => baseTown(town, date, s.people, s.settings.needs))
}

export function cellOf(s: HrState, personId: string, date: ISODate): RosterCell {
  const map = cache<RosterCell>('cell', [s.people, s.leave, s.rosterEdits, s.settings])
  return remember(map, `${personId}|${date}`, () => {
    const person = personOf(s, personId)
    if (!person) return { kind: 'none' }
    return cellFor({
      person,
      date,
      base: person.town ? townBase(s, person.town, date) : null,
      edit: s.rosterEdits[`${personId}|${date}`],
      leave: approvedLeaveOn(s, personId, date),
      pendingLeave: pendingLeaveOn(s, personId, date),
      holiday: holidayFor(s, person.state, date),
    })
  })
}

export function planOf(s: HrState, personId: string, date: ISODate): Plan | null {
  const person = personOf(s, personId)
  return person ? planFor(cellOf(s, personId, date), person) : null
}

export function townDay(s: HrState, town: Town, date: ISODate): { cells: Map<string, RosterCell>; coverage: Coverage[] } {
  const map = cache<{ cells: Map<string, RosterCell>; coverage: Coverage[] }>('town-day', [
    s.people, s.leave, s.rosterEdits, s.settings,
  ])
  return remember(map, `${town}|${date}`, () => {
    // The town's own promoters, and anyone lent to one of its counters for the day.
    const team = s.people.filter((p) => p.role === 'promoter' && employedOn(p, date) && (p.town === town || lentTo(s, p.id, date) === town))
    const cells = new Map(team.map((p) => [p.id, cellOf(s, p.id, date)]))
    return { cells, coverage: coverage(town, date, cells, s.settings.needs) }
  })
}

/** The town a promoter from elsewhere is lent to on a day, by a hand change to one of its counters. */
export function lentTo(s: HrState, personId: string, date: ISODate): Town | undefined {
  const edit = s.rosterEdits[`${personId}|${date}`]
  if (edit?.kind !== 'shift') return undefined
  const town = storeById(edit.storeId)?.town
  return town && town !== personOf(s, personId)?.town ? town : undefined
}

/** The people of a town who could be rostered in a week, in a stable order: its own, then anyone lent to it. */
export function townTeam(s: HrState, town: Town, monday: ISODate, days = 7): Person[] {
  const last = addDays(monday, days - 1)
  const range = eachDay(monday, last)
  const inRange = (p: Person) => p.joinedOn <= last && (!p.leftOn || p.leftOn >= monday)
  const own = s.people.filter((p) => p.role === 'promoter' && p.town === town && inRange(p)).sort((a, b) => a.name.localeCompare(b.name))
  const lent = s.people
    .filter((p) => p.role === 'promoter' && p.town !== town && inRange(p) && range.some((d) => lentTo(s, p.id, d) === town))
    .sort((a, b) => a.name.localeCompare(b.name))
  return [...own, ...lent]
}

export function weekOf(s: HrState, town: Town, monday: ISODate) {
  const days = eachDay(monday, addDays(monday, 6))
  const byDay = new Map(days.map((d) => [d, townDay(s, town, d).cells]))
  const issues: RosterIssue[] = weekIssues(town, monday, byDay, s.settings.needs)
  return { days, byDay, issues, published: s.published[`${town}|${monday}`] }
}

export const isPublished = (s: HrState, town: Town, date: ISODate): boolean =>
  !!s.published[`${town}|${weekStart(date)}`]

// ── Attendance ─────────────────────────────────────────────────────────────

export function dayOf(s: HrState, personId: string, date: ISODate, ctx: Ctx): AttendanceDay | null {
  const person = personOf(s, personId)
  if (!person || !person.clocks || date > ctx.today) return null
  const isToday = date === ctx.today
  const map = cache<AttendanceDay | null>('day', [s.people, s.leave, s.rosterEdits, s.settings, s.attendance])
  const key = isToday ? `${personId}|${date}|${ctx.today}|${ctx.nowMin}|${ctx.viewerId}` : `${personId}|${date}|${ctx.today}`
  return remember(map, key, () => {
    const plan = planOf(s, personId, date)
    if (!plan) return null
    const own = isToday && personId === ctx.viewerId
    const sim = own ? null : simulate(person, date, plan, ctx.today, ctx.nowMin)
    return merge(sim, s.attendance[`${personId}|${date}`], plan, person, date, ctx.today, ctx.nowMin)
  })
}

/** The person's attendance days in a month, up to today. */
export function daysOf(s: HrState, personId: string, month: Month, ctx: Ctx): AttendanceDay[] {
  return monthDays(month)
    .filter((d) => d <= ctx.today)
    .map((d) => dayOf(s, personId, d, ctx))
    .filter((d): d is AttendanceDay => d !== null)
}

export const attendanceMonth = (s: HrState, personId: string, month: Month, ctx: Ctx): MonthAttendance =>
  monthSummary(daysOf(s, personId, month, ctx))

/** What a pay run pays for time worked: the month before's approved overtime and rest days. */
export function otForRun(s: HrState, personId: string, runMonth: Month, ctx: Ctx): { ot: OtHours; restDays: number; pendingMin: number } {
  const worked = addMonths(runMonth, -1)
  const summary = attendanceMonth(s, personId, worked, ctx)
  return { ot: summary.ot, restDays: summary.restDaysWorked, pendingMin: summary.otPendingMin }
}

// ── Pay ────────────────────────────────────────────────────────────────────

export const runOf = (s: HrState, month: Month): PayRun | undefined => s.runs.find((r) => r.month === month)

/** A month whose pay run has gone to Davy or beyond: its records no longer change. */
export const monthLocked = (s: HrState, month: Month): boolean => {
  const run = runOf(s, month)
  return !!run && run.status !== 'open'
}

/**
 * A day's attendance feeds the next month's pay run (overtime and rest days
 * are paid a month behind), so it stays open to corrections until that run
 * has gone to Davy.
 */
export const attendanceLocked = (s: HrState, date: ISODate): boolean => monthLocked(s, addMonths(monthOf(date), 1))

export function compOn(s: HrState, personId: string, date: ISODate): Compensation | undefined {
  let found: Compensation | undefined
  for (const c of s.comp) {
    if (c.personId === personId && c.from <= date && (!found || c.from >= found.from)) found = c
  }
  return found
}

export const compHistory = (s: HrState, personId: string): Compensation[] =>
  s.comp.filter((c) => c.personId === personId).sort((a, b) => b.from.localeCompare(a.from))

export function unpaidDaysIn(s: HrState, personId: string, month: Month): number {
  const person = personOf(s, personId)
  if (!person) return 0
  const first = firstDayOf(month)
  const last = lastDayOf(month)
  let days = 0
  for (const l of leaveOf(s, personId)) {
    if (l.type !== 'unpaid' || l.status !== 'approved' || l.to < first || l.from > last) continue
    const from = l.from < first ? first : l.from
    const to = l.to > last ? last : l.to
    days += countDays(person, 'unpaid', from, to, l.half, holidaysIn(s, person.state, from, to))
  }
  return days
}

/** Claims paid by a run: approved or paid claims assigned to it. */
export const claimsForRun = (s: HrState, personId: string, month: Month): Claim[] =>
  s.claims.filter(
    (c) => c.personId === personId && c.paidMonth === month && (c.status === 'approved' || c.status === 'paid'),
  )

export const payInputOf = (s: HrState, month: Month, personId: string): PayInput =>
  s.payInputs[`${month}|${personId}`] ?? { incentive: 0, otherDeduction: 0, otherNote: '' }

/** Everyone the run pays: on the payroll and employed for some of the month. */
export const payrollPeople = (s: HrState, month: Month): Person[] =>
  s.people.filter(
    (p) => p.payroll && p.joinedOn <= lastDayOf(month) && (!p.leftOn || p.leftOn >= firstDayOf(month)),
  )

/** Year to date before `month`: the person's last line earlier in the same year. */
export function priorYtd(s: HrState, personId: string, month: Month, ctx: Ctx): PayYtd {
  for (let m = addMonths(month, -1); yearOf(m) === yearOf(month); m = addMonths(m, -1)) {
    const run = runOf(s, m)
    if (!run) continue
    const line = run.status === 'open' ? liveLine(s, personId, m, ctx) : run.lines.find((l) => l.personId === personId)
    if (line) return line.ytd
  }
  return emptyYtd()
}

/** The person's line worked out now, from the records as they stand. */
export function liveLine(s: HrState, personId: string, month: Month, ctx: Ctx): PayLine | null {
  const map = cache<PayLine | null>('live-line', [
    s.people, s.leave, s.rosterEdits, s.settings, s.attendance, s.comp, s.claims, s.payInputs, s.runs,
  ])
  return remember(map, `${personId}|${month}|${ctx.today}`, () => {
    const person = personOf(s, personId)
    if (!person || !person.payroll) return null
    const first = firstDayOf(month)
    const last = lastDayOf(month)
    if (person.joinedOn > last || (person.leftOn && person.leftOn < first)) return null
    const end = person.leftOn && person.leftOn < last ? person.leftOn : last
    const comp = compOn(s, personId, end)
    if (!comp) return null
    const worked = person.joinedOn <= lastDayOf(addMonths(month, -1)) ? otForRun(s, personId, month, ctx) : null
    return computeLine({
      person,
      comp: prorate(comp, month, person.joinedOn, person.leftOn),
      month,
      ot: worked?.ot ?? noOt(),
      restDays: worked?.restDays ?? 0,
      dailyHours: person.pattern === 'roster' ? ROSTER_DAILY_HOURS : 8,
      unpaidDays: unpaidDaysIn(s, personId, month),
      input: payInputOf(s, month, personId),
      claims: round2(claimsForRun(s, personId, month).reduce((a, c) => a + c.amount, 0)),
      prior: priorYtd(s, personId, month, ctx),
    })
  })
}

/** A run's lines: the frozen snapshot once submitted, worked out live while open. */
export function runLines(s: HrState, month: Month, ctx: Ctx): PayLine[] {
  const run = runOf(s, month)
  if (run && run.status !== 'open') return run.lines
  const map = cache<PayLine[]>('run-lines', [
    s.people, s.leave, s.rosterEdits, s.settings, s.attendance, s.comp, s.claims, s.payInputs, s.runs,
  ])
  return remember(map, `${month}|${ctx.today}`, () =>
    payrollPeople(s, month)
      .map((p) => liveLine(s, p.id, month, ctx))
      .filter((l): l is PayLine => l !== null),
  )
}

export const lineOf = (s: HrState, month: Month, personId: string, ctx: Ctx): PayLine | undefined =>
  runLines(s, month, ctx).find((l) => l.personId === personId)

/** Paid runs carrying a line for the person, newest first: their payslips. */
export const payslipsOf = (s: HrState, personId: string): PayLine[] =>
  s.runs
    .filter((r) => r.status === 'paid')
    .map((r) => r.lines.find((l) => l.personId === personId))
    .filter((l): l is PayLine => !!l)
    .sort((a, b) => b.month.localeCompare(a.month))

// ── Balances ───────────────────────────────────────────────────────────────

/** Public holidays this year, up to today, on which the person was rostered on a shift. */
export function replacementEarned(s: HrState, personId: string, year: number, today: ISODate): number {
  const person = personOf(s, personId)
  if (!person || person.pattern !== 'roster') return 0
  const to = today < `${year}-12-31` ? today : `${year}-12-31`
  return holidaysIn(s, person.state, `${year}-01-01`, to).filter((h) => cellOf(s, personId, h.date).kind === 'shift').length
}

export function balancesOf(s: HrState, personId: string, year: number, today: ISODate): Balance[] {
  const person = personOf(s, personId)
  if (!person) return []
  return balances({
    person,
    year,
    today,
    requests: leaveOf(s, personId),
    carried: s.carry[`${year}|${personId}`] ?? 0,
    earnedReplacement: replacementEarned(s, personId, year, today),
  })
}

// ── What needs whom ────────────────────────────────────────────────────────

export interface Pending {
  leave: LeaveRequest[]
  claims: Claim[]
  overtime: AttendanceDay[]
  fixes: AttendanceDay[]
  runs: PayRun[]
  total: number
}

/** The days an approver looks back over for overtime and missing clock outs. */
export const LOOKBACK_DAYS = 14

/** What is waiting for this person to decide: their own queue, as routed. */
export function pendingFor(s: HrState, viewerId: string, ctx: Ctx): Pending {
  const empty: Pending = { leave: [], claims: [], overtime: [], fixes: [], runs: [], total: 0 }
  const viewer = personOf(s, viewerId)
  if (!viewer || !can(viewer.role).canEdit) return empty
  const away = (id: string, date: ISODate) => isAway(s, id, date)
  const routedTo = (requesterId: string) => {
    const r = personOf(s, requesterId)
    return !!r && approverFor(r, s.people, away, ctx.today)?.id === viewer.id
  }

  const leave = s.leave.filter((l) => l.status === 'pending' && routedTo(l.personId))
  const claims = s.claims.filter((c) => c.status === 'submitted' && routedTo(c.personId))

  const overtime: AttendanceDay[] = []
  const fixes: AttendanceDay[] = []
  if (can(viewer.role).approve) {
    const team = s.people.filter((p) => p.clocks && p.status !== 'left' && routedTo(p.id))
    for (let i = 1; i <= LOOKBACK_DAYS; i++) {
      const date = addDays(ctx.today, -i)
      for (const p of team) {
        const day = dayOf(s, p.id, date, ctx)
        if (!day) continue
        if (day.otMin > 0 && day.otStatus === 'pending' && !attendanceLocked(s, date)) overtime.push(day)
        if (day.missingOut && !attendanceLocked(s, date)) fixes.push(day)
      }
    }
  }

  const runs: PayRun[] = []
  if (can(viewer.role).approvePayroll) runs.push(...s.runs.filter((r) => r.status === 'submitted'))
  if (can(viewer.role).runPayroll && viewer.role === 'finance') {
    runs.push(...s.runs.filter((r) => r.status === 'approved'))
    runs.push(...s.runs.filter((r) => r.status === 'open' && lastDayOf(r.month) < ctx.today))
  }

  return { leave, claims, overtime, fixes, runs, total: leave.length + claims.length + overtime.length + fixes.length + runs.length }
}

// ── Today at the counters ──────────────────────────────────────────────────

export type BoardState = 'in' | 'late' | 'not-in' | 'upcoming' | 'done' | 'leave'

export interface BoardPerson {
  person: Person
  shift: string
  state: BoardState
  day: AttendanceDay | null
}

export interface StoreBoard {
  storeId: string
  people: BoardPerson[]
  /** People on leave whose shift here is now empty. */
  away: Person[]
  coverage: Coverage[]
  short: number
}

function boardState(day: AttendanceDay | null, plan: Plan | null, nowMin: number): BoardState {
  if (!day) return plan && nowMin < Number(plan.start.slice(0, 2)) * 60 + Number(plan.start.slice(3)) ? 'upcoming' : 'not-in'
  if (day.out) return 'done'
  if (day.in) return day.lateMin > 0 ? 'late' : 'in'
  return day.notIn ? 'not-in' : 'upcoming'
}

export function boardOf(s: HrState, ctx: Ctx): StoreBoard[] {
  const out: StoreBoard[] = []
  for (const store of STORES) {
    if (!isOpenOn(store, ctx.today)) continue
    const { cells, coverage: cov } = townDay(s, store.town, ctx.today)
    const people: BoardPerson[] = []
    const away: Person[] = []
    for (const [id, cell] of cells) {
      const person = personOf(s, id)!
      if (cell.kind === 'shift' && cell.storeId === store.id) {
        const day = dayOf(s, id, ctx.today, ctx)
        people.push({ person, shift: cell.shift, state: boardState(day, planOf(s, id, ctx.today), ctx.nowMin), day })
      } else if (cell.kind === 'leave' && cell.underlying?.storeId === store.id) {
        away.push(person)
      }
    }
    const storeCov = cov.filter((c) => c.storeId === store.id)
    people.sort((a, b) => a.shift.localeCompare(b.shift) || a.person.name.localeCompare(b.person.name))
    out.push({ storeId: store.id, people, away, coverage: storeCov, short: storeCov.reduce((a, c) => a + c.short, 0) })
  }
  return out
}

/** Head office people who clock in, with their state today. */
export function officeBoard(s: HrState, ctx: Ctx): BoardPerson[] {
  return s.people
    .filter((p) => p.clocks && p.pattern !== 'roster' && employedOn(p, ctx.today) && p.status !== 'left')
    .map((p) => {
      const cell = cellOf(s, p.id, ctx.today)
      const day = dayOf(s, p.id, ctx.today, ctx)
      const state: BoardState = cell.kind === 'leave' ? 'leave' : boardState(day, planOf(s, p.id, ctx.today), ctx.nowMin)
      return { person: p, shift: cell.kind === 'office' ? 'Office' : cell.kind, state, day }
    })
    .filter((b) => b.shift === 'Office' || b.state === 'leave')
}

export const storeName = (id: string): string => (id === 'hq' ? 'Head office' : (storeById(id)?.shortName ?? id))
