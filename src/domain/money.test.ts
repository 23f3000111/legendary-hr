import { describe, expect, it } from 'vitest'
import { ceilTo, compact, rm, rmWhole, round2 } from './money'

describe('rounding', () => {
  it('rounds to the sen', () => {
    expect(round2(61.538)).toBe(61.54)
    expect(round2(1.005)).toBe(1.01)
    expect(round2(-2.345)).toBe(-2.35)
  })

  it('rounds up to a step without tripping on floating point', () => {
    // 0.11 × 1800 is 198.00000000000003 in binary floating point.
    expect(ceilTo(0.11 * 1800, 1)).toBe(198)
    expect(ceilTo(358.6, 1)).toBe(359)
    expect(ceilTo(34.125, 0.05)).toBe(34.15)
    expect(ceilTo(10.666, 0.05)).toBe(10.7)
    expect(ceilTo(110, 0.05)).toBe(110)
  })
})

describe('ringgit', () => {
  it('writes amounts the way a payslip does', () => {
    expect(rm(1234.5)).toBe('RM 1,234.50')
    expect(rm(0)).toBe('RM 0.00')
    expect(rm(-45)).toBe('−RM 45.00')
    expect(rmWhole(1234.5)).toBe('RM 1,235')
  })
})

describe('a large amount, short', () => {
  it('reads in thousands and millions, to the precision a headline needs', () => {
    expect(compact(640.4)).toBe('640')
    expect(compact(98_432)).toBe('98.4k')
    expect(compact(130_809.77)).toBe('131k')
    expect(compact(1_430_583.52)).toBe('1.43m')
    expect(compact(-2_500)).toBe('−2.5k')
  })
})
