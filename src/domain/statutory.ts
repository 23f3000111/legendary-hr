/**
 * Statutory contributions for a Malaysian citizen, as the tables have stood
 * since October 2024 (SOCSO and EIS ceiling RM6,000).
 *
 * EPF (KWSP, Third Schedule of the EPF Act 1991)
 *   Wages up to RM5,000 are banded in RM20 steps and RM5,000.01 to RM20,000
 *   in RM100 steps. Each band pays the rate on its upper limit, rounded up to
 *   the next ringgit (KWSP's example: RM3,250 pays RM359 and RM424). Above
 *   RM20,000 the rate applies to the exact wage, rounded up.
 *   Employee 11%. Employer 13% on wages up to RM5,000, 12% above.
 *   Aged 60 and over: employee nothing, employer 4%.
 *
 * SOCSO (PERKESO, First Category: employment injury and invalidity)
 *   RM100 bands; the contribution is the rate on the band's midpoint,
 *   rounded up to 5 sen. Employer 1.75%, employee 0.5%. Wages above RM6,000
 *   pay as the RM5,900.01 to RM6,000 band: RM104.15 and RM29.75.
 *   From 60 the Second Category: employment injury only, employer 1.25%.
 *
 * EIS (Employment Insurance System)
 *   0.2% each on the same banding and ceiling, for employees under 60.
 *
 * HRDF (HRD Corp) levy: 1% of monthly wages, employer only.
 *
 * Bands below RM1,000 are finer in the real SOCSO table; nobody at Legendary
 * earns under the RM1,700 minimum wage, so RM100 bands are used throughout.
 */
import { ceilTo, round2 } from './money'

export const SOCSO_CEILING = 6000

export interface Shares {
  ee: number
  er: number
}

const EPF_EXACT_ABOVE = 20_000

/** The upper limit of the EPF band `wage` falls in. */
function epfBandTop(wage: number): number {
  if (wage > EPF_EXACT_ABOVE) return wage
  const step = wage <= 5000 ? 20 : 100
  return ceilTo(wage / step, 1) * step
}

export function epf(wage: number, age: number): Shares {
  if (wage <= 10) return { ee: 0, er: 0 }
  const top = epfBandTop(wage)
  if (age >= 60) return { ee: 0, er: ceilTo(top * 0.04, 1) }
  return {
    ee: ceilTo(top * 0.11, 1),
    er: ceilTo(top * (wage <= 5000 ? 0.13 : 0.12), 1),
  }
}

/** The midpoint of the RM100 band `wage` falls in, held at the ceiling's band. */
function bandMidpoint(wage: number): number {
  const top = Math.min(ceilTo(wage / 100, 1) * 100, SOCSO_CEILING)
  return top - 50
}

export function socso(wage: number, age: number): Shares {
  if (wage <= 0) return { ee: 0, er: 0 }
  const mid = bandMidpoint(wage)
  if (age >= 60) return { ee: 0, er: ceilTo(mid * 0.0125, 0.05) }
  return { ee: ceilTo(mid * 0.005, 0.05), er: ceilTo(mid * 0.0175, 0.05) }
}

export function eis(wage: number, age: number): Shares {
  if (wage <= 0 || age >= 60) return { ee: 0, er: 0 }
  const share = ceilTo(bandMidpoint(wage) * 0.002, 0.05)
  return { ee: share, er: share }
}

export const hrdf = (wage: number): number => (wage <= 0 ? 0 : round2(wage * 0.01))

/** Statutory payments for a month are due by the 15th of the next. */
export const STATUTORY_DUE_DAY = 15
