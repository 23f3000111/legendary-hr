/**
 * One person's pay for a month, and a run's totals.
 *
 * Earnings: basic, the meal allowance (fixed), the travel allowance (petrol,
 * parking and tolls: outside EPF, SOCSO, EIS and tax), overtime, rest day
 * pay and the sales incentive Finance enters; less unpaid leave at basic ÷ 26
 * a day.
 *
 * Wage bases:
 *   EPF     basic − unpaid leave + meal allowance + incentive
 *   SOCSO   EPF wages + overtime + rest day pay (EIS the same)
 *   PCB     SOCSO wages
 *   HRDF    EPF wages
 *
 * Overtime and rest day pay follow the Employment Act's First Schedule:
 * only wages up to RM4,000 are paid them. Hourly rate = basic ÷ 26 ÷ normal
 * daily hours; 1.5× on a working day, 2× on a rest day, 3× on a public
 * holiday; a full rest day worked pays one day's wages (basic ÷ 26).
 */
import type { Compensation, Month, OtHours, PayInput, PayLine, PayYtd, Person } from './types'
import { ageOn, lastDayOf, monthIndex } from './dates'
import { round2 } from './money'
import { eis, epf, hrdf, socso } from './statutory'
import { pcb, pcbCategory } from './pcb'

export const OT_MAX_WAGE = 4000
export const OT_RATE = { normal: 1.5, rest: 2, holiday: 3 } as const
/** The Act's divisor for a monthly rate of pay. */
export const DAYS_DIVISOR = 26

export interface PayContext {
  person: Person
  comp: Compensation
  month: Month
  /** Approved overtime hours being paid in this run. */
  ot: OtHours
  /** Whole rest days worked. */
  restDays: number
  /** Normal paid hours in the person's day: 7.5 on the counters, 8 at head office. */
  dailyHours: number
  unpaidDays: number
  input: PayInput
  /** Approved claims reimbursed with this pay. Never taxed. */
  claims: number
  /** Year to date before this month. */
  prior: PayYtd
}

export const emptyYtd = (): PayYtd => ({ gross: 0, taxable: 0, epfEe: 0, socsoEe: 0, eisEe: 0, pcb: 0 })

/**
 * Pay for part of a month, for someone who joins or leaves in it: basic and
 * allowances × days employed ÷ days in the month. A whole month comes back
 * unchanged.
 */
export function prorate(comp: Compensation, month: Month, joinedOn: string, leftOn: string | undefined): Compensation {
  const first = `${month}-01`
  const last = lastDayOf(month)
  const from = joinedOn > first ? joinedOn : first
  const to = leftOn && leftOn < last ? leftOn : last
  if (from === first && to === last) return comp
  const days = Number(last.slice(8, 10))
  const employed = Math.max(0, Number(to.slice(8, 10)) - Number(from.slice(8, 10)) + 1)
  const f = employed / days
  return {
    ...comp,
    basic: round2(comp.basic * f),
    fixedAllowance: round2(comp.fixedAllowance * f),
    travelAllowance: round2(comp.travelAllowance * f),
    note: `${comp.note} (${employed} of ${days} days)`.trim(),
  }
}

export const noOt = (): OtHours => ({ normal: 0, rest: 0, holiday: 0 })

export const hourlyRate = (basic: number, dailyHours: number): number => basic / DAYS_DIVISOR / dailyHours

export const otEligible = (basic: number): boolean => basic <= OT_MAX_WAGE

export function computeLine(c: PayContext): PayLine {
  const { basic, fixedAllowance, travelAllowance } = c.comp
  const eligible = otEligible(basic)
  const hourly = hourlyRate(basic, c.dailyHours)
  const daily = basic / DAYS_DIVISOR

  const otPay = eligible
    ? round2(hourly * (OT_RATE.normal * c.ot.normal + OT_RATE.rest * c.ot.rest + OT_RATE.holiday * c.ot.holiday))
    : 0
  const restDayPay = eligible ? round2(daily * c.restDays) : 0
  const unpaidDeduction = round2(daily * c.unpaidDays)
  const incentive = round2(c.input.incentive)

  const gross = round2(basic + fixedAllowance + travelAllowance + otPay + restDayPay + incentive - unpaidDeduction)
  const epfWage = round2(basic - unpaidDeduction + fixedAllowance + incentive)
  const socsoWage = round2(epfWage + otPay + restDayPay)
  const taxable = socsoWage

  const age = ageOn(c.person.dateOfBirth, lastDayOf(c.month))
  const e = epf(epfWage, age)
  const s = socso(socsoWage, age)
  const i = eis(socsoWage, age)
  const levy = hrdf(epfWage)
  const category = pcbCategory(c.person)
  const tax = pcb({
    month: monthIndex(c.month),
    category,
    children: c.person.children,
    taxable,
    epf: e.ee,
    ytdTaxable: c.prior.taxable,
    ytdEpf: c.prior.epfEe,
    ytdPcb: c.prior.pcb,
  })

  const otherDeduction = round2(c.input.otherDeduction)
  const totalDeductions = round2(e.ee + s.ee + i.ee + tax + otherDeduction)
  const net = round2(gross - totalDeductions + c.claims)
  const employerCost = round2(gross + e.er + s.er + i.er + levy + c.claims)

  return {
    personId: c.person.id,
    month: c.month,
    basic,
    fixedAllowance,
    travelAllowance,
    ot: { ...c.ot },
    otRate: round2(hourly),
    otPay,
    restDays: c.restDays,
    restDayPay,
    incentive,
    unpaidDays: c.unpaidDays,
    unpaidDeduction,
    claims: round2(c.claims),
    gross,
    epfWage,
    socsoWage,
    taxable,
    epfEe: e.ee,
    epfEr: e.er,
    socsoEe: s.ee,
    socsoEr: s.er,
    eisEe: i.ee,
    eisEr: i.er,
    pcb: tax,
    pcbCategory: category,
    hrdf: levy,
    otherDeduction,
    otherNote: c.input.otherNote,
    totalDeductions,
    net,
    employerCost,
    ytd: {
      gross: round2(c.prior.gross + gross),
      taxable: round2(c.prior.taxable + taxable),
      epfEe: round2(c.prior.epfEe + e.ee),
      socsoEe: round2(c.prior.socsoEe + s.ee),
      eisEe: round2(c.prior.eisEe + i.ee),
      pcb: round2(c.prior.pcb + tax),
    },
  }
}

export interface RunTotals {
  people: number
  basic: number
  gross: number
  net: number
  otPay: number
  restDayPay: number
  incentive: number
  claims: number
  unpaidDeduction: number
  epfEe: number
  epfEr: number
  socsoEe: number
  socsoEr: number
  eisEe: number
  eisEr: number
  pcb: number
  hrdf: number
  otherDeduction: number
  employerCost: number
}

const TOTAL_KEYS = [
  'basic', 'gross', 'net', 'otPay', 'restDayPay', 'incentive', 'claims', 'unpaidDeduction',
  'epfEe', 'epfEr', 'socsoEe', 'socsoEr', 'eisEe', 'eisEr', 'pcb', 'hrdf', 'otherDeduction', 'employerCost',
] as const

export function runTotals(lines: PayLine[]): RunTotals {
  const totals = { people: lines.length } as RunTotals
  for (const key of TOTAL_KEYS) totals[key] = round2(lines.reduce((a, l) => a + l[key], 0))
  return totals
}
