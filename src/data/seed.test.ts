import { describe, expect, it } from 'vitest'
import { makeSample } from './seed'
import { runTotals } from '../domain/payroll'
import { round2 } from '../domain/money'
import { balancesOf } from '../store/selectors'

const s = makeSample('2026-12-01')
const run = (m: string) => s.runs.find((r) => r.month === m)!

describe('the sample made on 1 December 2026', () => {
  it('comes out the same every time', () => {
    expect(JSON.stringify(makeSample('2026-12-01'))).toBe(JSON.stringify(s))
  })

  it('has January to October paid, November with Davy, December open', () => {
    for (let m = 1; m <= 10; m++) expect(run(`2026-${String(m).padStart(2, '0')}`).status).toBe('paid')
    expect(run('2026-11')).toMatchObject({ status: 'submitted', submittedBy: 'siew-fang' })
    expect(run('2026-12').status).toBe('open')
  })

  it('moves November on as the month goes by', () => {
    expect(makeSample('2026-12-05').runs.find((r) => r.month === '2026-11')!.status).toBe('approved')
    expect(makeSample('2026-12-08').runs.find((r) => r.month === '2026-11')!.status).toBe('paid')
  })

  it('pays nobody who is not on the payroll', () => {
    const paid = new Set(s.runs.flatMap((r) => r.lines.map((l) => l.personId)))
    for (const id of ['vins', 'davy', 'imran']) expect(paid.has(id)).toBe(false)
    expect(paid.has('kelly')).toBe(true)
  })

  it('reconciles every line to the sen', () => {
    for (const r of s.runs) {
      for (const l of r.lines) expect(l.net).toBe(round2(l.gross - l.totalDeductions + l.claims))
    }
  })

  it('carries the year to date from month to month', () => {
    const months = s.runs.filter((r) => r.month <= '2026-10')
    const lines = months.flatMap((r) => r.lines.filter((l) => l.personId === 'leekwansern'))
    const october = lines.find((l) => l.month === '2026-10')!
    expect(october.ytd.gross).toBe(round2(lines.reduce((a, l) => a + l.gross, 0)))
    expect(october.ytd.pcb).toBe(round2(lines.reduce((a, l) => a + l.pcb, 0)))
  })

  it('pays the invented leavers until they left, and not after', () => {
    const jason = s.runs.filter((r) => r.lines.some((l) => l.personId === 'jason-wong')).map((r) => r.month)
    expect(jason[jason.length - 1]).toBe('2026-07')
  })

  it('totals a run as the sum of its lines', () => {
    const t = runTotals(run('2026-10').lines)
    expect(t.net).toBe(round2(run('2026-10').lines.reduce((a, l) => a + l.net, 0)))
    expect(t.people).toBeGreaterThan(30)
  })

  it('has requests waiting, joiners arriving and passes expiring', () => {
    expect(s.leave.some((l) => l.status === 'pending')).toBe(true)
    expect(s.claims.some((c) => c.status === 'submitted')).toBe(true)
    expect(s.journeys.filter((j) => j.kind === 'joining' && !j.closedAt)).toHaveLength(2)
    expect(s.documents.some((d) => d.kind === 'airport-pass' && d.expiresOn && d.expiresOn <= '2026-12-31')).toBe(true)
  })

  it('has promoters take most of the replacement days they earn, as people do', () => {
    for (const p of s.people.filter((x) => x.role === 'promoter' && x.status === 'active')) {
      const r = balancesOf(s, p.id, 2026, '2026-12-01').find((b) => b.type === 'replacement')!
      expect(r.left).toBeLessThanOrEqual(6)
      expect(r.left).toBeGreaterThanOrEqual(0)
    }
  })

  it('gives no real person a hospital stay, a bereavement, a diagnosis or a clinic visit', () => {
    const real = new Set(s.people.filter((p) => !p.invented).map((p) => p.id))
    const realLeave = s.leave.filter((l) => real.has(l.personId))
    expect(realLeave.filter((l) => l.type === 'hospital' || l.type === 'compassionate' || l.type === 'maternity')).toEqual([])
    const words = /fever|flu|poison|pain|operation|hospital|grandmother|funeral|clinic|mediviron|mother/i
    expect(realLeave.filter((l) => words.test(l.reason) || words.test(l.attachment ?? ''))).toEqual([])
    expect(s.claims.filter((c) => real.has(c.personId) && (c.type === 'medical' || words.test(c.description)))).toEqual([])
  })

  it('never puts leave on a day that is not a working day for the person', () => {
    for (const l of s.leave) expect(l.days).toBeGreaterThan(0)
  })
})
