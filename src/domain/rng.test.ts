import { describe, expect, it } from 'vitest'
import { between, hash, pick, rand } from './rng'

describe('keyed randomness', () => {
  it('gives the same number for the same key, every run', () => {
    expect(rand('a|2026-12-01')).toBe(rand('a|2026-12-01'))
    expect(hash('kellytew')).toBe(hash('kellytew'))
  })

  it('gives different numbers for different keys', () => {
    expect(rand('a|2026-12-01')).not.toBe(rand('a|2026-12-02'))
  })

  it('stays inside [0, 1) and spreads evenly enough to look random', () => {
    const values = Array.from({ length: 2000 }, (_, i) => rand(`k${i}`))
    expect(values.every((v) => v >= 0 && v < 1)).toBe(true)
    const low = values.filter((v) => v < 0.5).length
    expect(low).toBeGreaterThan(900)
    expect(low).toBeLessThan(1100)
  })

  it('picks whole numbers inclusively and items from a list', () => {
    const seen = new Set(Array.from({ length: 400 }, (_, i) => between(`b${i}`, 3, 5)))
    expect([...seen].sort()).toEqual([3, 4, 5])
    expect(['x', 'y']).toContain(pick('p', ['x', 'y']))
  })
})
