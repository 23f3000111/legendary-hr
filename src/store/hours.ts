/** Time at work, day by day, for the hour bars on the home screens. */
import type { HrState, ISODate } from '../domain/types'
import { workedMinutes } from '../domain/attendance'
import { dayOf, type Ctx } from './selectors'

export interface DayHours {
  date: ISODate
  /** Average minutes at work among the people who clocked in that day. */
  minutes: number
  /** How many clocked in. */
  people: number
}

export function hoursByDay(s: HrState, ctx: Ctx, personIds: string[], dates: ISODate[]): DayHours[] {
  return dates.map((date) => {
    let total = 0
    let people = 0
    for (const id of personIds) {
      const day = dayOf(s, id, date, ctx)
      if (!day?.in) continue
      total += workedMinutes(day, date === ctx.today ? ctx.nowMin : undefined)
      people++
    }
    return { date, minutes: people ? Math.round(total / people) : 0, people }
  })
}

/** "5h 42m", the way the bars label a day. */
export const hm = (minutes: number): string => {
  const h = Math.floor(minutes / 60)
  const m = Math.round(minutes % 60)
  return h ? (m ? `${h}h ${m}m` : `${h}h`) : `${m}m`
}
