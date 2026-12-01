/**
 * The sample Legendary People & HR opens with.
 *
 * Made from a fixed set of keys, relative to the day it is made, so every
 * run on the same day is identical and the demo always looks current: the
 * pay runs reach last month, requests are waiting this week, joiners start
 * in a fortnight.
 *
 * Pay runs are worked out with the same functions the screens use, from the
 * same generated roster and attendance, so a payslip and the timesheet
 * behind it always agree.
 */
import type {
  ActivityLine,
  Announcement,
  Claim,
  ClaimType,
  Compensation,
  DocumentRecord,
  HrState,
  ISODate,
  Journey,
  LeaveRequest,
  LeaveType,
  Month,
  Notice,
  PayInput,
  PayRun,
  Person,
  RunStatus,
  TrainingSession,
} from '../domain/types'
import {
  addDays,
  addMonths,
  completedYears,
  daysBetween,
  eachDay,
  formatMonth,
  formatRange,
  monthOf,
  stamp,
  weekStart,
  weekday,
} from '../domain/dates'
import { between, chance, pick, rand } from '../domain/rng'
import { round2 } from '../domain/money'
import { countDays, isWorkingDay, LEAVE_TYPES } from '../domain/leave'
import { seedPeople } from './people'
import { holidaysFor } from './holidays'
import { TOWNS } from './stores'
import { doneUpTo, isAirport, journeyTasks, OWNER_LABEL } from './journeys'
import { cellOf, liveLine, payrollPeople, townBase } from '../store/selectors'

export const FIRST_MONTH: Month = '2026-01'
export const MILEAGE_RATE = 0.6

/** Pay day: the 7th of the following month. */
export const payDay = (m: Month): ISODate => `${addMonths(m, 1)}-07`

// ── Pay ────────────────────────────────────────────────────────────────────

const roundTo = (n: number, step: number) => Math.round(n / step) * step

function makeComp(people: Person[]): Compensation[] {
  const out: Compensation[] = []
  for (const p of people) {
    if (!p.payroll) continue
    const k = (f: string) => `${p.id}|pay|${f}`
    const years = completedYears(p.joinedOn, '2026-01-01')
    let start: number
    let now: number
    let fixed: number
    let travel: number
    switch (p.role) {
      case 'promoter':
        start = 1800 + 50 * between(k('s'), 0, 4)
        now = Math.min(2700, start + 100 * years)
        fixed = 150
        travel = p.town === 'KLIA' || p.town === 'Langkawi' ? 200 : p.town === 'Genting Highlands' ? 150 : 100
        break
      case 'warehouse':
        start = 2000 + 100 * between(k('s'), 0, 3)
        now = Math.min(3000, start + 120 * years)
        fixed = 150
        travel = 150
        break
      case 'finance':
        start = 3000 + 200 * between(k('s'), 0, 4)
        now = Math.min(5200, start + 150 * years)
        fixed = 200
        travel = 200
        break
      case 'ops':
        start = 4800
        now = 6800
        fixed = 300
        travel = 500
        break
      default: // Chloe
        start = 3800
        now = 4600
        fixed = 250
        travel = 300
    }
    start = roundTo(start, 10)
    now = roundTo(now, 10)
    out.push({ personId: p.id, from: p.joinedOn, basic: start, fixedAllowance: fixed, travelAllowance: travel, note: 'Starting pay' })
    if (p.joinedOn < '2025-07-01' && now !== start) {
      out.push({ personId: p.id, from: '2026-01-01', basic: now, fixedAllowance: fixed, travelAllowance: travel, note: 'Yearly increment' })
    }
  }
  return out
}

function makeInputs(people: Person[], thisMonth: Month): Record<string, PayInput> {
  const out: Record<string, PayInput> = {}
  for (let m = FIRST_MONTH; m < thisMonth; m = addMonths(m, 1)) {
    for (const p of people) {
      if (!p.payroll || p.role !== 'promoter') continue
      const festive = m.endsWith('-02') || m.endsWith('-03') ? 1.4 : 1
      const incentive = roundTo(between(`${p.id}|${m}|inc`, 4, 48) * 10 * festive, 10)
      out[`${m}|${p.id}`] = { incentive, otherDeduction: 0, otherNote: '' }
    }
  }
  return out
}

function runStatusFor(month: Month, prev: Month, today: ISODate): RunStatus {
  if (month < prev) return 'paid'
  const day = Number(today.slice(8, 10))
  return day <= 4 ? 'submitted' : day <= 6 ? 'approved' : 'paid'
}

function closedRun(month: Month, status: RunStatus, today: ISODate, lines: PayRun['lines']): PayRun {
  const next = addMonths(month, 1)
  const isLast = monthOf(today) === next
  const submittedOn = isLast && Number(today.slice(8, 10)) < 2 ? today : `${next}-02`
  const run: PayRun = {
    month,
    status,
    payDate: payDay(month),
    lines,
    submittedBy: 'siew-fang',
    submittedAt: stamp(submittedOn, '09:10'),
  }
  if (status === 'approved' || status === 'paid') {
    run.approvedBy = 'davy'
    run.approvedAt = stamp(`${next}-04`, '15:20')
  }
  if (status === 'paid') {
    run.paidBy = 'siew-fang'
    run.paidAt = stamp(payDay(month), '09:00')
  }
  return run
}

// ── Leave ──────────────────────────────────────────────────────────────────

const approverIdOf = (p: Person): string =>
  p.role === 'ops' || p.role === 'pa' || p.role === 'md' ? 'davy' : 'kelly'

const REASONS: Partial<Record<LeaveType, string[]>> = {
  annual: ['Holiday', 'Rest', 'Family time', 'Personal'],
  sick: ['Medical certificate attached'],
}

class LeaveBook {
  readonly list: LeaveRequest[] = []
  private taken = new Map<string, Set<ISODate>>()
  private n = 0

  constructor(private readonly byId: Map<string, Person>) {}

  /** Starts from requests already made, so new ones never clash with them. */
  preload(list: LeaveRequest[]): this {
    for (const l of list) {
      if (l.status !== 'pending' && l.status !== 'approved') continue
      const used = this.taken.get(l.personId) ?? new Set<ISODate>()
      eachDay(l.from, l.to).forEach((d) => used.add(d))
      this.taken.set(l.personId, used)
    }
    this.n = list.length
    return this
  }

  private hol(p: Person, from: ISODate, to: ISODate) {
    return holidaysFor(p.state, from, to, [])
  }

  /** The first working day for the person on or after `date`. */
  nextWorking(p: Person, date: ISODate): ISODate {
    let d = date
    for (let i = 0; i < 10 && !isWorkingDay(p, d, this.hol(p, d, d)); i++) d = addDays(d, 1)
    return d
  }

  /** The day the `days`th working day from `start` falls on. */
  span(p: Person, start: ISODate, days: number): ISODate {
    let d = start
    let counted = isWorkingDay(p, d, this.hol(p, d, d)) ? 1 : 0
    while (counted < days) {
      d = addDays(d, 1)
      if (isWorkingDay(p, d, this.hol(p, d, d))) counted++
    }
    return d
  }

  add(
    personId: string,
    type: LeaveType,
    from: ISODate,
    to: ISODate,
    opts: {
      status: LeaveRequest['status']
      appliedAt: string
      decidedAt?: string
      decidedBy?: string
      reason?: string
      attachment?: string
      half?: 'am' | 'pm'
      note?: string
    },
  ): LeaveRequest | null {
    const p = this.byId.get(personId)!
    const days = countDays(p, type, from, to, opts.half, this.hol(p, from, to))
    if (days <= 0) return null
    const used = this.taken.get(personId) ?? new Set<ISODate>()
    const range = eachDay(from, to)
    if (range.some((d) => used.has(d))) return null
    range.forEach((d) => used.add(d))
    this.taken.set(personId, used)
    this.n += 1
    const req: LeaveRequest = {
      id: `L${String(this.n).padStart(4, '0')}`,
      personId,
      type,
      from,
      to,
      ...(opts.half ? { half: opts.half } : {}),
      days,
      reason: opts.reason ?? pick(`${personId}|${from}|why`, REASONS[type] ?? ['Personal']),
      ...(opts.attachment ? { attachment: opts.attachment } : {}),
      status: opts.status,
      appliedAt: opts.appliedAt,
      ...(opts.decidedBy ? { decidedBy: opts.decidedBy, decidedAt: opts.decidedAt } : {}),
      ...(opts.note ? { note: opts.note } : {}),
    }
    this.list.push(req)
    return req
  }

  /** A request of `days` working days starting on or after `near`, approved in the past. */
  past(p: Person, type: LeaveType, near: ISODate, days: number, extra: { reason?: string; attachment?: string } = {}) {
    const from = this.nextWorking(p, near)
    const to = this.span(p, from, days)
    const sick = type === 'sick' || type === 'hospital'
    const applied = sick ? stamp(from, '07:45') : stamp(addDays(from, -between(`${p.id}|${from}|lead`, 6, 21)), '21:10')
    const decided = sick ? stamp(from, '10:20') : stamp(addDays(from, -between(`${p.id}|${from}|dec`, 2, 5)), '09:35')
    const by = p.role === 'md' ? 'davy' : approverIdOf(p)
    return this.add(p.id, type, from, to, { status: 'approved', appliedAt: applied, decidedAt: decided, decidedBy: by, ...extra })
  }
}

function makeLeave(people: Person[], today: ISODate): LeaveRequest[] {
  const byId = new Map(people.map((p) => [p.id, p]))
  const book = new LeaveBook(byId)
  const lastPast = addDays(today, -6)

  // The year so far: a few annual leaves and the odd sick day each.
  for (const p of people) {
    if (!p.employee || p.role === 'director' || p.status === 'joining') continue
    const from = p.joinedOn > '2026-01-05' ? addDays(p.joinedOn, 30) : '2026-01-05'
    const until = p.leftOn && p.leftOn < lastPast ? addDays(p.leftOn, -3) : lastPast
    const span = daysBetween(from, until)
    if (span < 10) continue
    const annuals = between(`${p.id}|al|n`, 2, 4)
    for (let i = 0; i < annuals; i++) {
      const near = addDays(from, Math.floor(rand(`${p.id}|al|${i}`) * span))
      book.past(p, 'annual', near, between(`${p.id}|al|${i}|d`, 1, 3))
    }
    const sicks = between(`${p.id}|mc|n`, 0, 2)
    for (let i = 0; i < sicks; i++) {
      const near = addDays(from, Math.floor(rand(`${p.id}|mc|${i}`) * span))
      book.past(p, 'sick', near, 1, { attachment: `MC ${near}.jpg` })
    }
  }

  // A few that make the pay runs and balances interesting.
  const P = (id: string) => byId.get(id)!
  // The hospital stay and the bereavement belong to the two invented leavers:
  // no real person is given a made-up health or family event.
  book.past(P('jason-wong'), 'hospital', '2026-06-15', 3, { reason: 'Hospital stay', attachment: 'Hospital letter.pdf' })
  book.past(P('farah-izzati'), 'compassionate', '2026-02-09', 2, { reason: 'Family bereavement' })
  book.past(P('tangwinnie'), 'unpaid', '2026-11-10', 2, { reason: 'Personal' })
  book.past(P('yapboonming'), 'unpaid', '2026-10-13', 1, { reason: 'Personal' })
  book.past(P('lookpohlei'), 'replacement', '2026-11-04', 1, { reason: 'For working on Deepavali' })
  book.past(P('teokoknian'), 'replacement', '2026-09-23', 1, { reason: 'For working on Malaysia Day' })

  // This week and the weeks ahead.
  const soon = (id: string, type: LeaveType, offset: number, days: number, status: LeaveRequest['status'], extra: {
    appliedOffset?: number; appliedAt?: string; decidedAt?: string; reason?: string; attachment?: string
  } = {}) => {
    const p = P(id)
    const from = book.nextWorking(p, addDays(today, offset))
    const to = book.span(p, from, days)
    const appliedAt = extra.appliedAt ?? stamp(addDays(today, extra.appliedOffset ?? -1), '21:40')
    const decided = status === 'approved'
      ? { decidedBy: approverIdOf(p), decidedAt: extra.decidedAt ?? stamp(addDays(today, -1), '16:05') }
      : {}
    return book.add(id, type, from, to, { status, appliedAt, reason: extra.reason, attachment: extra.attachment, ...decided })
  }

  soon('tanshimin', 'annual', 0, 2, 'approved', { appliedOffset: -14, decidedAt: stamp(addDays(today, -12), '10:05'), reason: 'Family trip to Penang' })
  soon('shannesslow', 'annual', 2, 2, 'approved', { appliedOffset: -9, reason: 'Family event' })
  soon('ngmengxiang', 'annual', 7, 1, 'approved', { appliedOffset: -6, decidedAt: stamp(addDays(today, -4), '11:30') })
  soon('kelly', 'annual', 20, 3, 'approved', { appliedOffset: -12, decidedAt: stamp(addDays(today, -10), '18:10'), reason: 'Year end break' })
  soon('limzhixuan', 'annual', 23, 3, 'pending', { appliedOffset: -1 })
  soon('chewyingtian', 'annual', 30, 3, 'pending', { appliedOffset: -2 })
  soon('sayzhengqiang', 'annual', 1, 1, 'pending', { appliedAt: stamp(addDays(today, -1), '22:15'), reason: 'Personal' })
  soon('eunice', 'annual', 8, 2, 'pending', { appliedOffset: -1 })
  soon('chloe', 'annual', 27, 3, 'pending', { appliedOffset: -2, reason: 'Year end with family' })
  soon('teokoknian', 'replacement', 5, 1, 'pending', { appliedOffset: -1, reason: 'For working on Deepavali' })
  // Reported sick this morning: off the counter now, the MC waits for Kelly.
  // The first of these who works today, so it always lands on a working day.
  const sick = ['fonghaobin', 'tanjiwei', 'limyongkent', 'eddielee']
    .map(P)
    .find((p) => isWorkingDay(p, today, holidaysFor(p.state, today, today, [])))
  if (sick) {
    book.add(sick.id, 'sick', today, today, {
      status: 'pending', appliedAt: stamp(today, '07:40'), reason: 'Medical certificate attached', attachment: 'MC.jpg',
    })
  }

  return book.list.sort((a, b) => a.from.localeCompare(b.from) || a.id.localeCompare(b.id))
}

/**
 * Promoters work most public holidays and earn a replacement day for each.
 * People take them as the year goes, a few weeks after the holiday, keeping
 * a handful in hand: without this the sample would show 17 unused days each.
 */
function takeReplacementDays(s: HrState, today: ISODate): LeaveRequest[] {
  const book = new LeaveBook(new Map(s.people.map((p) => [p.id, p]))).preload(s.leave)
  const lastPast = addDays(today, -6)
  for (const p of s.people) {
    if (p.role !== 'promoter' || !p.town) continue
    const worked = holidaysFor(p.state, '2026-01-01', addDays(today, -1), []).filter(
      (h) => cellOf(s, p.id, h.date).kind === 'shift',
    )
    const already = s.leave.filter((l) => l.personId === p.id && l.type === 'replacement' && l.status !== 'rejected').length
    let toTake = worked.length - already - between(`${p.id}|rl|keep`, 1, 3)
    for (const h of worked) {
      if (toTake <= 0) break
      let near = addDays(h.date, between(`${p.id}|${h.date}|rl`, 10, 40))
      // A recent holiday's day is taken sooner, or not yet.
      if (near > lastPast) near = addDays(h.date, between(`${p.id}|${h.date}|rl2`, 2, 6))
      if (near > lastPast || (p.leftOn && near > p.leftOn)) continue
      if (book.past(p, 'replacement', near, 1, { reason: `For working on ${h.name}` })) toTake--
    }
  }
  return [...s.leave, ...book.list].sort((a, b) => a.from.localeCompare(b.from) || a.id.localeCompare(b.id))
}

// ── Claims ─────────────────────────────────────────────────────────────────

function makeClaims(today: ISODate): Claim[] {
  const out: Claim[] = []
  let n = 0
  const thisMonth = monthOf(today)
  const add = (c: Omit<Claim, 'id' | 'paidMonth'> & { paidMonth?: Month }) => {
    n += 1
    const claim: Claim = { id: `C${String(n).padStart(4, '0')}`, ...c }
    if (c.status === 'approved' && c.decidedAt && !c.paidMonth) {
      const m = monthOf(c.decidedAt.slice(0, 10))
      claim.paidMonth = m < thisMonth ? m : thisMonth
    }
    out.push(claim)
  }
  const approved = (personId: string, type: ClaimType, date: ISODate, amount: number, description: string, by: string, extra: Partial<Claim> = {}) =>
    add({
      personId, type, date, amount: round2(amount), description,
      status: 'approved',
      submittedAt: stamp(addDays(date, 1), '20:30'),
      decidedBy: by,
      decidedAt: stamp(addDays(date, 3), '10:15'),
      ...extra,
    })

  // Kelly visits the out-of-town counters every month: mileage and tolls.
  const visits = ['Genting Sky Avenue', 'Melaka Flagship']
  for (let m = FIRST_MONTH; m < thisMonth; m = addMonths(m, 1)) {
    const where = visits[Number(m.slice(5)) % 2]
    const date = `${m}-${String(between(`kelly|${m}|visit`, 8, 18)).padStart(2, '0')}`
    const km = where.startsWith('Genting') ? between(`kelly|${m}|km`, 150, 175) : between(`kelly|${m}|km`, 290, 320)
    approved('kelly', 'mileage', date, km * MILEAGE_RATE, `Store visit to ${where}`, 'davy', { km })
    approved('kelly', 'toll', date, where.startsWith('Genting') ? 14.6 : 23.4, `Tolls for the ${where} visit`, 'davy', { receipt: 'Touch n Go statement.pdf' })
  }
  // Staff car park at KLIA T2, for the two who drive in.
  for (let m = '2026-06'; m < thisMonth; m = addMonths(m, 1)) {
    for (const id of ['teokoknian', 'tanshimin']) {
      approved(id, 'parking', `${m}-05`, 85, 'Staff car park at KLIA T2', 'kelly', { receipt: 'Car park receipt.jpg' })
    }
  }
  // The odd clinic visit and delivery parking through the year.
  // Clinic claims only for the invented leavers, never a real person.
  const clinics: [string, ISODate, number][] = [
    ['farah-izzati', '2026-02-24', 45], ['jason-wong', '2026-04-14', 68], ['jason-wong', '2026-06-30', 92],
  ]
  for (const [id, date, amount] of clinics) {
    approved(id, 'medical', date, amount, 'Clinic visit', 'kelly', { receipt: 'Clinic receipt.jpg' })
  }
  for (const [i, date] of ['2026-02-12', '2026-04-22', '2026-08-19', '2026-10-28'].entries()) {
    approved('loong', 'parking', date, 8 + i * 2, 'Parking for a delivery to Pavilion KL', 'kelly', { receipt: 'Parking ticket.jpg' })
  }

  // Waiting for a decision now.
  const waiting = (personId: string, type: ClaimType, offset: number, amount: number, description: string, extra: Partial<Claim> = {}) =>
    add({
      personId, type, date: addDays(today, offset), amount: round2(amount), description,
      status: 'submitted', submittedAt: stamp(addDays(today, offset), '20:10'), ...extra,
    })
  waiting('teokoknian', 'parking', -2, 85, 'Staff car park at KLIA T2', { receipt: 'Car park receipt.jpg' })
  waiting('engellahii', 'other', -3, 28, 'Taxi home after a late closing at Imago', { receipt: 'Grab receipt.jpg' })
  waiting('loong', 'parking', -1, 12, 'Parking for a delivery to Sogo 118', { receipt: 'Parking ticket.jpg' })
  waiting('eunice', 'parking', -4, 12, 'Parking at the bank for the company deposit', { receipt: 'Parking ticket.jpg' })
  waiting('kelly', 'mileage', -1, 162 * MILEAGE_RATE, 'Store visit to Genting Sky Avenue', { km: 162 })

  // Approved this morning: paid with this month's pay.
  for (const [id, type, amount, description] of [
    ['siewziching', 'other', 24, 'Bus fare to the training day at head office'],
    ['limyongkent', 'parking', 36, 'Parking at TRX while setting up the counter'],
  ] as [string, ClaimType, number, string][]) {
    add({
      personId: id, type, date: addDays(today, -5), amount, description, receipt: 'Receipt.jpg',
      status: 'approved', submittedAt: stamp(addDays(today, -4), '19:00'),
      decidedBy: 'kelly', decidedAt: stamp(today, '08:15'), paidMonth: thisMonth,
    })
  }
  add({
    personId: 'desmondchang', type: 'meal', date: addDays(today, -6), amount: 45, description: 'Dinner after closing',
    receipt: 'Receipt.jpg', status: 'rejected', submittedAt: stamp(addDays(today, -6), '23:05'),
    decidedBy: 'kelly', decidedAt: stamp(addDays(today, -5), '10:40'),
    note: 'Meals are claimable only when working away from your own town.',
  })
  return out
}

// ── Notices, people papers, training ───────────────────────────────────────

function makeAnnouncements(today: ISODate): Announcement[] {
  const nextMonday = addDays(weekStart(today), 7)
  return [
    {
      id: 'A1', authorId: 'kelly', postedAt: stamp(addDays(today, -1), '17:45'), audience: 'stores', pinned: true,
      title: 'Rosters for the next two weeks are out',
      body: `The rosters up to the week of ${formatRange(nextMonday, addDays(nextMonday, 6))} are published. Please check your shifts today and tell me by Thursday if anything clashes. Leave over the year end is decided first come, first served.`,
    },
    {
      id: 'A2', authorId: 'kelly', postedAt: stamp(addDays(today, -3), '10:05'), audience: 'stores', pinned: false,
      title: 'Clock in with a photo at your counter',
      body: 'Please clock in and out in the HR app at the start and end of every shift. It takes a photo and checks you are at your counter. If you forget, tell me the same day so I can put it right.',
    },
    {
      id: 'A3', authorId: 'chloe', postedAt: stamp(addDays(today, -6), '15:30'), audience: 'everyone', pinned: false,
      title: 'Payslips are in the HR app now',
      body: 'Your payslip is here under Payslips instead of on paper. You can open it on your phone and save it as a PDF. Anything that looks wrong, ask Finance.',
    },
    {
      id: 'A4', authorId: 'chloe', postedAt: stamp(addDays(today, -10), '11:00'), audience: 'everyone', pinned: false,
      title: 'Working on a public holiday',
      body: 'If you work at the counter on a public holiday, you earn a replacement day. You will see it under Leave, and you can take it like annual leave. Holidays follow the state your counter is in.',
    },
  ]
}

function makeReads(people: Person[], posts: Announcement[]): Record<string, string[]> {
  const out: Record<string, string[]> = {}
  for (const a of posts) {
    const audience = people.filter((p) =>
      p.employee && p.status === 'active' &&
      (a.audience === 'everyone' || (a.audience === 'stores' ? p.role === 'promoter' : a.audience === 'hq' ? p.role !== 'promoter' : p.town === a.audience)),
    )
    const share = a.id === 'A1' ? 0.55 : a.id === 'A2' ? 0.8 : 0.9
    out[a.id] = audience.filter((p) => p.id === a.authorId || chance(`${a.id}|${p.id}|read`, share)).map((p) => p.id)
  }
  return out
}

function makeJourneys(people: Person[], today: ISODate): Journey[] {
  const out: Journey[] = []
  const by = (t: { owner: keyof typeof OWNER_LABEL }) =>
    t.owner === 'chloe' ? 'chloe' : t.owner === 'kelly' ? 'kelly' : t.owner === 'finance' ? 'ivvi' : 'imran'
  for (const [i, p] of people.filter((x) => x.status === 'joining').entries()) {
    const tasks = journeyTasks('joining', p)
    out.push({
      id: `J${i + 1}`, personId: p.id, kind: 'joining', startedAt: stamp(addDays(today, -12), '10:00'), dueOn: p.joinedOn,
      tasks: doneUpTo(tasks, i === 0 ? 4 : 2, by, stamp(addDays(today, -3 - i), '15:10')),
    })
  }
  for (const [i, p] of people.filter((x) => x.status === 'left' && x.leftOn).entries()) {
    const tasks = journeyTasks('leaving', p)
    out.push({
      id: `J${10 + i}`, personId: p.id, kind: 'leaving', startedAt: stamp(addDays(p.leftOn!, -28), '09:30'), dueOn: p.leftOn!,
      tasks: doneUpTo(tasks, tasks.length, by, stamp(addDays(p.leftOn!, 1), '17:00')),
      closedAt: stamp(addDays(p.leftOn!, 2), '12:00'),
    })
  }
  return out
}

function makeDocuments(people: Person[], leave: LeaveRequest[], today: ISODate): DocumentRecord[] {
  const out: DocumentRecord[] = []
  let n = 0
  const add = (d: Omit<DocumentRecord, 'id'>) => out.push({ id: `D${String(++n).padStart(4, '0')}`, ...d })
  for (const p of people) {
    if (!p.employee) continue
    const at =
      p.status === 'joining'
        ? stamp(addDays(today, -5), '10:00')
        : stamp(p.joinedOn < '2026-01-01' ? p.joinedOn : addDays(p.joinedOn, -7), '10:00')
    add({ personId: p.id, kind: 'offer', name: 'Offer letter', addedAt: at, addedBy: 'chloe' })
    if (p.status === 'joining') continue
    add({ personId: p.id, kind: 'contract', name: 'Employment contract', addedAt: at, addedBy: 'chloe' })
    add({ personId: p.id, kind: 'ic', name: 'IC copy', addedAt: at, addedBy: 'chloe' })
    add({ personId: p.id, kind: 'bank', name: 'Bank account form', addedAt: at, addedBy: 'chloe' })
    add({ personId: p.id, kind: 'statutory', name: 'EPF, SOCSO and EIS registration', addedAt: at, addedBy: 'ivvi' })
  }
  // Airport passes: two running out within the month.
  const airport = people.filter((p) => isAirport(p) && p.status === 'active')
  airport.forEach((p, i) => {
    const expires = i === 0 ? addDays(today, 9) : i === 1 ? addDays(today, 26) : addDays(today, 60 + i * 37)
    add({ personId: p.id, kind: 'airport-pass', name: 'Airport pass (MAHB)', addedAt: stamp(addDays(expires, -365), '11:00'), addedBy: 'kelly', expiresOn: expires })
  })
  for (const l of leave) {
    if (l.attachment) add({ personId: l.personId, kind: 'mc', name: l.attachment, addedAt: l.appliedAt, addedBy: l.personId })
  }
  return out
}

function makeTraining(people: Person[], today: ISODate): TrainingSession[] {
  const kl = people.filter((p) => p.role === 'promoter' && p.town === 'Kuala Lumpur' && p.status === 'active' && p.joinedOn < addDays(today, -20))
  const recent = people.filter((p) => p.role === 'promoter' && p.status === 'active' && p.joinedOn > addDays(today, -200))
  const joiners = people.filter((p) => p.status === 'joining')
  const weekdayNear = (d: ISODate) => (weekday(d) === 0 ? addDays(d, 1) : weekday(d) === 6 ? addDays(d, 2) : d)
  return [
    {
      id: 'T1', title: 'Nyonya Collection product training', date: weekdayNear(addDays(today, -20)), start: '10:00',
      trainerId: 'chloe', place: 'Head office', invited: kl.map((p) => p.id),
      attended: kl.filter((p) => !chance(`T1|${p.id}`, 0.15)).map((p) => p.id),
    },
    {
      id: 'T2', title: 'CRM: recording a sale and closing the day', date: weekdayNear(addDays(today, -45)), start: '14:00',
      trainerId: 'chloe', place: 'Pavilion KL', invited: recent.map((p) => p.id), attended: recent.map((p) => p.id),
    },
    {
      id: 'T3', title: 'Welcome day for the Parkland Melaka team', date: joiners[0]?.joinedOn ?? addDays(today, 13), start: '10:00',
      trainerId: 'chloe', place: 'Melaka Flagship', invited: joiners.map((p) => p.id), attended: [],
    },
  ]
}

// ── Roster ─────────────────────────────────────────────────────────────────

function makePublished(today: ISODate): HrState['published'] {
  const out: HrState['published'] = {}
  const thisWeek = weekStart(today)
  for (const monday of [thisWeek, addDays(thisWeek, 7)]) {
    for (const town of TOWNS) out[`${town}|${monday}`] = { by: 'kelly', at: stamp(addDays(monday, -4), '17:30') }
  }
  return out
}

function coverEarlyLeave(s: HrState, today: ISODate): HrState['rosterEdits'] {
  const edits: HrState['rosterEdits'] = { ...s.rosterEdits }
  const cutoff = stamp(addDays(weekStart(today), -4), '17:30')
  for (const l of s.leave) {
    if (l.status !== 'approved' || !l.decidedAt || l.decidedAt > cutoff || l.to < today) continue
    const person = s.people.find((p) => p.id === l.personId)
    if (!person?.town) continue
    for (const date of eachDay(l.from < today ? today : l.from, l.to)) {
      const base = townBase(s, person.town, date)
      const slot = base.get(person.id)
      if (!slot || slot === 'rest') continue
      const spare = [...base].find(([id, sl]) => sl !== 'rest' && sl.support && !edits[`${id}|${date}`])
      if (spare) edits[`${spare[0]}|${date}`] = { kind: 'shift', storeId: slot.storeId, shift: slot.shift }
    }
  }
  return edits
}

// ── The log ────────────────────────────────────────────────────────────────

function makeActivity(s: HrState, today: ISODate): ActivityLine[] {
  const since = stamp(addDays(today, -10), '00:00')
  const name = (id: string) => s.people.find((p) => p.id === id)?.name ?? id
  const lines: Omit<ActivityLine, 'id'>[] = []
  for (const l of s.leave) {
    if (l.decidedAt && l.decidedBy && l.decidedAt >= since) {
      lines.push({
        at: l.decidedAt, actorId: l.decidedBy, category: 'leave', subjectId: l.personId,
        text: `Approved ${name(l.personId)}'s ${LEAVE_TYPES[l.type].label.toLowerCase()} for ${formatRange(l.from, l.to)}.`,
      })
    }
  }
  for (const c of s.claims) {
    if (c.decidedAt && c.decidedBy && c.decidedAt >= since) {
      lines.push({
        at: c.decidedAt, actorId: c.decidedBy, category: 'claims', subjectId: c.personId,
        text: `${c.status === 'rejected' ? 'Turned down' : 'Approved'} ${name(c.personId)}'s claim: ${c.description}.`,
      })
    }
  }
  for (const r of s.runs) {
    if (r.submittedAt && r.submittedBy && r.submittedAt >= since) {
      lines.push({ at: r.submittedAt, actorId: r.submittedBy, category: 'payroll', text: `Sent ${formatMonth(r.month)}'s pay run to Davy.` })
    }
  }
  for (const [key, p] of Object.entries(s.published)) {
    if (p.at >= since && key.startsWith('Kuala Lumpur|')) {
      lines.push({ at: p.at, actorId: p.by, category: 'roster', text: `Published the rosters for the week of ${formatRange(key.split('|')[1], addDays(key.split('|')[1], 6))}.` })
    }
  }
  for (const a of s.announcements) {
    if (a.postedAt >= since) lines.push({ at: a.postedAt, actorId: a.authorId, category: 'announcements', text: `Posted "${a.title}".` })
  }
  for (const j of s.journeys) {
    for (const t of j.tasks) {
      if (t.doneAt && t.doneBy && t.doneAt >= since) {
        lines.push({ at: t.doneAt, actorId: t.doneBy, category: 'onboarding', subjectId: j.personId, text: `Ticked "${t.label}" for ${name(j.personId)}.` })
      }
    }
  }
  return lines
    .sort((a, b) => b.at.localeCompare(a.at))
    .map((l, i) => ({ id: `E${String(lines.length - i).padStart(5, '0')}`, ...l }))
}

function makeNotices(s: HrState, today: ISODate): Notice[] {
  const out: Notice[] = []
  const prev = addMonths(monthOf(today), -1)
  const run = s.runs.find((r) => r.month === prev)
  if (run?.status === 'submitted') {
    out.push({ id: 'N1', personId: 'davy', text: `Siew Fang sent ${formatMonth(prev)}'s pay run for your approval.`, link: `/payroll/${prev}`, at: run.submittedAt!, read: false })
  }
  for (const l of s.leave.filter((x) => x.status === 'approved' && x.decidedAt && x.decidedAt >= stamp(addDays(today, -2), '00:00'))) {
    out.push({
      id: `N-${l.id}`, personId: l.personId, read: false, at: l.decidedAt!, link: '/me/leave',
      text: `Your ${LEAVE_TYPES[l.type].label.toLowerCase()} for ${formatRange(l.from, l.to)} is approved.`,
    })
  }
  return out
}

// ── The whole sample ───────────────────────────────────────────────────────

export function makeSample(today: ISODate): HrState {
  const people = seedPeople(today)
  const thisMonth = monthOf(today)
  const prev = addMonths(thisMonth, -1)
  const leave = makeLeave(people, today)
  const announcements = makeAnnouncements(today)

  let s: HrState = {
    version: 1,
    anchor: today,
    dirty: false,
    people,
    comp: makeComp(people),
    carry: Object.fromEntries(
      people.filter((p) => p.employee && p.joinedOn < '2025-07-01').map((p) => [`2026|${p.id}`, between(`${p.id}|carry`, 0, 5)]),
    ),
    leave,
    claims: makeClaims(today),
    rosterEdits: {},
    published: makePublished(today),
    attendance: {},
    runs: [],
    payInputs: makeInputs(people, thisMonth),
    announcements,
    reads: makeReads(people, announcements),
    journeys: makeJourneys(people, today),
    documents: makeDocuments(people, leave, today),
    training: makeTraining(people, today),
    notices: [],
    activity: [],
    settings: { holidaysOff: [], needs: {}, carryMax: 5 },
  }

  // Leave approved before this week's roster went out is already covered on
  // it: Kelly moved a spare pair of hands into the empty place. Leave approved
  // since then is not, and waits on Kelly's home screen.
  s = { ...s, rosterEdits: coverEarlyLeave(s, today) }
  s = { ...s, leave: takeReplacementDays(s, today) }

  // Pay runs from January to last month, worked out in order so each month's
  // year to date stands on the last.
  const ctx = { today, nowMin: 0, viewerId: null }
  for (let m = FIRST_MONTH; m < thisMonth; m = addMonths(m, 1)) {
    const lines = payrollPeople(s, m)
      .map((p) => liveLine(s, p.id, m, ctx))
      .filter((l): l is NonNullable<typeof l> => l !== null)
    s = { ...s, runs: [...s.runs, closedRun(m, runStatusFor(m, prev, today), today, lines)] }
  }
  s = { ...s, runs: [...s.runs, { month: thisMonth, status: 'open', payDate: payDay(thisMonth), lines: [] }] }

  const paid = new Set(s.runs.filter((r) => r.status === 'paid').map((r) => r.month))
  s = {
    ...s,
    claims: s.claims.map((c) => (c.status === 'approved' && c.paidMonth && paid.has(c.paidMonth) ? { ...c, status: 'paid' } : c)),
  }
  return { ...s, activity: makeActivity(s, today), notices: makeNotices(s, today) }
}
