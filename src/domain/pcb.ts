/**
 * PCB (monthly tax deduction) by LHDN's computerised calculation method, for
 * a resident employee's normal remuneration:
 *
 *   PCB = [ (P − M) × R + B − (Z + X) ] ÷ (n + 1)
 *
 *   P  chargeable income for the year, projected:
 *      ∑(Y − K) + (Y1 − K1) + (Y2 − K2) × n − (D + S + QC)
 *   Y  taxable pay in earlier months, K their EPF (relief capped at RM4,000)
 *   Y1 this month's taxable pay, K1 its EPF; Y2 = Y1 for each month to come,
 *   K2 the EPF relief left spread over them, never more than K1
 *   n  months left after this one
 *   D  RM9,000 individual relief; S RM4,000 spouse relief (Category 2);
 *      QC RM2,000 for each child
 *   M, R, B  from the band P falls in (YA2023 onward rates, rebate in B)
 *   Z  zakat (none here); X  PCB already deducted this year
 *
 * The result is rounded up to 5 sen, and nothing is deducted under RM10.
 */
import { ceilTo } from './money'

export interface PcbInput {
  /** 1 for January to 12 for December. */
  month: number
  category: 1 | 2 | 3
  children: number
  /** Y1 */
  taxable: number
  /** K1 */
  epf: number
  /** ∑Y */
  ytdTaxable: number
  /** ∑K, before the cap */
  ytdEpf: number
  /** X */
  ytdPcb: number
}

const EPF_RELIEF_CAP = 4000
const INDIVIDUAL = 9000
const SPOUSE = 4000
const PER_CHILD = 2000

/** [M, R, B for Categories 1 and 3, B for Category 2] */
const BANDS: [number, number, number, number][] = [
  [5_000, 0.01, -400, -800],
  [20_000, 0.03, -250, -650],
  [35_000, 0.06, 600, 600],
  [50_000, 0.11, 1_500, 1_500],
  [70_000, 0.19, 3_700, 3_700],
  [100_000, 0.25, 9_400, 9_400],
  [400_000, 0.26, 84_400, 84_400],
  [600_000, 0.28, 136_400, 136_400],
  [2_000_000, 0.3, 528_400, 528_400],
]

export function pcbCategory(p: { marital: 'single' | 'married'; spouseWorking: boolean }): 1 | 2 | 3 {
  if (p.marital === 'single') return 1
  return p.spouseWorking ? 3 : 2
}

export function pcb(i: PcbInput): number {
  const n = 12 - i.month
  const K = Math.min(i.ytdEpf, EPF_RELIEF_CAP)
  const K1 = Math.min(i.epf, EPF_RELIEF_CAP - K)
  const K2 = n > 0 ? Math.min(K1, Math.max(0, (EPF_RELIEF_CAP - K - K1) / n)) : 0
  const relief = INDIVIDUAL + (i.category === 2 ? SPOUSE : 0) + PER_CHILD * i.children

  const P = i.ytdTaxable - K + (i.taxable - K1) + (i.taxable - K2) * n - relief
  if (P <= BANDS[0][0]) return 0

  let band = BANDS[0]
  for (const b of BANDS) if (P > b[0]) band = b
  const [M, R, B13, B2] = band
  const B = i.category === 2 ? B2 : B13

  const monthly = ((P - M) * R + B - i.ytdPcb) / (n + 1)
  if (monthly <= 0) return 0
  const rounded = ceilTo(monthly, 0.05)
  return rounded < 10 ? 0 : rounded
}
