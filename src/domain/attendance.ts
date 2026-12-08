/**
 * Attendance: what the roster planned, what the clock says, and what an
 * approver decided.
 *
 * The demo's past is simulated from the roster, keyed by person and day, so
 * any day can be worked out on its own and the same day always reads the
 * same. Today is simulated live against the clock. Anything a person or an
 * approver does is an edit laid on top.
 *
 * Late: more than 5 minutes after the shift starts, counted from the start.
 * Overtime: time after the shift ends, in whole 30 minute blocks once it
 * reaches 30 minutes; it needs approval. Overtime from the last seven days
 * waits for the approver; older overtime was approved, a few refused.
 */
import type { AttendanceDay, AttendanceEdit, Clock, ISODate, OtHours, Person, RosterCell } from './types'
import { clockToMin, daysBetween, minToClock } from './dates'
import { between, chance, rand } from './rng'
import { OFFICE_HOURS, WAREHOUSE_HOURS, shiftOf } from '../data/stores'

export const GRACE_MIN = 5
/** A shift still open this long after it ended needs a correction. */
export const OPEN_AFTER_MIN = 120
/** Overtime this recent is still waiting for the approver in the sample. */
export const OT_PENDING_DAYS = 7

export interface Plan {
  place: string
  start: Clock
  end: Clock
  breakMin: number
  paidHours: number
  restDay: boolean
  holiday?: string
}

export function planFor(cell: RosterCell, person: Person): Plan | null {
  if (cell.kind === 'shift') {
    const s = shiftOf(cell.storeId, cell.shift)
    if (!s) return null
    return {
      place: cell.storeId,
      start: s.start,
      end: s.end,
      breakMin: s.breakMin,
      paidHours: (clockToMin(s.end) - clockToMin(s.start) - s.breakMin) / 60,
      restDay: !!cell.restDay,
      ...(cell.holiday ? { holiday: cell.holiday } : {}),
    }
  }
  if (cell.kind === 'office') {
    const hours = person.pattern === 'warehouse' ? WAREHOUSE_HOURS : OFFICE_HOURS
    return { place: 'hq', start: cell.start, end: cell.end, breakMin: hours.breakMin, paidHours: hours.paidHours, restDay: false }
  }
  return null
}

export function lateBy(start: Clock, actual: Clock): number {
  const late = clockToMin(actual) - clockToMin(start)
  return late > GRACE_MIN ? late : 0
}

export function otBlocks(end: Clock, actual: Clock): number {
  const over = clockToMin(actual) - clockToMin(end)
  return over >= 30 ? Math.floor(over / 30) * 30 : 0
}

/** Where today's clock in and out land for a simulated person. */
function offsets(key: string): { inOff: number; outOff: number } {
  const r = rand(`${key}|in`)
  const inOff =
    r < 0.02 ? -between(`${key}|in2`, 15, 25)
    : r < 0.87 ? between(`${key}|in2`, -14, 4)
    : r < 0.97 ? between(`${key}|in2`, 6, 15)
    : between(`${key}|in2`, 16, 40)
  const outOff = chance(`${key}|ot`, 0.09) ? between(`${key}|out2`, 30, 105) : between(`${key}|out2`, 0, 12)
  return { inOff, outOff }
}

/**
 * The simulated day for someone who clocks in, or null when there is nothing
 * yet: a day still to come, or today before they arrive.
 */
export function simulate(person: Person, date: ISODate, plan: Plan, today: ISODate, nowMin: number): AttendanceDay | null {
  if (date > today) return null
  const key = `${person.id}|${date}`
  const start = clockToMin(plan.start)
  const end = clockToMin(plan.end)
  const { inOff, outOff } = offsets(key)
  const isToday = date === today
  const arrives = start + inOff
  if (isToday && nowMin < Math.min(arrives, start)) return null

  const hasIn = !isToday || nowMin >= arrives
  const leaves = end + outOff
  let hasOut = !isToday || nowMin >= leaves
  const age = daysBetween(date, today)

  // A forgotten clock out: recent ones wait for a fix, older ones were fixed.
  let fixedBy: string | undefined
  let out: Clock | undefined = hasOut ? minToClock(leaves) : undefined
  if (!isToday && hasIn && chance(`${key}|miss`, 0.025)) {
    if (age <= 10) {
      hasOut = false
      out = undefined
    } else {
      out = plan.end
      fixedBy = 'kelly'
    }
  }

  const inClock = hasIn ? minToClock(arrives) : undefined
  const otMin = out ? otBlocks(plan.end, out) : 0
  const otStatus =
    otMin === 0 ? undefined
    : age <= OT_PENDING_DAYS ? 'pending'
    : chance(`${key}|otno`, 0.05) ? 'rejected'
    : 'approved'

  return {
    personId: person.id,
    date,
    place: plan.place,
    start: plan.start,
    end: plan.end,
    paidHours: plan.paidHours,
    ...(inClock ? { in: inClock } : {}),
    ...(out ? { out } : {}),
    located: true,
    lateMin: inClock ? lateBy(plan.start, inClock) : 0,
    otMin,
    ...(otStatus ? { otStatus } : {}),
    missingOut: hasIn && !out && (!isToday || nowMin > end + OPEN_AFTER_MIN),
    notIn: !hasIn && nowMin > start + GRACE_MIN,
    restDay: plan.restDay,
    ...(plan.holiday ? { holiday: plan.holiday } : {}),
    source: fixedBy ? 'fixed' : 'simulated',
    ...(fixedBy ? { fixedBy } : {}),
  }
}

/** Lays what people and approvers did over the simulated day. */
export function merge(
  sim: AttendanceDay | null,
  edit: AttendanceEdit | undefined,
  plan: Plan,
  person: Person,
  date: ISODate,
  today: ISODate,
  nowMin: number,
): AttendanceDay | null {
  if (!edit) return sim
  const base: AttendanceDay = sim ?? {
    personId: person.id,
    date,
    place: plan.place,
    start: plan.start,
    end: plan.end,
    paidHours: plan.paidHours,
    located: false,
    lateMin: 0,
    otMin: 0,
    missingOut: false,
    notIn: false,
    restDay: plan.restDay,
    ...(plan.holiday ? { holiday: plan.holiday } : {}),
    source: 'app',
  }
  const inClock = edit.in ?? base.in
  const out = edit.out ?? base.out
  const otMin = out ? otBlocks(plan.end, out) : 0
  const ended = date < today || nowMin > clockToMin(plan.end) + OPEN_AFTER_MIN
  const otStatus = otMin === 0 ? undefined : edit.otStatus ?? (edit.out ? 'pending' : base.otStatus ?? 'pending')

  const day: AttendanceDay = {
    ...base,
    ...(inClock ? { in: inClock } : {}),
    ...(out ? { out } : {}),
    ...(edit.photo ? { photo: edit.photo } : {}),
    located: edit.located ?? base.located,
    lateMin: inClock ? lateBy(plan.start, inClock) : 0,
    otMin,
    missingOut: !!inClock && !out && ended,
    notIn: !inClock && (date < today || nowMin > clockToMin(plan.start) + GRACE_MIN),
    source: edit.fixedBy ? 'fixed' : edit.in || edit.out ? 'app' : base.source,
    ...(edit.fixedBy ? { fixedBy: edit.fixedBy } : {}),
    ...(edit.note ? { note: edit.note } : {}),
  }
  if (otStatus) day.otStatus = otStatus
  else delete day.otStatus
  return day
}

export interface MonthAttendance {
  worked: number
  late: number
  lateMin: number
  missingOut: number
  /** Approved overtime hours by the kind of day. */
  ot: OtHours
  otPendingMin: number
  restDaysWorked: number
  holidaysWorked: number
}

export function monthSummary(days: AttendanceDay[]): MonthAttendance {
  const s: MonthAttendance = {
    worked: 0, late: 0, lateMin: 0, missingOut: 0,
    ot: { normal: 0, rest: 0, holiday: 0 }, otPendingMin: 0, restDaysWorked: 0, holidaysWorked: 0,
  }
  for (const d of days) {
    if (!d.in) continue
    s.worked += 1
    if (d.lateMin > 0) {
      s.late += 1
      s.lateMin += d.lateMin
    }
    if (d.missingOut) s.missingOut += 1
    if (d.restDay) s.restDaysWorked += 1
    if (d.holiday) s.holidaysWorked += 1
    if (d.otMin > 0 && d.otStatus === 'approved') {
      const kind = d.holiday ? 'holiday' : d.restDay ? 'rest' : 'normal'
      s.ot[kind] += d.otMin / 60
    }
    if (d.otMin > 0 && d.otStatus === 'pending') s.otPendingMin += d.otMin
  }
  return s
}

/**
 * Time at work on a day: from the clock in to the clock out, or to `nowMin`
 * while still in, less the shift's break once the day runs past five hours.
 */
export function workedMinutes(day: AttendanceDay, nowMin?: number): number {
  if (!day.in) return 0
  const end = day.out ? clockToMin(day.out) : (nowMin ?? clockToMin(day.in))
  const span = Math.max(0, end - clockToMin(day.in))
  const breakMin = clockToMin(day.end) - clockToMin(day.start) - day.paidHours * 60
  return Math.max(0, span - (span > 5 * 60 ? breakMin : 0))
}
