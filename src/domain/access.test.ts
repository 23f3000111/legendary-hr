import { describe, expect, it } from 'vitest'
import { approverFor, can, canApprove, canSeePayOf } from './access'
import { seedPeople } from '../data/people'

const people = seedPeople('2026-12-01')
const by = (id: string) => people.find((p) => p.id === id)!
const nobodyAway = () => false
const karenAway = (id: string) => id === 'karen'

describe('who approves', () => {
  it('sends promoters, the warehouse and Finance to Karen', () => {
    for (const id of ['ryanteo', 'ravi', 'serene']) {
      expect(approverFor(by(id), people, nobodyAway, '2026-12-01')?.id).toBe('karen')
    }
  })

  it('sends them to Daniel while Karen is away', () => {
    expect(approverFor(by('ryanteo'), people, karenAway, '2026-12-01')?.id).toBe('daniel')
  })

  it('sends Karen and Clara to Daniel, and Daniel to nobody', () => {
    expect(approverFor(by('karen'), people, nobodyAway, '2026-12-01')?.id).toBe('daniel')
    expect(approverFor(by('clara'), people, nobodyAway, '2026-12-01')?.id).toBe('daniel')
    expect(approverFor(by('daniel'), people, nobodyAway, '2026-12-01')).toBeNull()
  })

  it('never lets anyone approve their own request', () => {
    expect(canApprove(by('karen'), by('karen'), people, nobodyAway, '2026-12-01')).toBe(false)
    expect(canApprove(by('daniel'), by('daniel'), people, nobodyAway, '2026-12-01')).toBe(false)
  })

  it('lets Karen approve a promoter and Daniel approve anyone else', () => {
    expect(canApprove(by('karen'), by('ryanteo'), people, nobodyAway, '2026-12-01')).toBe(true)
    expect(canApprove(by('daniel'), by('ryanteo'), people, nobodyAway, '2026-12-01')).toBe(true)
    expect(canApprove(by('karen'), by('clara'), people, nobodyAway, '2026-12-01')).toBe(false)
    expect(canApprove(by('serene'), by('ryanteo'), people, nobodyAway, '2026-12-01')).toBe(false)
  })

  it('lets the founder see and approve nothing', () => {
    expect(can('director').canEdit).toBe(false)
    expect(canApprove(by('victor'), by('ryanteo'), people, nobodyAway, '2026-12-01')).toBe(false)
  })
})

describe('who sees pay', () => {
  it("keeps pay from Karen, except Karen's own", () => {
    expect(canSeePayOf(by('karen'), by('serene'))).toBe(false)
    expect(canSeePayOf(by('karen'), by('karen'))).toBe(true)
  })

  it('shows pay to Finance, Clara, Daniel and Victor', () => {
    for (const id of ['serene', 'clara', 'daniel', 'victor']) expect(canSeePayOf(by(id), by('ryanteo'))).toBe(true)
  })

  it('keeps pay from Ian and from promoters', () => {
    expect(canSeePayOf(by('ian'), by('ryanteo'))).toBe(false)
    expect(canSeePayOf(by('ryanteo'), by('haziqazman'))).toBe(false)
  })
})
