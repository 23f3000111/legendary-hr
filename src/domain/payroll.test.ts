import { describe, expect, it } from 'vitest'
import { computeLine, emptyYtd, prorate, runTotals, type PayContext } from './payroll'
import { person } from '../test/fixtures'

const promoter = person({ dateOfBirth: '1996-05-05', marital: 'single' })

const ctx = (over: Partial<PayContext> = {}): PayContext => ({
  person: promoter,
  comp: { personId: 'p1', from: '2023-01-02', basic: 2000, fixedAllowance: 150, travelAllowance: 100, note: '' },
  month: '2026-01',
  ot: { normal: 4, rest: 0, holiday: 0 },
  restDays: 0,
  dailyHours: 7.5,
  unpaidDays: 0,
  input: { incentive: 300, otherDeduction: 0, otherNote: '' },
  claims: 45,
  prior: emptyYtd(),
  ...over,
})

describe('a promoter payslip, worked by hand', () => {
  const line = computeLine(ctx())

  it('pays overtime at 1.5 times basic ÷ 26 ÷ 7.5 hours', () => {
    expect(line.otPay).toBe(61.54)
  })

  it('takes EPF on basic, meal allowance and incentive, not on overtime or travel', () => {
    expect(line.epfWage).toBe(2450)
    expect(line.epfEe).toBe(271)
    expect(line.epfEr).toBe(320)
  })

  it('takes SOCSO and EIS on the overtime too', () => {
    expect(line.socsoWage).toBe(2511.54)
    expect(line.socsoEe).toBe(12.75)
    expect(line.socsoEr).toBe(44.65)
    expect(line.eisEe).toBe(5.1)
    expect(line.eisEr).toBe(5.1)
  })

  it('owes no PCB at this pay and adds the HRDF levy for the employer', () => {
    expect(line.pcb).toBe(0)
    expect(line.hrdf).toBe(24.5)
  })

  it('adds up to the sen', () => {
    expect(line.gross).toBe(2611.54)
    expect(line.totalDeductions).toBe(288.85)
    expect(line.net).toBe(2367.69)
    expect(line.employerCost).toBe(3050.79)
    expect(line.ytd).toMatchObject({ gross: 2611.54, epfEe: 271, pcb: 0 })
  })
})

describe('the other things a month can hold', () => {
  it('deducts unpaid leave at basic ÷ 26 a day, before EPF', () => {
    const line = computeLine(ctx({
      comp: { personId: 'p1', from: '2023-01-02', basic: 2600, fixedAllowance: 0, travelAllowance: 0, note: '' },
      unpaidDays: 2, ot: { normal: 0, rest: 0, holiday: 0 }, input: { incentive: 0, otherDeduction: 0, otherNote: '' },
    }))
    expect(line.unpaidDeduction).toBe(200)
    expect(line.epfWage).toBe(2400)
  })

  it('records overtime above RM4,000 but does not pay it', () => {
    const line = computeLine(ctx({
      comp: { personId: 'p1', from: '2023-01-02', basic: 4500, fixedAllowance: 0, travelAllowance: 0, note: '' },
      ot: { normal: 5, rest: 0, holiday: 0 },
    }))
    expect(line.otPay).toBe(0)
    expect(line.ot.normal).toBe(5)
  })

  it('pays a day of wages for a rest day worked', () => {
    const line = computeLine(ctx({
      comp: { personId: 'p1', from: '2023-01-02', basic: 2600, fixedAllowance: 0, travelAllowance: 0, note: '' },
      restDays: 1, ot: { normal: 0, rest: 0, holiday: 0 },
    }))
    expect(line.restDayPay).toBe(100)
  })

  it('takes PCB once pay is high enough, and carries the year to date', () => {
    const line = computeLine(ctx({
      comp: { personId: 'p1', from: '2023-01-02', basic: 5000, fixedAllowance: 0, travelAllowance: 0, note: '' },
      ot: { normal: 0, rest: 0, holiday: 0 }, input: { incentive: 0, otherDeduction: 0, otherNote: '' }, claims: 0,
    }))
    expect(line.pcb).toBe(110)
    expect(line.ytd.pcb).toBe(110)
  })

  it('takes another deduction with its note', () => {
    const line = computeLine(ctx({ input: { incentive: 300, otherDeduction: 50, otherNote: 'Uniform' } }))
    expect(line.otherDeduction).toBe(50)
    expect(line.net).toBe(2317.69)
  })
})

describe('run totals', () => {
  it('is the sum of the lines', () => {
    const a = computeLine(ctx())
    const b = computeLine(ctx({ person: person({ id: 'p2' }) }))
    const t = runTotals([a, b])
    expect(t.people).toBe(2)
    expect(t.net).toBe(4735.38)
    expect(t.epfEr).toBe(640)
    expect(t.employerCost).toBe(6101.58)
  })
})

describe('part of a month', () => {
  it('pays basic and allowances for the days employed, by calendar days', () => {
    const comp = { personId: 'p1', from: '2026-12-14', basic: 1800, fixedAllowance: 150, travelAllowance: 100, note: '' }
    // Joining on 14 December: 18 of December's 31 days.
    expect(prorate(comp, '2026-12', '2026-12-14', undefined)).toMatchObject({
      basic: 1045.16,
      fixedAllowance: 87.1,
      travelAllowance: 58.06,
    })
    expect(prorate(comp, '2026-11', '2026-01-05', undefined)).toBe(comp)
    // Leaving on 15 July: 15 of 31 days.
    expect(prorate(comp, '2026-07', '2022-03-07', '2026-07-15').basic).toBe(870.97)
  })
})
