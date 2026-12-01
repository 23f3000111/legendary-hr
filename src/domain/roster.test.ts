import { describe, expect, it } from 'vitest'
import { baseTown, cellFor, coverage, townSlots, weekIssues } from './roster'
import { seedPeople } from '../data/people'
import { holidayOn } from '../data/holidays'
import { eachDay, weekday } from './dates'
import { leave, person } from '../test/fixtures'
import type { RosterCell } from './types'

const people = seedPeople('2026-12-01')
const byId = (id: string) => people.find((p) => p.id === id)!
const assigned = (m: Map<string, unknown>) => [...m.values()].filter((v) => v !== 'rest')

describe('slots', () => {
  it('lists every shift place in the town, store by store', () => {
    const kl = townSlots('Kuala Lumpur', '2026-12-02', {})
    expect(kl).toHaveLength(11)
    expect(kl[0]).toEqual({ storeId: 'pavilion-5', shift: 'O', n: 0 })
    expect(kl[kl.length - 1]).toEqual({ storeId: 'bsas', shift: 'D', n: 0 })
    expect(townSlots('KLIA', '2026-12-02', {})).toHaveLength(4)
  })

  it('has no Sogo 118 before it opened on 18 November', () => {
    expect(townSlots('Kuala Lumpur', '2026-11-17', {}).some((s) => s.storeId === 'sogo-118')).toBe(false)
  })

  it('takes a different need from Settings', () => {
    expect(townSlots('Genting Highlands', '2026-12-02', { 'genting|O': 2 })).toHaveLength(3)
  })
})

describe('the generated roster', () => {
  it('fills all eleven Kuala Lumpur places on a normal Wednesday', () => {
    const base = baseTown('Kuala Lumpur', '2026-12-02', people, {})
    expect(assigned(base)).toHaveLength(11)
  })

  it('never puts anyone on their rest day', () => {
    for (const date of eachDay('2026-11-30', '2026-12-06')) {
      for (const [id, slot] of baseTown('Kuala Lumpur', date, people, {})) {
        if (byId(id).restDay === weekday(date)) expect(slot).toBe('rest')
      }
    }
  })

  it('keeps a person at the same counter all week unless covering', () => {
    const days = eachDay('2026-11-30', '2026-12-06').map((d) => baseTown('KLIA', d, people, {}))
    const slotsOf = (id: string) =>
      new Set(days.map((m) => m.get(id)).filter((s) => s && s !== 'rest').map((s) => JSON.stringify(s)))
    // KLIA has six people for four places: four keep one place, two cover.
    const steady = people.filter((p) => p.town === 'KLIA' && p.status === 'active' && slotsOf(p.id).size === 1)
    expect(steady.length).toBeGreaterThanOrEqual(4)
  })

  it('leaves one Genting shift uncovered on a rest day: two people, two shifts', () => {
    const tuesday = '2026-12-01'
    const base = baseTown('Genting Highlands', tuesday, people, {})
    expect(assigned(base)).toHaveLength(1)
  })

  it('rosters nobody before they join or after they leave', () => {
    expect(baseTown('Melaka', '2026-12-01', people, {}).has('nur-aina')).toBe(false)
    expect(baseTown('Kuala Lumpur', '2026-07-01', people, {}).has('jason-wong')).toBe(true)
    expect(baseTown('Kuala Lumpur', '2026-07-16', people, {}).has('jason-wong')).toBe(false)
  })

  it('comes out the same every time', () => {
    expect([...baseTown('Kuala Lumpur', '2026-12-02', people, {})]).toEqual([
      ...baseTown('Kuala Lumpur', '2026-12-02', people, {}),
    ])
  })
})

describe("a person's day", () => {
  const kwan = byId('leekwansern')
  const date = '2026-12-02'
  const base = baseTown('Kuala Lumpur', date, people, {})

  it('turns approved leave into a leave day, remembering the shift it emptied', () => {
    const l = leave({ personId: kwan.id, from: date, to: date })
    const cell = cellFor({ person: kwan, date, base, leave: l })
    expect(cell.kind).toBe('leave')
    if (cell.kind === 'leave') expect(cell.underlying).toEqual(base.get(kwan.id))
  })

  it('takes someone off a shift the moment they report sick, before the MC is checked', () => {
    const mc = leave({ personId: kwan.id, type: 'sick', from: date, to: date, status: 'pending' })
    const cell = cellFor({ person: kwan, date, base, pendingLeave: mc })
    expect(cell).toMatchObject({ kind: 'leave', type: 'sick', pending: true })
    const annual = leave({ personId: kwan.id, type: 'annual', from: date, to: date, status: 'pending' })
    expect(cellFor({ person: kwan, date, base, pendingLeave: annual })).toMatchObject({ kind: 'shift', pendingLeave: 'annual' })
  })

  it('lets an edit replace the generated shift', () => {
    const cell = cellFor({ person: kwan, date, base, edit: { kind: 'shift', storeId: 'trx', shift: 'C' } })
    expect(cell).toMatchObject({ kind: 'shift', storeId: 'trx', shift: 'C', edited: true })
  })

  it("marks a shift on the person's own rest day", () => {
    const tuesday = '2026-12-01' // Lee Kwan Sern rests on Tuesdays
    const cell = cellFor({
      person: kwan,
      date: tuesday,
      base: baseTown('Kuala Lumpur', tuesday, people, {}),
      edit: { kind: 'shift', storeId: 'bsas', shift: 'D' },
    })
    expect(cell).toMatchObject({ kind: 'shift', restDay: true })
  })

  it('gives head office the day off on a public holiday in its state, by name', () => {
    const siew = byId('siew-fang')
    const cell = cellFor({ person: siew, date: '2026-12-11', base: null, holiday: holidayOn('SGR', '2026-12-11', []) })
    expect(cell).toEqual({ kind: 'off', reason: 'holiday', holiday: "Sultan of Selangor's Birthday" })
    expect(cellFor({ person: siew, date: '2026-12-12', base: null })).toEqual({ kind: 'off', reason: 'weekend' })
    expect(cellFor({ person: siew, date: '2026-12-14', base: null }).kind).toBe('office')
  })

  it('is nothing before someone joins', () => {
    expect(cellFor({ person: byId('nur-aina'), date: '2026-12-01', base: new Map() }).kind).toBe('none')
  })
})

describe('coverage and issues', () => {
  const date = '2026-12-02'
  const base = baseTown('Kuala Lumpur', date, people, {})
  const kl = people.filter((p) => p.town === 'Kuala Lumpur' && p.role === 'promoter')
  const cells = (edits: Record<string, RosterCell> = {}) =>
    new Map(kl.map((p) => [p.id, edits[p.id] ?? cellFor({ person: p, date, base })]))

  it('counts everyone on each shift', () => {
    expect(coverage('Kuala Lumpur', date, cells(), {}).every((c) => c.short === 0)).toBe(true)
  })

  it('shows the gap left when someone is moved away', () => {
    const kwan = byId('leekwansern')
    const from = base.get(kwan.id)
    const moved = cellFor({ person: kwan, date, base, edit: { kind: 'rest' } })
    const cov = coverage('Kuala Lumpur', date, cells({ [kwan.id]: moved }), {})
    const gap = cov.find((c) => typeof from === 'object' && c.storeId === from.storeId && c.shift === from.shift)!
    expect(gap.short).toBe(1)
  })

  it('names the uncovered shifts across a week', () => {
    const week = eachDay('2026-11-30', '2026-12-06')
    const genting = people.filter((p) => p.town === 'Genting Highlands' && p.role === 'promoter')
    const byDay = new Map(
      week.map((d) => {
        const b = baseTown('Genting Highlands', d, people, {})
        return [d, new Map(genting.map((p) => [p.id, cellFor({ person: p, date: d, base: b })]))]
      }),
    )
    const issues = weekIssues('Genting Highlands', '2026-11-30', byDay, {})
    // Two people, one rest day each: two shifts a week with nobody.
    expect(issues.filter((i) => i.kind === 'uncovered')).toHaveLength(2)
  })

  it('flags someone working all seven days', () => {
    const p = person({ id: 'x', town: 'Genting Highlands', restDay: 2 })
    const week = eachDay('2026-11-30', '2026-12-06')
    const byDay = new Map(
      week.map((d) => [
        d,
        new Map<string, RosterCell>([[p.id, { kind: 'shift', storeId: 'genting', shift: 'O', edited: true }]]),
      ]),
    )
    const issues = weekIssues('Genting Highlands', '2026-11-30', byDay, {})
    expect(issues.some((i) => i.kind === 'seven-days' && i.personId === 'x')).toBe(true)
  })
})
