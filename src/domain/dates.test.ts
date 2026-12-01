import { describe, expect, it } from 'vitest'
import {
  addDays,
  addMonths,
  addMonthsTo,
  ageOn,
  clockToMin,
  completedMonths,
  completedYears,
  daysBetween,
  eachDay,
  formatClock,
  formatDate,
  formatDay,
  formatMonth,
  formatStamp,
  lastDayOf,
  minToClock,
  monthDays,
  monthIndex,
  monthOf,
  nowMinutesMY,
  stamp,
  todayMY,
  weekday,
  weekStart,
} from './dates'

describe('Malaysia time', () => {
  it('reads today in Malaysia, not on the developer machine clock', () => {
    // 17:30 UTC on 30 Nov is 01:30 on 1 Dec in Kuala Lumpur.
    expect(todayMY(new Date('2026-11-30T17:30:00Z'))).toBe('2026-12-01')
    expect(todayMY(new Date('2026-11-30T15:59:00Z'))).toBe('2026-11-30')
  })

  it('gives minutes since midnight in Malaysia', () => {
    expect(nowMinutesMY(new Date('2026-12-01T01:57:00Z'))).toBe(9 * 60 + 57)
  })
})

describe('calendar arithmetic', () => {
  it('adds days across months and years', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
  })

  it('counts days between two dates', () => {
    expect(daysBetween('2026-12-01', '2026-12-08')).toBe(7)
    expect(daysBetween('2026-12-08', '2026-12-01')).toBe(-7)
  })

  it('knows the weekday and the Monday a week starts on', () => {
    expect(weekday('2026-12-01')).toBe(2) // Tuesday
    expect(weekStart('2026-12-03')).toBe('2026-11-30')
    expect(weekStart('2026-12-06')).toBe('2026-11-30') // Sunday ends the week
    expect(weekStart('2026-11-30')).toBe('2026-11-30')
  })

  it('lists each day of a range, inclusive', () => {
    expect(eachDay('2026-11-29', '2026-12-02')).toEqual([
      '2026-11-29',
      '2026-11-30',
      '2026-12-01',
      '2026-12-02',
    ])
    expect(eachDay('2026-12-02', '2026-12-01')).toEqual([])
  })

  it('moves a date by whole months, keeping the day where the month allows', () => {
    expect(addMonthsTo('2026-08-17', 3)).toBe('2026-11-17')
    expect(addMonthsTo('2026-11-30', 3)).toBe('2027-02-28')
    expect(addMonthsTo('2027-01-31', 1)).toBe('2027-02-28')
  })

  it('works in months', () => {
    expect(monthOf('2026-12-01')).toBe('2026-12')
    expect(addMonths('2026-11', 2)).toBe('2027-01')
    expect(addMonths('2026-01', -1)).toBe('2025-12')
    expect(monthIndex('2026-11')).toBe(11)
    expect(lastDayOf('2026-02')).toBe('2026-02-28')
    expect(lastDayOf('2028-02')).toBe('2028-02-29')
    expect(monthDays('2026-11')).toHaveLength(30)
  })

  it('counts completed years and months of service', () => {
    expect(completedYears('2024-06-01', '2026-01-01')).toBe(1)
    expect(completedYears('2024-01-01', '2026-01-01')).toBe(2)
    expect(completedMonths('2026-09-15', '2026-12-31')).toBe(3)
    expect(completedMonths('2026-01-01', '2026-12-31')).toBe(11)
    expect(completedMonths('2026-01-01', '2027-01-01')).toBe(12)
    expect(ageOn('1966-12-02', '2026-12-01')).toBe(59)
    expect(ageOn('1966-12-01', '2026-12-01')).toBe(60)
  })
})

describe('clocks', () => {
  it('turns clock times into minutes and back', () => {
    expect(clockToMin('09:57')).toBe(597)
    expect(minToClock(597)).toBe('09:57')
    expect(minToClock(23 * 60 + 5)).toBe('23:05')
  })

  it('stamps a Malaysia date and time', () => {
    expect(stamp('2026-12-01', '09:57')).toBe('2026-12-01T09:57:00+08:00')
  })
})

describe('how dates read', () => {
  it('formats the way the CRM does', () => {
    expect(formatDate('2026-12-01')).toBe('1 Dec 2026')
    expect(formatDay('2026-12-01')).toBe('Tue 1 Dec')
    expect(formatMonth('2026-11')).toBe('November 2026')
  })

  it('reads clock times on a 12 hour clock', () => {
    expect(formatClock('09:57')).toBe('9:57 am')
    expect(formatClock('13:05')).toBe('1:05 pm')
    expect(formatClock('00:15')).toBe('12:15 am')
    expect(formatClock('12:00')).toBe('12:00 pm')
  })

  it('reads a stamp as a date and a time', () => {
    expect(formatStamp('2026-12-01T09:57:00+08:00')).toBe('1 Dec 2026, 9:57 am')
  })
})
