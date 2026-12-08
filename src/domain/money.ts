/**
 * Ringgit. Amounts are numbers of ringgit with sen as decimals, rounded to
 * the sen at every step a payslip shows, so the sum of the lines is the total.
 */

const EPS = 1e-9

/** To the sen, halves away from zero (1.005 → 1.01). */
export function round2(n: number): number {
  const sign = n < 0 ? -1 : 1
  return (sign * Math.round(Math.abs(n) * 100 + EPS)) / 100
}

/**
 * Up to the next multiple of `step`. Contribution tables round up, and
 * binary floating point turns 0.11 × 1800 into 198.00000000000003, so the
 * value is first settled to a hundredth of a sen.
 */
export function ceilTo(n: number, step: number): number {
  const settled = Math.round(n * 10_000) / 10_000
  const units = Math.ceil(settled / step - EPS)
  return Math.round(units * step * 100) / 100
}

const withSen = new Intl.NumberFormat('en-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const whole = new Intl.NumberFormat('en-MY', { maximumFractionDigits: 0 })

/** `RM 1,234.50`. Negative amounts carry a true minus sign. */
export const rm = (n: number): string =>
  `${n < 0 ? '−' : ''}RM ${withSen.format(Math.abs(round2(n)))}`

/** `RM 1,235` */
export const rmWhole = (n: number): string =>
  `${n < 0 ? '−' : ''}RM ${whole.format(Math.abs(Math.round(n)))}`

/** A plain figure for a table cell: `1,234.50`. */
export const figure = (n: number): string => withSen.format(round2(n))

export const sum = (values: number[]): number => round2(values.reduce((a, b) => a + b, 0))

/** A large amount, short, for a headline figure: `98.4k`, `1.43m`, `640`. */
export const compact = (n: number): string => {
  const a = Math.abs(n)
  const sign = n < 0 ? '−' : ''
  if (a >= 1_000_000) return `${sign}${(a / 1_000_000).toFixed(2)}m`
  if (a >= 100_000) return `${sign}${Math.round(a / 1000)}k`
  if (a >= 1000) return `${sign}${(a / 1000).toFixed(1)}k`
  return `${sign}${Math.round(a)}`
}
