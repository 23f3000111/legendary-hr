import { describe, expect, it } from 'vitest'
import { lateBy, merge, monthSummary, otBlocks, planFor, simulate, workedMinutes } from './attendance'
import { clockToMin, eachDay } from './dates'
import { person } from '../test/fixtures'
import type { AttendanceDay, RosterCell } from './types'

const p = person({ id: 'teokoknian' })
const shift: RosterCell = { kind: 'shift', storeId: 'pavilion-5', shift: 'O', edited: false }
const plan = planFor(shift, p)!

describe('the plan for a day', () => {
  it('reads a store shift: 10:00 to 18:30, 7.5 paid hours', () => {
    expect(plan).toMatchObject({ place: 'pavilion-5', start: '10:00', end: '18:30', paidHours: 7.5, restDay: false })
  })

  it('reads an office day at head office', () => {
    expect(planFor({ kind: 'office', start: '09:00', end: '18:00' }, person({ pattern: 'office' }))).toMatchObject({
      place: 'hq',
      paidHours: 8,
    })
  })

  it('has nothing to plan on leave, rest or a day off', () => {
    expect(planFor({ kind: 'rest', edited: false }, p)).toBeNull()
    expect(planFor({ kind: 'off', reason: 'weekend' }, p)).toBeNull()
    expect(planFor({ kind: 'leave', leaveId: 'L1', type: 'annual' }, p)).toBeNull()
  })
})

describe('late and overtime', () => {
  it('allows five minutes of grace, then counts every minute', () => {
    expect(lateBy('10:00', '10:05')).toBe(0)
    expect(lateBy('10:00', '10:06')).toBe(6)
    expect(lateBy('10:00', '09:41')).toBe(0)
  })

  it('counts overtime in whole half hours once it reaches thirty minutes', () => {
    expect(otBlocks('18:30', '18:59')).toBe(0)
    expect(otBlocks('18:30', '19:00')).toBe(30)
    expect(otBlocks('18:30', '20:10')).toBe(90)
  })
})

describe('the simulated day', () => {
  it('is the same every time for the same person and day', () => {
    expect(simulate(p, '2026-11-20', plan, '2026-12-01', 600)).toEqual(simulate(p, '2026-11-20', plan, '2026-12-01', 600))
  })

  it('has nothing in the future, nor today before the shift starts', () => {
    expect(simulate(p, '2026-12-02', plan, '2026-12-01', 600)).toBeNull()
    expect(simulate(p, '2026-12-01', plan, '2026-12-01', clockToMin('08:00'))).toBeNull()
  })

  it('has a clock in and, once the shift is over, a clock out', () => {
    const late = simulate(p, '2026-12-01', plan, '2026-12-01', clockToMin('23:59'))!
    expect(late.in).toBeDefined()
    expect(late.out).toBeDefined()
    const mid = simulate(p, '2026-12-01', plan, '2026-12-01', clockToMin('14:00'))!
    expect(mid.in).toBeDefined()
    expect(mid.out).toBeUndefined()
    expect(mid.missingOut).toBe(false)
  })

  it('mostly arrives on time, with some lateness and some overtime over two months', () => {
    const days = eachDay('2026-10-01', '2026-11-30')
      .map((d) => simulate(person({ id: `x-${d}` }), d, plan, '2026-12-01', 0)!)
    const late = days.filter((d) => d.lateMin > 0).length
    const ot = days.filter((d) => d.otMin > 0).length
    expect(late).toBeGreaterThan(0)
    expect(late).toBeLessThan(days.length * 0.3)
    expect(ot).toBeGreaterThan(0)
    expect(ot).toBeLessThan(days.length * 0.25)
  })

  it('leaves overtime from the last seven days waiting for approval', () => {
    const recent = eachDay('2026-11-24', '2026-11-30')
      .map((d) => simulate(person({ id: `y-${d}` }), d, plan, '2026-12-01', 0)!)
      .filter((d) => d.otMin > 0)
    expect(recent.every((d) => d.otStatus === 'pending')).toBe(true)
  })
})

describe('what people and approvers changed', () => {
  const missing: AttendanceDay = {
    personId: p.id, date: '2026-11-28', place: 'pavilion-5', start: '10:00', end: '18:30', paidHours: 7.5,
    in: '09:55', located: true, lateMin: 0, otMin: 0, missingOut: true, notIn: false, restDay: false, source: 'simulated',
  }

  it('fills a missing clock out with the corrected time', () => {
    const fixed = merge(missing, { out: '18:40', fixedBy: 'kelly', fixedAt: '2026-12-01T10:00:00+08:00' }, plan, p, '2026-11-28', '2026-12-01', 600)!
    expect(fixed).toMatchObject({ out: '18:40', missingOut: false, source: 'fixed', fixedBy: 'kelly' })
  })

  it('takes an overtime decision over the simulated one', () => {
    const withOt = { ...missing, out: '19:45', missingOut: false, otMin: 60, otStatus: 'pending' as const }
    expect(merge(withOt, { otStatus: 'approved' }, plan, p, '2026-11-28', '2026-12-01', 600)!.otStatus).toBe('approved')
  })

  it("records today's clock in made in the app", () => {
    const day = merge(null, { in: '10:07', photo: 'data:image/jpeg;base64,x', located: true }, plan, p, '2026-12-01', '2026-12-01', clockToMin('10:08'))!
    expect(day).toMatchObject({ in: '10:07', lateMin: 7, source: 'app', notIn: false })
  })
})

describe('a month of attendance', () => {
  it('adds up overtime by the kind of day it fell on, approved only', () => {
    const day = (over: Partial<AttendanceDay>): AttendanceDay => ({
      personId: 'p1', date: '2026-11-02', place: 'pavilion-5', start: '10:00', end: '18:30', paidHours: 7.5,
      in: '10:00', out: '18:30', located: true, lateMin: 0, otMin: 0, missingOut: false, notIn: false,
      restDay: false, source: 'simulated', ...over,
    })
    const s = monthSummary([
      day({ otMin: 60, otStatus: 'approved' }),
      day({ otMin: 90, otStatus: 'approved', restDay: true }),
      day({ otMin: 30, otStatus: 'approved', holiday: 'Deepavali' }),
      day({ otMin: 60, otStatus: 'pending' }),
      day({ otMin: 60, otStatus: 'rejected', lateMin: 12 }),
    ])
    expect(s.ot).toEqual({ normal: 1, rest: 1.5, holiday: 0.5 })
    expect(s.otPendingMin).toBe(60)
    expect(s).toMatchObject({ worked: 5, late: 1, restDaysWorked: 1, holidaysWorked: 1 })
  })
})

describe('time at work on a day', () => {
  const day = (over: Partial<AttendanceDay>): AttendanceDay => ({
    personId: 'teokoknian', date: '2026-12-07', place: 'pavilion-5', start: '10:00', end: '18:30', paidHours: 7.5,
    located: true, lateMin: 0, otMin: 0, missingOut: false, notIn: false, restDay: false, source: 'simulated', ...over,
  })

  it('is the clock in to the clock out, less the shift break', () => {
    expect(workedMinutes(day({ in: '09:57', out: '18:35' }))).toBe(518 - 60)
  })

  it('runs to now while still in, and takes no break before five hours', () => {
    expect(workedMinutes(day({ in: '10:00' }), clockToMin('12:00'))).toBe(120)
    expect(workedMinutes(day({ in: '10:00' }), clockToMin('16:30'))).toBe(390 - 60)
  })

  it('is nothing without a clock in, and never below nothing', () => {
    expect(workedMinutes(day({}))).toBe(0)
    expect(workedMinutes(day({ in: '10:00' }), clockToMin('09:30'))).toBe(0)
  })
})
