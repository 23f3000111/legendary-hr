import { describe, expect, it } from 'vitest'

describe('toolchain', () => {
  it('runs TypeScript tests with the storage stand-in', () => {
    localStorage.setItem('k', 'v')
    expect(localStorage.getItem('k')).toBe('v')
  })
})
