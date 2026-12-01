/**
 * Leave, by the Employment Act 1955 as amended in 2022, with Legendary's own
 * extras marked (company). Days are working days unless a type says calendar.
 *
 * Working days: head office and the warehouse work Monday to Friday;
 * promoters work every day but their weekly rest day. A public holiday in
 * the person's state is never a leave day.
 */
import type { Holiday, ISODate, LeaveRequest, LeaveType, Person } from './types'
import { completedMonths, completedYears, daysBetween, eachDay, weekday } from './dates'

export interface LeaveTypeInfo {
  label: string
  /** For tight spaces: a roster cell. */
  short: string
  counting: 'working' | 'calendar'
  /** A medical certificate or other paper is expected. */
  attachment: boolean
  /** Has a yearly balance shown to the person. */
  balance: boolean
  half: boolean
  /** A fixed allowance per occasion (company or Act). */
  fixed?: number
  note: string
}

export const LEAVE_TYPES: Record<LeaveType, LeaveTypeInfo> = {
  annual: {
    label: 'Annual leave', short: 'AL', counting: 'working', attachment: false, balance: true, half: true,
    note: '8, 12 or 16 days a year by years of service.',
  },
  sick: {
    label: 'Sick leave', short: 'MC', counting: 'working', attachment: true, balance: true, half: false,
    note: '14, 18 or 22 days a year by years of service. Attach the medical certificate.',
  },
  hospital: {
    label: 'Hospitalisation', short: 'HL', counting: 'working', attachment: true, balance: true, half: false,
    note: 'Up to 60 days a year, including any sick leave taken.',
  },
  maternity: {
    label: 'Maternity leave', short: 'ML', counting: 'calendar', attachment: false, balance: false, half: false,
    fixed: 98, note: '98 days in a row.',
  },
  paternity: {
    label: 'Paternity leave', short: 'PL', counting: 'calendar', attachment: false, balance: false, half: false,
    fixed: 7, note: '7 days in a row, after 12 months of service.',
  },
  compassionate: {
    label: 'Compassionate leave', short: 'CL', counting: 'working', attachment: false, balance: false, half: false,
    fixed: 3, note: '3 days, for the loss of a close family member (company).',
  },
  marriage: {
    label: 'Marriage leave', short: 'WL', counting: 'working', attachment: false, balance: false, half: false,
    fixed: 3, note: '3 days, once (company).',
  },
  replacement: {
    label: 'Replacement leave', short: 'RL', counting: 'working', attachment: false, balance: true, half: true,
    note: 'One day earned for each public holiday worked (company).',
  },
  unpaid: {
    label: 'Unpaid leave', short: 'UL', counting: 'working', attachment: false, balance: false, half: true,
    note: 'Deducted from pay at basic ÷ 26 a day.',
  },
}

/** The order leave types are offered in a form. */
export const LEAVE_ORDER: LeaveType[] = [
  'annual', 'sick', 'replacement', 'hospital', 'compassionate', 'marriage', 'maternity', 'paternity', 'unpaid',
]

const HOSPITAL_DAYS = 60

/** Completed years of service on 1 January of `year`. */
const serviceAtYearStart = (joinedOn: ISODate, year: number): number =>
  completedYears(joinedOn, `${year}-01-01`)

const byService = (years: number, [a, b, c]: [number, number, number]) => (years < 2 ? a : years < 5 ? b : c)

/**
 * Annual leave for the year. In the year someone joins: 8 days pro rata by
 * completed months to the year end; a fraction of a day of a half or more
 * counts as a whole day, as the Act says.
 */
export function annualEntitlement(joinedOn: ISODate, year: number): number {
  if (joinedOn > `${year}-12-31`) return 0
  if (joinedOn > `${year}-01-01`) {
    const months = completedMonths(joinedOn, `${year + 1}-01-01`)
    return Math.floor((8 * months) / 12 + 0.5)
  }
  return byService(serviceAtYearStart(joinedOn, year), [8, 12, 16])
}

export function sickEntitlement(joinedOn: ISODate, year: number): number {
  if (joinedOn > `${year}-12-31`) return 0
  return byService(serviceAtYearStart(joinedOn, year), [14, 18, 22])
}

/** Whether `date` is one of the person's working days. `holidays`: the person's state's observed holidays. */
export function isWorkingDay(person: Person, date: ISODate, holidays: Holiday[]): boolean {
  if (holidays.some((h) => h.date === date)) return false
  const day = weekday(date)
  switch (person.pattern) {
    case 'roster':
      return day !== person.restDay
    case 'office':
    case 'warehouse':
      return day !== 0 && day !== 6
    default:
      return false
  }
}

/** The days a request takes, as the balance counts them. */
export function countDays(
  person: Person,
  type: LeaveType,
  from: ISODate,
  to: ISODate,
  half: 'am' | 'pm' | undefined,
  holidays: Holiday[],
): number {
  if (to < from) return 0
  if (LEAVE_TYPES[type].counting === 'calendar') return daysBetween(from, to) + 1
  const working = eachDay(from, to).filter((d) => isWorkingDay(person, d, holidays)).length
  if (half && from === to) return working > 0 ? 0.5 : 0
  return working
}

export interface Balance {
  type: LeaveType
  entitled: number
  carried: number
  earned: number
  taken: number
  pending: number
  left: number
  lapsed: number
}

const inYear = (r: LeaveRequest, year: number) => r.from.startsWith(String(year))

export function balances(args: {
  person: Person
  year: number
  today: ISODate
  requests: LeaveRequest[]
  carried: number
  earnedReplacement: number
}): Balance[] {
  const { person, year, today, carried, earnedReplacement } = args
  const mine = args.requests.filter((r) => r.personId === person.id && inYear(r, year))
  const sumOf = (type: LeaveType, status: LeaveRequest['status']) =>
    mine.filter((r) => r.type === type && r.status === status).reduce((a, r) => a + r.days, 0)

  // Annual, with days carried from last year usable until 31 March.
  const annualTaken = sumOf('annual', 'approved')
  const annualPending = sumOf('annual', 'pending')
  const marchEnd = `${year}-03-31`
  const usedByMarch = mine
    .filter((r) => r.type === 'annual' && r.status === 'approved' && r.from <= marchEnd)
    .reduce((a, r) => a + r.days, 0)
  const carriedUsed = Math.min(carried, usedByMarch)
  const lapsed = today > marchEnd ? carried - carriedUsed : 0
  const annualEntitled = annualEntitlement(person.joinedOn, year)

  // Sick leave sits inside the 60 days of hospitalisation.
  const sickUsed = sumOf('sick', 'approved') + sumOf('sick', 'pending')
  const hospUsed = sumOf('hospital', 'approved') + sumOf('hospital', 'pending')
  const sickEntitled = sickEntitlement(person.joinedOn, year)
  const hospitalLeft = HOSPITAL_DAYS - sickUsed - hospUsed

  return [
    {
      type: 'annual',
      entitled: annualEntitled,
      carried,
      earned: 0,
      taken: annualTaken,
      pending: annualPending,
      lapsed,
      left: annualEntitled + carried - lapsed - annualTaken - annualPending,
    },
    {
      type: 'sick',
      entitled: sickEntitled,
      carried: 0,
      earned: 0,
      taken: sumOf('sick', 'approved'),
      pending: sumOf('sick', 'pending'),
      lapsed: 0,
      left: Math.max(0, Math.min(sickEntitled - sickUsed, hospitalLeft)),
    },
    {
      type: 'hospital',
      entitled: HOSPITAL_DAYS,
      carried: 0,
      earned: 0,
      taken: sumOf('hospital', 'approved'),
      pending: sumOf('hospital', 'pending'),
      lapsed: 0,
      left: Math.max(0, hospitalLeft),
    },
    {
      type: 'replacement',
      entitled: 0,
      carried: 0,
      earned: earnedReplacement,
      taken: sumOf('replacement', 'approved'),
      pending: sumOf('replacement', 'pending'),
      lapsed: 0,
      left: earnedReplacement - sumOf('replacement', 'approved') - sumOf('replacement', 'pending'),
    },
  ]
}

/** Annual leave asked for less than 3 days ahead: the approver is told, nothing is refused. */
export const shortNotice = (req: { type: LeaveType; from: ISODate }, today: ISODate): boolean =>
  req.type === 'annual' && daysBetween(today, req.from) < 3
