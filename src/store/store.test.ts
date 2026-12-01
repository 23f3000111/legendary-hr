import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { makeSample } from '../data/seed'
import { balancesOf, cellOf, dayOf, otForRun, pendingFor, runLines, type Ctx } from './selectors'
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
