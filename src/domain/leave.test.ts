import { describe, expect, it } from 'vitest'
import { annualEntitlement, balances, countDays, isWorkingDay, shortNotice, sickEntitlement } from './leave'
import { holidaysFor } from '../data/holidays'
import { leave, person } from '../test/fixtures'

const office = person({ pattern: 'office', restDay: undefined, state: 'KUL', role: 'finance' })
const promoter = person({ pattern: 'roster', restDay: 2, state: 'KUL' }) // rests on Tuesdays
const kul = (from: string, to: string) => holidaysFor('KUL', from, to, [])

describe('entitlements, Employment Act', () => {
  it('gives annual leave by completed years of service on 1 January', () => {
    expect(annualEntitlement('2025-01-01', 2026)).toBe(8)
    expect(annualEntitlement('2023-01-01', 2026)).toBe(12)
    expect(annualEntitlement('2020-01-01', 2026)).toBe(16)
  })

  it('pro-rates the year someone joins, by completed months, halves rounded up', () => {
    expect(annualEntitlement('2026-09-15', 2026)).toBe(2)
    expect(annualEntitlement('2026-09-15', 2027)).toBe(8)
    expect(annualEntitlement('2026-12-14', 2026)).toBe(0)
    expect(annualEntitlement('2027-01-04', 2026)).toBe(0)
  })

  it('gives sick leave by service', () => {
    expect(sickEntitlement('2025-01-01', 2026)).toBe(14)
    expect(sickEntitlement('2023-01-01', 2026)).toBe(18)
    expect(sickEntitlement('2020-01-01', 2026)).toBe(22)
  })
})

describe('counting the days', () => {
  it('counts Monday to Friday for head office', () => {
    expect(countDays(office, 'annual', '2026-11-30', '2026-12-04', undefined, kul('2026-11-30', '2026-12-04'))).toBe(5)
  })

  it('never counts a public holiday', () => {
    expect(countDays(office, 'annual', '2026-12-21', '2026-12-25', undefined, kul('2026-12-21', '2026-12-25'))).toBe(4)
  })

  it('never counts a promoter rest day', () => {
    expect(countDays(promoter, 'annual', '2026-11-30', '2026-12-06', undefined, [])).toBe(6)
    expect(isWorkingDay(promoter, '2026-12-01', [])).toBe(false) // a Tuesday
  })

  it('counts a half day as half', () => {
    expect(countDays(office, 'annual', '2026-12-02', '2026-12-02', 'am', [])).toBe(0.5)
  })

  it('counts maternity leave in calendar days', () => {
    expect(countDays(office, 'maternity', '2026-12-01', '2027-03-09', undefined, [])).toBe(99)
  })
})

describe('balances', () => {
  const p = person({ joinedOn: '2023-01-02' }) // 3 years on 1 Jan 2026: 12 days

  it('takes approved days and holds pending ones', () => {
    const requests = [
      leave({ type: 'annual', days: 3, status: 'approved' }),
      leave({ type: 'annual', days: 2, status: 'pending', from: '2026-12-20', to: '2026-12-21' }),
      leave({ type: 'annual', days: 4, status: 'rejected' }),
    ]
    const annual = balances({ person: p, year: 2026, today: '2026-12-01', requests, carried: 0, earnedReplacement: 0 })
      .find((b) => b.type === 'annual')!
    expect(annual).toMatchObject({ entitled: 12, taken: 3, pending: 2, left: 7 })
  })

  it('counts sick days inside the 60 days of hospitalisation', () => {
    const requests = [leave({ type: 'sick', days: 4 }), leave({ type: 'hospital', days: 10 })]
    const all = balances({ person: p, year: 2026, today: '2026-12-01', requests, carried: 0, earnedReplacement: 0 })
    expect(all.find((b) => b.type === 'hospital')!.left).toBe(46)
    expect(all.find((b) => b.type === 'sick')!.left).toBe(14)
  })

  it('lets carried days lapse when they were not used by 31 March', () => {
    const requests = [leave({ type: 'annual', days: 1, from: '2026-02-10', to: '2026-02-10' })]
    const annual = balances({ person: p, year: 2026, today: '2026-12-01', requests, carried: 3, earnedReplacement: 0 })
      .find((b) => b.type === 'annual')!
    // 12 for the year + 3 carried − 1 used (from the carried days) − 2 lapsed
    expect(annual).toMatchObject({ carried: 3, lapsed: 2, left: 12 })
  })

  it('keeps carried days whole until 31 March', () => {
    const annual = balances({ person: p, year: 2026, today: '2026-02-01', requests: [], carried: 3, earnedReplacement: 0 })
      .find((b) => b.type === 'annual')!
    expect(annual).toMatchObject({ lapsed: 0, left: 15 })
  })

  it('earns replacement days for public holidays worked', () => {
    const requests = [leave({ type: 'replacement', days: 1 })]
    const r = balances({ person: p, year: 2026, today: '2026-12-01', requests, carried: 0, earnedReplacement: 3 })
      .find((b) => b.type === 'replacement')!
    expect(r).toMatchObject({ earned: 3, taken: 1, left: 2 })
  })
})

describe('short notice', () => {
  it('flags annual leave asked for less than 3 days ahead', () => {
    expect(shortNotice({ type: 'annual', from: '2026-12-02' }, '2026-12-01')).toBe(true)
    expect(shortNotice({ type: 'annual', from: '2026-12-04' }, '2026-12-01')).toBe(false)
    expect(shortNotice({ type: 'sick', from: '2026-12-01' }, '2026-12-01')).toBe(false)
  })
})
