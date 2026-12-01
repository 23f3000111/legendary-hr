import { describe, expect, it } from 'vitest'
import { makeSample } from '../data/seed'
import { awayToday, companyPending, payByMonth, upcoming } from './insights'
import { runTotals } from '../domain/payroll'

const s = makeSample('2026-12-01')
const ctx = { today: '2026-12-01', nowMin: 600, viewerId: 'davy' }

describe('who is away today', () => {
  it('lists people on leave and people who reported sick', () => {
    const away = awayToday(s, ctx)
    expect(away.some((a) => a.pending && a.leave.type === 'sick')).toBe(true)
    expect(away.some((a) => !a.pending)).toBe(true)
  })
})

describe('coming up', () => {
  const u = upcoming(s, ctx)

  it('names the airport passes running out within 45 days', () => {
    expect(u.papers.length).toBeGreaterThanOrEqual(2)
    expect(u.papers.every((d) => d.expiresOn! <= '2027-01-15')).toBe(true)
  })

  it('names probation ending or overdue', () => {
    const ids = u.probation.map((p) => p.person.id)
    expect(ids).toContain('danzeltan') // ended 17 Nov, not yet confirmed
    expect(ids).toContain('thongguehling') // ends 28 Dec
  })

  it('names the joiners starting soon', () => {
    expect(u.joiners.map((p) => p.id).sort()).toEqual(['nur-aina', 'tan-mei-xin'])
  })

  it('lists birthdays this month only', () => {
    expect(u.birthdays.every((p) => p.dateOfBirth.slice(5, 7) === '12')).toBe(true)
  })

  it('lists public holidays in the next 30 days with the states that keep them', () => {
    expect(u.holidays.some((h) => h.name === 'Christmas Day')).toBe(true)
  })
})

describe('pay by month', () => {
  it('is each run’s totals, from the same lines the run page shows', () => {
    const rows = payByMonth(s, ctx, 2026)
    const oct = rows.find((r) => r.month === '2026-10')!
    const t = runTotals(s.runs.find((r) => r.month === '2026-10')!.lines)
    expect(oct.wages + oct.extras + oct.employer).toBeCloseTo(t.employerCost - t.claims, 2)
  })
})

describe('everything waiting across the company', () => {
  it('counts what every approver has waiting, for the founder', () => {
    const c = companyPending(s, ctx)
    expect(c.leave).toBeGreaterThan(0)
    expect(c.runs).toBe(1)
  })
})
