/** Where the people who clock in are, right now: the split the home screens open with. */
import type { HrState, Person } from '../domain/types'
import { employedOn } from '../domain/roster'
import { cellOf, dayOf, planOf, type Ctx } from './selectors'

export interface TeamToday {
  /** Clocked in and not out yet. */
  atWork: Person[]
  /** Of those at work, in after the grace minutes. */
  late: Person[]
  /** The shift has started and there is no clock in. */
  notIn: Person[]
  /** On leave today, approved or reported sick this morning. */
  onLeave: Person[]
  /** A rest day, a later shift, or the shift already done. */
  notNow: Person[]
  everyone: Person[]
}

export function teamToday(s: HrState, ctx: Ctx, include: (p: Person) => boolean = () => true): TeamToday {
  const t: TeamToday = { atWork: [], late: [], notIn: [], onLeave: [], notNow: [], everyone: [] }
  for (const p of s.people) {
    if (!p.clocks || !p.employee || p.status === 'left' || !employedOn(p, ctx.today) || !include(p)) continue
    t.everyone.push(p)
    const cell = cellOf(s, p.id, ctx.today)
    if (cell.kind === 'leave') {
      t.onLeave.push(p)
      continue
    }
    const plan = planOf(s, p.id, ctx.today)
    const day = plan ? dayOf(s, p.id, ctx.today, ctx) : null
    if (day?.in && !day.out) {
      t.atWork.push(p)
      if (day.lateMin > 0) t.late.push(p)
    } else if (day?.notIn) t.notIn.push(p)
    else t.notNow.push(p)
  }
  return t
}
