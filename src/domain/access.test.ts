import { describe, expect, it } from 'vitest'
import { approverFor, can, canApprove, canSeePayOf } from './access'
import { seedPeople } from '../data/people'

const people = seedPeople('2026-12-01')
const by = (id: string) => people.find((p) => p.id === id)!
const nobodyAway = () => false
const kellyAway = (id: string) => id === 'kelly'

describe('who approves', () => {
  it('sends promoters, the warehouse and Finance to Kelly', () => {
    for (const id of ['leekwansern', 'an', 'siew-fang']) {
      expect(approverFor(by(id), people, nobodyAway, '2026-12-01')?.id).toBe('kelly')
    }
  })

  it('sends them to Davy while Kelly is away', () => {
    expect(approverFor(by('leekwansern'), people, kellyAway, '2026-12-01')?.id).toBe('davy')
  })

  it('sends Kelly and Chloe to Davy, and Davy to nobody', () => {
    expect(approverFor(by('kelly'), people, nobodyAway, '2026-12-01')?.id).toBe('davy')
    expect(approverFor(by('chloe'), people, nobodyAway, '2026-12-01')?.id).toBe('davy')
    expect(approverFor(by('davy'), people, nobodyAway, '2026-12-01')).toBeNull()
  })

  it('never lets anyone approve their own request', () => {
    expect(canApprove(by('kelly'), by('kelly'), people, nobodyAway, '2026-12-01')).toBe(false)
    expect(canApprove(by('davy'), by('davy'), people, nobodyAway, '2026-12-01')).toBe(false)
  })

  it('lets Kelly approve a promoter and Davy approve anyone else', () => {
    expect(canApprove(by('kelly'), by('leekwansern'), people, nobodyAway, '2026-12-01')).toBe(true)
    expect(canApprove(by('davy'), by('leekwansern'), people, nobodyAway, '2026-12-01')).toBe(true)
    expect(canApprove(by('kelly'), by('chloe'), people, nobodyAway, '2026-12-01')).toBe(false)
    expect(canApprove(by('siew-fang'), by('leekwansern'), people, nobodyAway, '2026-12-01')).toBe(false)
  })

  it('lets the founder see and approve nothing', () => {
    expect(can('director').canEdit).toBe(false)
    expect(canApprove(by('vins'), by('leekwansern'), people, nobodyAway, '2026-12-01')).toBe(false)
  })
})

describe('who sees pay', () => {
  it("keeps pay from Kelly, except Kelly's own", () => {
    expect(canSeePayOf(by('kelly'), by('siew-fang'))).toBe(false)
    expect(canSeePayOf(by('kelly'), by('kelly'))).toBe(true)
  })

  it('shows pay to Finance, Chloe, Davy and Vins', () => {
    for (const id of ['siew-fang', 'chloe', 'davy', 'vins']) expect(canSeePayOf(by(id), by('leekwansern'))).toBe(true)
  })

  it('keeps pay from Imran and from promoters', () => {
    expect(canSeePayOf(by('imran'), by('leekwansern'))).toBe(false)
    expect(canSeePayOf(by('leekwansern'), by('tanjiwei'))).toBe(false)
  })
})
