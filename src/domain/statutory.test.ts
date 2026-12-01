import { describe, expect, it } from 'vitest'
import { eis, epf, hrdf, socso } from './statutory'

describe('EPF, Third Schedule', () => {
  it('works on the RM20 band up to RM5,000, rounded up to the ringgit', () => {
    // KWSP's own example: wages of RM3,250.
    expect(epf(3250, 30)).toEqual({ ee: 359, er: 424 })
    expect(epf(5000, 30)).toEqual({ ee: 550, er: 650 })
  })

  it('does not round RM198 up to RM199 because of floating point', () => {
    expect(epf(1800, 30)).toEqual({ ee: 198, er: 234 })
  })

  it('moves to RM100 bands and the 12% employer rate above RM5,000', () => {
    expect(epf(5050, 30)).toEqual({ ee: 561, er: 612 })
  })

  it('uses the exact wage above RM20,000', () => {
    expect(epf(25000, 30)).toEqual({ ee: 2750, er: 3000 })
  })

  it('takes nothing from someone aged 60 and over, and 4% from the employer', () => {
    expect(epf(3000, 61)).toEqual({ ee: 0, er: 120 })
  })

  it('is nothing on nothing', () => {
    expect(epf(0, 30)).toEqual({ ee: 0, er: 0 })
  })
})

describe('SOCSO, First Category', () => {
  it('works on the RM100 band midpoint, rounded up to 5 sen', () => {
    expect(socso(3000, 30)).toEqual({ ee: 14.75, er: 51.65 })
    expect(socso(1950, 30)).toEqual({ ee: 9.75, er: 34.15 })
  })

  it('stops at the RM6,000 ceiling', () => {
    expect(socso(5950, 30)).toEqual({ ee: 29.75, er: 104.15 })
    expect(socso(8000, 30)).toEqual({ ee: 29.75, er: 104.15 })
  })

  it('moves to the Second Category at 60: employer only, 1.25%', () => {
    expect(socso(3000, 61)).toEqual({ ee: 0, er: 36.9 })
  })
})

describe('EIS', () => {
  it('is 0.2% each of the band midpoint, up to the ceiling', () => {
    expect(eis(3000, 30)).toEqual({ ee: 5.9, er: 5.9 })
    expect(eis(9000, 30)).toEqual({ ee: 11.9, er: 11.9 })
  })

  it('stops at 60', () => {
    expect(eis(3000, 60)).toEqual({ ee: 0, er: 0 })
  })
})

describe('HRDF', () => {
  it('is 1% of wages, to the sen', () => {
    expect(hrdf(2450)).toBe(24.5)
    expect(hrdf(1833.33)).toBe(18.33)
  })
})
