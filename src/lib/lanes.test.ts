import { describe, expect, it } from 'vitest'
import { layoutLanes } from './lanes'

describe('laying chips out on a week calendar', () => {
  it('puts a chip on the first lane where its days are free', () => {
    expect(layoutLanes([{ start: 0, end: 2 }, { start: 1, end: 1 }, { start: 3, end: 4 }])).toEqual([0, 1, 0])
  })

  it('places earlier and longer chips first, whatever order they come in', () => {
    expect(layoutLanes([{ start: 4, end: 4 }, { start: 0, end: 6 }, { start: 4, end: 5 }])).toEqual([2, 0, 1])
  })

  it('needs no lanes for no chips', () => {
    expect(layoutLanes([])).toEqual([])
  })
})
