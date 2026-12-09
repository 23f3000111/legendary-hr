/**
 * The roster.
 *
 * A town's roster is generated from its people and its stores, then Kelly's
 * edits and approved leave are laid over it. Generated, not stored: any day
 * can be worked out on its own, so the demo is right whatever day it is
 * opened on, and the pay run and the roster page read the same thing.
 *
 * How the generated roster works:
 *  - Each week every promoter gets a home place (store, shift) for the
 *    whole week. The order rotates weekly, so people move between their
 *    town's counters and between opening and closing week by week.
 *  - People beyond the town's places are spares. On any day a spare covers
 *    the place of someone on their rest day, in the town's store order.
 *  - Spares left over help out on the first store's first shift.
 *  - Short of people, the resting person's place stays empty.
 */
import type { Holiday, ISODate, LeaveRequest, Person, RosterCell, RosterEdit, Slot, Town } from './types'
import { addDays, daysBetween, formatDay, weekStart, weekday } from './dates'
import { OFFICE_HOURS, WAREHOUSE_HOURS, storeById, storesInTown } from '../data/stores'

export type Needs = Record<string, number>

export const needKey = (storeId: string, shift: string): string => `${storeId}|${shift}`

/** Every place to fill in a town on a day, in priority order. */
export function townSlots(town: Town, date: ISODate, needs: Needs): Slot[] {
  const slots: Slot[] = []
  for (const store of storesInTown(town, date)) {
    for (const shift of store.shifts) {
      const need = needs[needKey(store.id, shift.code)] ?? shift.need
      for (let n = 0; n < need; n++) slots.push({ storeId: store.id, shift: shift.code, n })
    }
  }
  return slots
}

export const employedOn = (p: Person, date: ISODate): boolean =>
  p.joinedOn <= date && (!p.leftOn || date <= p.leftOn)

/** The town's promoters employed on `date`, in a stable order. */
export function townPromoters(people: Person[], town: Town, date: ISODate): Person[] {
  return people
    .filter((p) => p.role === 'promoter' && p.town === town && employedOn(p, date))
    .sort((a, b) => a.id.localeCompare(b.id))
}

/** Weeks since Monday 1 January 2024: the rotation's turn. */
const weekNumber = (date: ISODate): number => Math.floor(daysBetween('2024-01-01', weekStart(date)) / 7)

/** The generated roster for one town on one day: person id → place, or 'rest'. */
export function baseTown(town: Town, date: ISODate, people: Person[], needs: Needs): Map<string, Slot | 'rest'> {
  const out = new Map<string, Slot | 'rest'>()
  const team = townPromoters(people, town, date)
  const slots = townSlots(town, date, needs)
  if (team.length === 0 || slots.length === 0) return out

  const turn = weekNumber(date) % team.length
  const order = team.map((_, i) => team[(i + turn) % team.length])
  const today = weekday(date)
  const resting = (p: Person) => p.restDay === today

  const vacant: Slot[] = []
  const spares: Person[] = []
  order.forEach((p, i) => {
    const home = slots[i]
    if (resting(p)) {
      out.set(p.id, 'rest')
      if (home) vacant.push(home)
    } else if (home) {
      out.set(p.id, home)
    } else {
      spares.push(p)
    }
  })
  // Places nobody has at all, when the team is smaller than the town needs.
  for (let i = order.length; i < slots.length; i++) vacant.push(slots[i])

  // Spares cover in store order; whoever is left helps the busiest counter.
  const byPriority = (a: Slot, b: Slot) => slots.indexOf(a) - slots.indexOf(b)
  vacant.sort(byPriority)
  let extra = 0
  for (const p of spares) {
    const place = vacant.shift()
    if (place) {
      out.set(p.id, place)
    } else {
      const first = slots[0]
      out.set(p.id, { storeId: first.storeId, shift: first.shift, n: 100 + extra++, support: true })
    }
  }
  return out
}

/** One person's day on the roster. */
export function cellFor(args: {
  person: Person
  date: ISODate
  /** The person's town's generated roster for the date; null for head office. */
  base: Map<string, Slot | 'rest'> | null
  edit?: RosterEdit
  /** Approved leave covering the date. */
  leave?: LeaveRequest
  /** Leave asked for this date and not yet decided. */
  pendingLeave?: LeaveRequest
  /** The holiday the person's state observes on the date. */
  holiday?: Holiday
}): RosterCell {
  const { person, date, base, edit, leave, pendingLeave, holiday } = args
  if (person.pattern === 'none' || !employedOn(person, date)) return { kind: 'none' }

  const generated = base?.get(person.id)
  // Someone who reports sick is off work at once; the MC is checked after.
  const reportedSick = pendingLeave && (pendingLeave.type === 'sick' || pendingLeave.type === 'hospital') ? pendingLeave : undefined
  const off = leave ?? reportedSick
  if (off) {
    return {
      kind: 'leave',
      leaveId: off.id,
      type: off.type,
      ...(off.half ? { half: off.half } : {}),
      ...(off === reportedSick ? { pending: true } : {}),
      ...(generated && generated !== 'rest' ? { underlying: generated } : {}),
    }
  }

  const pending = pendingLeave ? { pendingLeave: pendingLeave.type } : {}

  if (person.pattern === 'roster') {
    const restDay = weekday(date) === person.restDay
    const h = holiday ? { holiday: holiday.name } : {}
    if (edit?.kind === 'shift') {
      return {
        kind: 'shift', storeId: edit.storeId, shift: edit.shift, edited: true,
        ...(restDay ? { restDay: true } : {}), ...h, ...pending,
      }
    }
    if (edit?.kind === 'rest') return { kind: 'rest', edited: true, ...h, ...pending }
    if (edit?.kind === 'off') return { kind: 'off', reason: 'removed', ...h }
    if (generated === undefined) return { kind: 'none' }
    if (generated === 'rest') return { kind: 'rest', edited: false, ...h, ...pending }
    return {
      kind: 'shift', storeId: generated.storeId, shift: generated.shift, edited: false,
      ...(generated.support ? { support: true } : {}), ...h, ...pending,
    }
  }

  // Head office and the warehouse: Monday to Friday, holidays off.
  if (holiday) return { kind: 'off', reason: 'holiday', holiday: holiday.name }
  const day = weekday(date)
  if (day === 0 || day === 6) return { kind: 'off', reason: 'weekend' }
  const hours = person.pattern === 'warehouse' ? WAREHOUSE_HOURS : OFFICE_HOURS
  return { kind: 'office', start: hours.start, end: hours.end, ...pending }
}

export interface Coverage {
  storeId: string
  shift: string
  need: number
  people: string[]
  short: number
}

/** Who is on each of the town's shifts, and how many short. */
export function coverage(town: Town, date: ISODate, cells: Map<string, RosterCell>, needs: Needs): Coverage[] {
  const out: Coverage[] = []
  for (const store of storesInTown(town, date)) {
    for (const shift of store.shifts) {
      const need = needs[needKey(store.id, shift.code)] ?? shift.need
      const people = [...cells]
        .filter(([, c]) => c.kind === 'shift' && c.storeId === store.id && c.shift === shift.code)
        .map(([id]) => id)
      out.push({ storeId: store.id, shift: shift.code, need, people, short: Math.max(0, need - people.length) })
    }
  }
  return out
}

export interface RosterIssue {
  kind: 'uncovered' | 'rest-day' | 'seven-days'
  date: ISODate
  personId?: string
  storeId?: string
  shift?: string
  text: string
}

/** What Kelly should look at in a town's week. */
export function weekIssues(
  town: Town,
  monday: ISODate,
  cellsByDay: Map<ISODate, Map<string, RosterCell>>,
  needs: Needs,
): RosterIssue[] {
  const issues: RosterIssue[] = []
  const worked = new Map<string, number>()

  for (let i = 0; i < 7; i++) {
    const date = addDays(monday, i)
    const cells = cellsByDay.get(date)
    if (!cells) continue
    for (const gap of coverage(town, date, cells, needs)) {
      if (gap.short === 0) continue
      const store = storeById(gap.storeId)
      const label = store?.shifts.find((s) => s.code === gap.shift)?.label ?? gap.shift
      issues.push({
        kind: 'uncovered',
        date,
        storeId: gap.storeId,
        shift: gap.shift,
        text: `${store?.shortName ?? gap.storeId} ${label} on ${formatDay(date)} has ${
          gap.short === gap.need ? 'nobody' : `${gap.short} too few`
        }.`,
      })
    }
    for (const [id, cell] of cells) {
      if (cell.kind !== 'shift') continue
      worked.set(id, (worked.get(id) ?? 0) + 1)
      if (cell.restDay) {
        issues.push({
          kind: 'rest-day',
          date,
          personId: id,
          storeId: cell.storeId,
          text: `Working a rest day on ${formatDay(date)}: one extra day's wages.`,
        })
      }
    }
  }
  for (const [id, days] of worked) {
    if (days >= 7) issues.push({ kind: 'seven-days', date: monday, personId: id, text: 'Rostered all seven days with no rest day.' })
  }
  return issues
}
