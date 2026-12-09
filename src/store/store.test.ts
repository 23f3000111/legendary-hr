import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { makeSample } from '../data/seed'
import { balancesOf, cellOf, dayOf, otForRun, pendingFor, planOf, runLines, townDay, townTeam, type Ctx } from './selectors'
import { storesInTown } from '../data/stores'
import { useData } from './useData'
import { useAuth } from './useAuth'
import { monthSummary } from '../domain/attendance'
import { monthDays } from '../domain/dates'

const ctx = (viewerId: string | null = 'davy'): Ctx => ({ today: '2026-12-01', nowMin: 600, viewerId })

describe('selectors over the sample', () => {
  const s = makeSample('2026-12-01')

  it('gives Kelly leave, overtime and missing clock outs to decide', () => {
    const p = pendingFor(s, 'kelly', ctx('kelly'))
    expect(p.leave.length).toBeGreaterThan(0)
    expect(p.overtime.length).toBeGreaterThan(0)
    expect(p.fixes.length).toBeGreaterThan(0)
  })

  it("puts November's pay run in front of Davy", () => {
    expect(pendingFor(s, 'davy', ctx()).runs.map((r) => r.month)).toContain('2026-11')
  })

  it('reads a submitted run from its snapshot and an open run live', () => {
    expect(runLines(s, '2026-11', ctx())).toBe(s.runs.find((r) => r.month === '2026-11')!.lines)
    const dec = runLines(s, '2026-12', ctx())
    expect(dec.length).toBeGreaterThan(30)
    expect(dec.every((l) => l.month === '2026-12')).toBe(true)
  })

  it("pays November's approved overtime in December", () => {
    const id = 'leekwansern'
    const nov = monthSummary(monthDays('2026-11').map((d) => dayOf(s, id, d, ctx())).filter((d) => d !== null))
    expect(otForRun(s, id, '2026-12', ctx()).ot).toEqual(nov.ot)
  })

  it("does not simulate today's clock in for the person signed in", () => {
    const tanjiwei = cellOf(s, 'tanjiwei', '2026-12-01')
    if (tanjiwei.kind === 'shift') {
      expect(dayOf(s, 'tanjiwei', '2026-12-01', { ...ctx('tanjiwei'), nowMin: 23 * 60 })?.in).toBeUndefined()
    }
  })

  it('has a balance for every type that keeps one', () => {
    const b = balancesOf(s, 'leekwansern', 2026, '2026-12-01')
    expect(b.map((x) => x.type)).toEqual(['annual', 'sick', 'hospital', 'replacement'])
  })
})

describe('actions', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-01T02:00:00Z')) // 10:00 in Kuala Lumpur
    useData.getState().resetSample('2026-12-01')
  })
  afterEach(() => vi.useRealTimers())

  const as = (id: string) => useAuth.setState({ userId: id })

  it('moves approved leave from pending to taken, with one line in the log', () => {
    as('kelly')
    const s = useData.getState()
    const req = s.leave.find((l) => l.status === 'pending' && pendingFor(s, 'kelly', ctx('kelly')).leave.includes(l))!
    const before = balancesOf(s, req.personId, 2026, '2026-12-01').find((b) => b.type === req.type)
    const lines = s.activity.length
    expect(useData.getState().decideLeave(req.id, true, '')).toEqual({ ok: true })
    const after = useData.getState()
    expect(after.leave.find((l) => l.id === req.id)!.status).toBe('approved')
    expect(after.activity.length).toBe(lines + 1)
    if (before) {
      const b2 = balancesOf(after, req.personId, 2026, '2026-12-01').find((b) => b.type === req.type)!
      expect(b2.pending).toBe(before.pending - req.days)
      expect(b2.taken).toBe(before.taken + req.days)
    }
  })

  it('refuses a promoter who tries to approve the pay run, and changes nothing', () => {
    as('leekwansern')
    const before = useData.getState().runs
    expect(useData.getState().approveRun('2026-11').ok).toBe(false)
    expect(useData.getState().runs).toBe(before)
  })

  it('runs November through to paid: back to Finance, submitted, approved, paid', () => {
    as('davy')
    expect(useData.getState().returnRun('2026-11', 'Check the KLIA overtime').ok).toBe(true)
    expect(useData.getState().runs.find((r) => r.month === '2026-11')!.status).toBe('open')
    as('siew-fang')
    expect(useData.getState().submitRun('2026-11').ok).toBe(true)
    const submitted = useData.getState().runs.find((r) => r.month === '2026-11')!
    expect(submitted.status).toBe('submitted')
    expect(submitted.lines.length).toBeGreaterThan(30)
    as('davy')
    expect(useData.getState().approveRun('2026-11').ok).toBe(true)
    as('siew-fang')
    expect(useData.getState().markPaid('2026-11').ok).toBe(true)
    const s = useData.getState()
    expect(s.runs.find((r) => r.month === '2026-11')!.status).toBe('paid')
    expect(s.claims.filter((c) => c.paidMonth === '2026-11').every((c) => c.status === 'paid')).toBe(true)
  })

  it('will not submit December before the month is over', () => {
    as('siew-fang')
    expect(useData.getState().submitRun('2026-12').ok).toBe(false)
  })

  it('records a clock in for the person signed in, and only them', () => {
    const s0 = useData.getState()
    const onShift = s0.people.find((p) => p.role === 'promoter' && cellOf(s0, p.id, '2026-12-01').kind === 'shift')!
    as(onShift.id)
    expect(useData.getState().clockIn().ok).toBe(true)
    const s = useData.getState()
    expect(s.attendance[`${onShift.id}|2026-12-01`]?.in).toBe('10:00')
    expect(Object.keys(s.attendance).filter((k) => k.endsWith('2026-12-01'))).toEqual([`${onShift.id}|2026-12-01`])
  })

  it('lets Kelly move someone and records it', () => {
    as('kelly')
    expect(useData.getState().setCell('leekwansern', '2026-12-03', { kind: 'rest' }).ok).toBe(true)
    expect(cellOf(useData.getState(), 'leekwansern', '2026-12-03').kind).toBe('rest')
  })

  it("keeps Kelly from changing the roster's history before today", () => {
    as('kelly')
    expect(useData.getState().setCell('leekwansern', '2026-11-20', { kind: 'rest' }).ok).toBe(false)
  })
})

describe('changes asked for on 9 December', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-01T02:00:00Z')) // 10:00 in Kuala Lumpur
    useData.getState().resetSample('2026-12-01')
  })
  afterEach(() => vi.useRealTimers())

  const as = (id: string) => useAuth.setState({ userId: id })

  it('takes a promoter off the roster for a day, and puts them back', () => {
    as('kelly')
    expect(useData.getState().setCell('leekwansern', '2026-12-03', { kind: 'off' }).ok).toBe(true)
    expect(cellOf(useData.getState(), 'leekwansern', '2026-12-03')).toMatchObject({ kind: 'off', reason: 'removed' })
    expect(planOf(useData.getState(), 'leekwansern', '2026-12-03')).toBeNull()
    expect(useData.getState().setCell('leekwansern', '2026-12-03', null).ok).toBe(true)
    expect(cellOf(useData.getState(), 'leekwansern', '2026-12-03').kind).not.toBe('off')
  })

  it("counts a promoter lent to another town on that town's roster, and not at home", () => {
    as('kelly')
    const store = storesInTown('KLIA', '2026-12-03')[0]
    const shift = store.shifts[0].code
    expect(useData.getState().setCell('leekwansern', '2026-12-03', { kind: 'shift', storeId: store.id, shift }).ok).toBe(true)
    const s = useData.getState()
    expect(townDay(s, 'KLIA', '2026-12-03').coverage.find((c) => c.storeId === store.id && c.shift === shift)!.people).toContain('leekwansern')
    expect(townTeam(s, 'KLIA', '2026-11-30').map((p) => p.id)).toContain('leekwansern')
    expect(townDay(s, 'Kuala Lumpur', '2026-12-03').coverage.some((c) => c.people.includes('leekwansern'))).toBe(false)
  })

  it('moves a leave request to new dates and counts its days again', () => {
    as('leekwansern')
    expect(useData.getState().applyLeave({ type: 'annual', from: '2026-12-16', to: '2026-12-17', reason: 'Family' }).ok).toBe(true)
    const req = useData.getState().leave.find((l) => l.personId === 'leekwansern' && l.from === '2026-12-16')!
    expect(req.days).toBe(2)
    expect(useData.getState().changeLeaveDates(req.id, '2026-12-16', '2026-12-18').ok).toBe(true)
    const moved = useData.getState().leave.find((l) => l.id === req.id)!
    expect([moved.from, moved.to, moved.days]).toEqual(['2026-12-16', '2026-12-18', 3])
  })

  it('will not move leave onto days other leave already holds, or leave that has started', () => {
    as('leekwansern')
    useData.getState().applyLeave({ type: 'annual', from: '2026-12-16', to: '2026-12-16', reason: 'A' })
    useData.getState().applyLeave({ type: 'annual', from: '2026-12-18', to: '2026-12-18', reason: 'B' })
    const a = useData.getState().leave.find((l) => l.personId === 'leekwansern' && l.from === '2026-12-16')!
    expect(useData.getState().changeLeaveDates(a.id, '2026-12-16', '2026-12-18').ok).toBe(false)
    const started = useData.getState().leave.find((l) => l.status === 'approved' && l.from <= '2026-12-01' && l.to >= '2026-12-01')
    if (started) {
      as('chloe')
      expect(useData.getState().changeLeaveDates(started.id, '2026-12-20', '2026-12-21').ok).toBe(false)
    }
  })

  it('changes the last day of someone leaving, and cancels the leaving', () => {
    as('chloe')
    expect(useData.getState().startJourney('leekwansern', 'leaving', '2027-01-15').ok).toBe(true)
    expect(useData.getState().changeLastDay('leekwansern', '2027-01-31').ok).toBe(true)
    let s = useData.getState()
    expect(s.people.find((p) => p.id === 'leekwansern')!.leftOn).toBe('2027-01-31')
    expect(s.journeys.find((j) => j.personId === 'leekwansern' && j.kind === 'leaving' && !j.closedAt)!.dueOn).toBe('2027-01-31')
    expect(useData.getState().cancelLeaving('leekwansern').ok).toBe(true)
    s = useData.getState()
    expect(s.people.find((p) => p.id === 'leekwansern')!.leftOn).toBeUndefined()
    expect(s.journeys.some((j) => j.personId === 'leekwansern' && j.kind === 'leaving' && !j.closedAt)).toBe(false)
  })

  it('lets only HR change or cancel a leaving', () => {
    as('chloe')
    useData.getState().startJourney('leekwansern', 'leaving', '2027-01-15')
    as('leekwansern')
    expect(useData.getState().cancelLeaving('leekwansern').ok).toBe(false)
    expect(useData.getState().changeLastDay('leekwansern', '2027-02-01').ok).toBe(false)
  })
})
