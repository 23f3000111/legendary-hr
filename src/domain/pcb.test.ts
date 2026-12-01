import { describe, expect, it } from 'vitest'
import { pcb, pcbCategory } from './pcb'

const jan = { month: 1, category: 1 as const, children: 0, ytdTaxable: 0, ytdEpf: 0, ytdPcb: 0 }

describe('PCB, LHDN computerised calculation', () => {
  it('takes nothing from RM3,000 a month, single, thanks to the rebate', () => {
    expect(pcb({ ...jan, taxable: 3000, epf: 330 })).toBe(0)
  })

  it('takes RM110 from RM5,000 a month, single, in January', () => {
    expect(pcb({ ...jan, taxable: 5000, epf: 550 })).toBe(110)
  })

  it('gives the RM4,000 spouse relief in Category 2', () => {
    expect(pcb({ ...jan, category: 2, taxable: 5000, epf: 550 })).toBe(90)
  })

  it('gives RM2,000 for each child', () => {
    expect(pcb({ ...jan, children: 2, taxable: 5000, epf: 550 })).toBe(90)
  })

  it('rounds up to 5 sen', () => {
    // (12,600 × 3% − 250) ÷ 12 = 10.666…
    expect(pcb({ ...jan, taxable: 3800, epf: 418 })).toBe(10.7)
  })

  it('deducts nothing when the month works out under RM10', () => {
    // (11,400 × 3% − 250) ÷ 12 = 7.67
    expect(pcb({ ...jan, taxable: 3700, epf: 407 })).toBe(0)
  })

  it('lands December on the same amount once the year to date and the EPF relief cap are counted', () => {
    expect(
      pcb({ month: 12, category: 1, children: 0, taxable: 5000, epf: 550, ytdTaxable: 55000, ytdEpf: 6050, ytdPcb: 1210 }),
    ).toBe(110)
  })

  it('never goes negative when more was deducted earlier than the year needs', () => {
    expect(
      pcb({ month: 12, category: 1, children: 0, taxable: 3000, epf: 330, ytdTaxable: 33000, ytdEpf: 3630, ytdPcb: 500 }),
    ).toBe(0)
  })
})

describe('PCB categories', () => {
  it('reads the category from marital status and a working spouse', () => {
    expect(pcbCategory({ marital: 'single', spouseWorking: false })).toBe(1)
    expect(pcbCategory({ marital: 'married', spouseWorking: false })).toBe(2)
    expect(pcbCategory({ marital: 'married', spouseWorking: true })).toBe(3)
  })
})
