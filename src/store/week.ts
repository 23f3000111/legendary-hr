/**
 * What a week holds, for the calendar cards on the home screens: leave, public
 * holidays, training, first days, pay day, statutory payments, probation ends,
 * birthdays and, for the roster, the shifts still short. Built only from the
 * selectors, so the calendar agrees with every other page.
 */
import type { HrState, ISODate, Person } from '../domain/types'
import type { IconName } from '../components/ui/icons'
import { addDays, addMonths, monthOf } from '../domain/dates'
import { LEAVE_TYPES } from '../domain/leave'
import { HOLIDAYS } from '../data/holidays'
import { STATE_NAME, TOWNS, shiftOf, storeById, storesInTown } from '../data/stores'
import { personOf, runOf, townDay, type Ctx } from './selectors'

/** How a chip looks: ink for the day's main event, honey for arrivals, light for people away. */
export type ChipLook = 'ink' | 'honey' | 'light' | 'outline' | 'hatch' | 'alert'

export interface WeekEvent {
  id: string
  from: ISODate
  to: ISODate
  title: string
  sub?: string
  people?: Person[]
  look: ChipLook
  icon?: IconName
  link?: string
}

export type WeekKind = 'leave' | 'holidays' | 'training' | 'joiners' | 'probation' | 'pay' | 'statutory' | 'birthdays' | 'gaps'

const overlaps = (from: ISODate, to: ISODate, monday: ISODate) => from <= addDays(monday, 6) && to >= monday

export function weekEvents(s: HrState, ctx: Ctx, monday: ISODate, kinds: WeekKind[]): WeekEvent[] {
  const sunday = addDays(monday, 6)
  const out: WeekEvent[] = []
  const want = (k: WeekKind) => kinds.includes(k)

  if (want('pay')) {
    // Pay day is the 7th of the month after the one worked.
    for (const m of [monthOf(monday), monthOf(sunday)]) {
      const run = runOf(s, addMonths(m, -1))
      const date = run?.payDate ?? `${m}-07`
      if (date >= monday && date <= sunday && !out.some((e) => e.id === `pay-${date}`)) {
        out.push({ id: `pay-${date}`, from: date, to: date, title: 'Pay day', sub: 'Salaries into accounts', look: 'ink', icon: 'coins', link: '/payroll' })
      }
    }
  }

  if (want('statutory')) {
    for (const m of [monthOf(monday), monthOf(sunday)]) {
      const date = `${m}-15`
      if (date >= monday && date <= sunday && !out.some((e) => e.id === `stat-${date}`)) {
        out.push({ id: `stat-${date}`, from: date, to: date, title: 'EPF, SOCSO, EIS, PCB due', sub: 'For last month', look: 'outline', icon: 'shield', link: '/payroll?tab=statutory' })
      }
    }
  }

  if (want('holidays')) {
    for (const h of HOLIDAYS) {
      if (h.date < monday || h.date > sunday) continue
      const states = h.states.filter((st) => !s.settings.holidaysOff.includes(`${st}|${h.date}`))
      if (!states.length) continue
      out.push({
        id: `hol-${h.date}-${h.name}`,
        from: h.date,
        to: h.date,
        title: h.name,
        sub: states.length >= 6 ? 'Every state' : states.map((st) => STATE_NAME[st]).join(', '),
        look: 'outline',
        icon: 'sun',
      })
    }
  }

  if (want('training')) {
    for (const t of s.training) {
      if (t.date < monday || t.date > sunday) continue
      out.push({
        id: `tr-${t.id}`,
        from: t.date,
        to: t.date,
        title: t.title,
        sub: t.place,
        people: t.invited.map((id) => personOf(s, id)).filter((p): p is Person => !!p),
        look: 'ink',
        icon: 'book',
        link: '/onboarding',
      })
    }
  }

  if (want('joiners')) {
    for (const p of s.people) {
      if (!p.employee || p.joinedOn < monday || p.joinedOn > sunday) continue
      out.push({ id: `join-${p.id}`, from: p.joinedOn, to: p.joinedOn, title: `${p.name} starts`, sub: p.town ?? 'Head office', people: [p], look: 'honey', link: '/onboarding' })
    }
  }

  if (want('leave')) {
    for (const l of s.leave) {
      if (l.status !== 'approved' && l.status !== 'pending') continue
      if (!overlaps(l.from, l.to, monday)) continue
      const p = personOf(s, l.personId)
      if (!p || p.hidden) continue
      out.push({
        id: `lv-${l.id}`,
        from: l.from < monday ? monday : l.from,
        to: l.to > sunday ? sunday : l.to,
        title: p.name,
        sub: l.status === 'pending' ? `${LEAVE_TYPES[l.type].label}, waiting` : LEAVE_TYPES[l.type].label,
        people: [p],
        look: l.status === 'pending' ? 'hatch' : 'light',
        link: `/people/${p.id}`,
      })
    }
  }

  if (want('probation')) {
    for (const p of s.people) {
      if (!p.employee || p.status === 'left' || p.confirmedOn || !p.probationEndsOn) continue
      if (p.probationEndsOn < monday || p.probationEndsOn > sunday) continue
      out.push({ id: `pr-${p.id}`, from: p.probationEndsOn, to: p.probationEndsOn, title: `${p.name}'s probation ends`, people: [p], look: 'light', icon: 'shield', link: `/people/${p.id}` })
    }
  }

  if (want('birthdays')) {
    for (const p of s.people) {
      if (!p.employee || p.status === 'left' || p.joinedOn > ctx.today) continue
      for (const d of [monday, sunday]) {
        const date = `${d.slice(0, 4)}${p.dateOfBirth.slice(4)}`
        if (date >= monday && date <= sunday && !out.some((e) => e.id === `bd-${p.id}`)) {
          out.push({ id: `bd-${p.id}`, from: date, to: date, title: `${p.name}'s birthday`, sub: 'Sample birthday', people: [p], look: 'light', icon: 'cake', link: `/people/${p.id}` })
        }
      }
    }
  }

  if (want('gaps')) {
    for (let i = 0; i < 7; i++) {
      const date = addDays(monday, i)
      if (date < ctx.today) continue
      for (const town of TOWNS) {
        if (storesInTown(town, date).length === 0) continue
        for (const c of townDay(s, town, date).coverage) {
          if (c.short <= 0) continue
          out.push({
            id: `gap-${date}-${c.storeId}-${c.shift}`,
            from: date,
            to: date,
            title: `${storeById(c.storeId)?.shortName} ${shiftOf(c.storeId, c.shift)?.label.toLowerCase()}`,
            sub: c.short === c.need ? 'Nobody on it' : `${c.short} short`,
            look: 'alert',
            icon: 'alert',
            link: '/roster',
          })
        }
      }
    }
  }

  return out
}
