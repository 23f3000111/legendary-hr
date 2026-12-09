/**
 * The one store, and the only way anything changes.
 *
 * Every action checks who is signed in and whether their role allows it,
 * changes the state, and writes one line to the activity log saying who did
 * what and when. A refused action changes nothing and writes nothing. No line
 * ever carries an amount of pay.
 *
 * Persisted to this browser's localStorage. If the sample was made on an
 * earlier day and nobody has changed anything, it is made again for today.
 */
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type {
  ActivityCategory,
  ActivityLine,
  Announcement,
  Audience,
  AttendanceEdit,
  Claim,
  ClaimType,
  Compensation,
  DocumentRecord,
  HrState,
  ISODate,
  JourneyKind,
  LeaveRequest,
  LeaveType,
  Month,
  Notice,
  PayInput,
  Person,
  RosterEdit,
  Settings,
  Town,
} from '../domain/types'
import {
  addDays,
  addMonths,
  formatDate,
  formatDay,
  formatMonth,
  formatRange,
  lastDayOf,
  minToClock,
  monthOf,
  nowMinutesMY,
  nowStamp,
  todayMY,
  weekStart,
  yearOf,
} from '../domain/dates'
import { approverFor, can, canApprove } from '../domain/access'
import { countDays, LEAVE_TYPES } from '../domain/leave'
import { round2 } from '../domain/money'
import { makeSample, MILEAGE_RATE } from '../data/seed'
import { journeyTasks } from '../data/journeys'
import { shiftOf, storeById } from '../data/stores'
import {
  balancesOf,
  cellOf,
  dayOf,
  holidaysIn,
  isAway,
  leaveOf,
  attendanceLocked,
  otForRun,
  payrollPeople,
  personOf,
  planOf,
  runLines,
  runOf,
  storeName,
  townTeam,
  type Ctx,
} from './selectors'
import { useAuth } from './useAuth'

export type Result = { ok: true } | { ok: false; error: string }
const ok: Result = { ok: true }
const no = (error: string): Result => ({ ok: false, error })

export interface LeaveInput {
  personId?: string
  type: LeaveType
  from: ISODate
  to: ISODate
  half?: 'am' | 'pm'
  reason: string
  attachment?: string
}

export interface ClaimInput {
  type: ClaimType
  date: ISODate
  amount?: number
  km?: number
  description: string
  receipt?: string
}

export interface Actions {
  resetSample: (day?: ISODate) => void
  noteSignIn: (personId: string) => void
  clockIn: (photo?: string) => Result
  clockOut: () => Result
  fixDay: (personId: string, date: ISODate, inClock: string | undefined, outClock: string | undefined, note: string) => Result
  decideOvertime: (personId: string, date: ISODate, approve: boolean) => Result
  setCell: (personId: string, date: ISODate, edit: RosterEdit | null) => Result
  publishWeek: (town: Town, monday: ISODate) => Result
  copyWeek: (town: Town, from: ISODate, to: ISODate) => Result
  applyLeave: (input: LeaveInput) => Result
  decideLeave: (id: string, approve: boolean, note: string) => Result
  cancelLeave: (id: string) => Result
  /** Moves leave not yet started to new dates; the person's own change of approved leave goes back for approval. */
  changeLeaveDates: (id: string, from: ISODate, to: ISODate) => Result
  submitClaim: (input: ClaimInput) => Result
  decideClaim: (id: string, approve: boolean, note: string) => Result
  setPayInput: (month: Month, personId: string, input: PayInput) => Result
  submitRun: (month: Month) => Result
  approveRun: (month: Month) => Result
  returnRun: (month: Month, note: string) => Result
  markPaid: (month: Month) => Result
  savePerson: (person: Person, pay?: Omit<Compensation, 'personId'>) => Result
  setPay: (personId: string, comp: Omit<Compensation, 'personId'>) => Result
  startJourney: (personId: string, kind: JourneyKind, dueOn: ISODate) => Result
  /** Moves the last day of someone leaving. */
  changeLastDay: (personId: string, lastDay: ISODate) => Result
  /** Calls off a leaving: the person stays, and the leaving checklist goes. */
  cancelLeaving: (personId: string) => Result
  tickTask: (journeyId: string, taskId: string) => Result
  post: (input: { title: string; body: string; audience: Audience; pinned: boolean }) => Result
  markRead: (announcementId: string) => void
  addDocument: (doc: Omit<DocumentRecord, 'id' | 'addedAt' | 'addedBy'>) => Result
  markAttended: (sessionId: string, personId: string, attended: boolean) => Result
  readNotices: () => void
  saveSettings: (patch: Partial<Settings>, what: string) => Result
}

export type DataState = HrState & Actions

let counter = 0
const newId = (prefix: string) => `${prefix}${Date.now().toString(36)}${(counter++).toString(36)}`

/** Who is asking, and when: real time, Malaysia time. */
const ctxFor = (viewerId: string | null): Ctx => ({ today: todayMY(), nowMin: nowMinutesMY(), viewerId })

export const useData = create<DataState>()(
  persist(
    (set, get) => {
      const me = (): Person | null => {
        const id = useAuth.getState().userId
        return id ? (personOf(get(), id) ?? null) : null
      }
      const nameOf = (id: string) => personOf(get(), id)?.name ?? id

      /** Writes the change, one log line and any messages, all at once. */
      const commit = (
        patch: Partial<HrState>,
        line?: { category: ActivityCategory; text: string; subjectId?: string; actorId?: string },
        notices: Omit<Notice, 'id' | 'at' | 'read'>[] = [],
      ) => {
        const at = nowStamp()
        set((s) => ({
          ...patch,
          dirty: true,
          activity: line
            ? [{ id: newId('E'), at, actorId: line.actorId ?? me()?.id ?? 'system', ...line } as ActivityLine, ...s.activity]
            : s.activity,
          notices: notices.length
            ? [...notices.map((n) => ({ ...n, id: newId('N'), at, read: false })), ...s.notices]
            : s.notices,
        }))
      }

      const editable = (): Person | Result => {
        const actor = me()
        if (!actor) return no('Sign in first.')
        if (!can(actor.role).canEdit) return no('This sign in is view only.')
        return actor
      }
      const isResult = (x: Person | Result): x is Result => 'ok' in x

      const away = (id: string, date: ISODate) => isAway(get(), id, date)

      const financeIds = () => get().people.filter((p) => p.role === 'finance' && p.status !== 'left').map((p) => p.id)

      return {
        ...makeSample(todayMY()),

        resetSample: (day) => set({ ...makeSample(day ?? todayMY()) }),

        noteSignIn: (personId) => {
          const at = nowStamp()
          set((s) => ({
            activity: [{ id: newId('E'), at, actorId: personId, category: 'sign-in' as const, text: 'Signed in.' }, ...s.activity].slice(0, 2000),
          }))
        },

        // ── Clock ────────────────────────────────────────────────────────
        clockIn: (photo) => {
          const actor = editable()
          if (isResult(actor)) return actor
          if (!actor.clocks) return no('Your role does not clock in.')
          const today = todayMY()
          const plan = planOf(get(), actor.id, today)
          if (!plan) return no('You have no shift today.')
          const key = `${actor.id}|${today}`
          const existing = get().attendance[key]
          if (existing?.in) return no('You have already clocked in today.')
          const edit: AttendanceEdit = { ...existing, in: minToClock(nowMinutesMY()), located: true, ...(photo ? { photo } : {}) }
          commit(
            { attendance: { ...get().attendance, [key]: edit } },
            { category: 'attendance', text: `Clocked in at ${storeName(plan.place)}.`, subjectId: actor.id },
          )
          return ok
        },

        clockOut: () => {
          const actor = editable()
          if (isResult(actor)) return actor
          const today = todayMY()
          const day = dayOf(get(), actor.id, today, ctxFor(actor.id))
          if (!day?.in) return no('Clock in first.')
          if (day.out) return no('You have already clocked out today.')
          const key = `${actor.id}|${today}`
          commit(
            { attendance: { ...get().attendance, [key]: { ...get().attendance[key], out: minToClock(nowMinutesMY()) } } },
            { category: 'attendance', text: `Clocked out at ${storeName(day.place)}.`, subjectId: actor.id },
          )
          return ok
        },

        fixDay: (personId, date, inClock, outClock, note) => {
          const actor = editable()
          if (isResult(actor)) return actor
          const target = personOf(get(), personId)
          if (!target) return no('That person is not on record.')
          if (!canApprove(actor, target, get().people, away, todayMY())) return no(`Only ${target.name}'s approver can correct this day.`)
          if (attendanceLocked(get(), date)) return no(`The pay run that pays for ${formatDate(date)} has gone to Davy. This day can no longer change.`)
          if (!inClock && !outClock) return no('Give a clock in or a clock out time.')
          const key = `${personId}|${date}`
          const edit: AttendanceEdit = {
            ...get().attendance[key],
            ...(inClock ? { in: inClock } : {}),
            ...(outClock ? { out: outClock } : {}),
            fixedBy: actor.id,
            fixedAt: nowStamp(),
            ...(note ? { note } : {}),
          }
          commit(
            { attendance: { ...get().attendance, [key]: edit } },
            { category: 'attendance', text: `Corrected ${target.name}'s clock times for ${formatDate(date)}.`, subjectId: personId },
            [{ personId, text: `${actor.name} corrected your clock times for ${formatDay(date)}.`, link: '/me' }],
          )
          return ok
        },

        decideOvertime: (personId, date, approve) => {
          const actor = editable()
          if (isResult(actor)) return actor
          const target = personOf(get(), personId)
          if (!target) return no('That person is not on record.')
          if (!canApprove(actor, target, get().people, away, todayMY())) return no(`Only ${target.name}'s approver can decide this overtime.`)
          if (attendanceLocked(get(), date)) return no('The pay run that pays this overtime has already gone to Davy.')
          const day = dayOf(get(), personId, date, ctxFor(actor.id))
          if (!day || day.otMin === 0) return no('There is no overtime on that day.')
          const key = `${personId}|${date}`
          const hours = day.otMin / 60
          commit(
            {
              attendance: {
                ...get().attendance,
                [key]: { ...get().attendance[key], otStatus: approve ? 'approved' : 'rejected', otDecidedBy: actor.id, otDecidedAt: nowStamp() },
              },
            },
            {
              category: 'attendance',
              text: `${approve ? 'Approved' : 'Turned down'} ${hours} h of overtime for ${target.name} on ${formatDate(date)}.`,
              subjectId: personId,
            },
            [{ personId, text: `${actor.name} ${approve ? 'approved' : 'turned down'} your ${hours} h of overtime on ${formatDay(date)}.`, link: '/me' }],
          )
          return ok
        },

        // ── Roster ───────────────────────────────────────────────────────
        setCell: (personId, date, edit) => {
          const actor = editable()
          if (isResult(actor)) return actor
          if (!can(actor.role).manageRoster) return no('Only Kelly and Davy change the roster.')
          if (date < todayMY()) return no('Past days cannot be changed on the roster. Correct the attendance instead.')
          const target = personOf(get(), personId)
          if (!target || target.pattern !== 'roster') return no('Only promoters are on the roster.')
          const key = `${personId}|${date}`
          const edits = { ...get().rosterEdits }
          if (edit) edits[key] = edit
          else delete edits[key]
          const what = !edit
            ? 'back to the planned roster'
            : edit.kind === 'rest'
              ? 'a rest day'
              : edit.kind === 'off'
                ? 'off the roster'
                : `${storeById(edit.storeId)?.shortName} ${shiftOf(edit.storeId, edit.shift)?.label}`
          const published = target.town && get().published[`${target.town}|${weekStart(date)}`]
          commit(
            { rosterEdits: edits },
            { category: 'roster', text: `Changed ${target.name}'s day on ${formatDate(date)} to ${what}.`, subjectId: personId },
            published ? [{ personId, text: `Your roster for ${formatDay(date)} changed: ${what}.`, link: '/me/roster' }] : [],
          )
          return ok
        },

        publishWeek: (town, monday) => {
          const actor = editable()
          if (isResult(actor)) return actor
          if (!can(actor.role).manageRoster) return no('Only Kelly and Davy publish the roster.')
          const team = townTeam(get(), town, monday)
          commit(
            { published: { ...get().published, [`${town}|${monday}`]: { by: actor.id, at: nowStamp() } } },
            { category: 'roster', text: `Published the ${town} roster for ${formatRange(monday, addDays(monday, 6))}.` },
            team.map((p) => ({ personId: p.id, text: `Your roster for ${formatRange(monday, addDays(monday, 6))} is out.`, link: '/me/roster' })),
          )
          return ok
        },

        copyWeek: (town, from, to) => {
          const actor = editable()
          if (isResult(actor)) return actor
          if (!can(actor.role).manageRoster) return no('Only Kelly and Davy change the roster.')
          if (to < weekStart(todayMY())) return no('Copy into this week or a later one.')
          const edits = { ...get().rosterEdits }
          for (const p of townTeam(get(), town, to)) {
            for (let i = 0; i < 7; i++) {
              const target = addDays(to, i)
              if (target < todayMY()) continue
              const source = cellOf(get(), p.id, addDays(from, i))
              const key = `${p.id}|${target}`
              if (source.kind === 'shift') edits[key] = { kind: 'shift', storeId: source.storeId, shift: source.shift }
              else if (source.kind === 'rest') edits[key] = { kind: 'rest' }
              else if (source.kind === 'leave' && source.underlying) {
                edits[key] = { kind: 'shift', storeId: source.underlying.storeId, shift: source.underlying.shift }
              }
            }
          }
          commit(
            { rosterEdits: edits },
            { category: 'roster', text: `Copied the ${town} roster from the week of ${formatDate(from)} to the week of ${formatDate(to)}.` },
          )
          return ok
        },

        // ── Leave ────────────────────────────────────────────────────────
        applyLeave: (input) => {
          const actor = editable()
          if (isResult(actor)) return actor
          const personId = input.personId ?? actor.id
          if (personId !== actor.id && !can(actor.role).managePeople) return no('You can only apply for your own leave.')
          const person = personOf(get(), personId)
          if (!person || !person.employee) return no('Leave is for employees only.')
          if (input.to < input.from) return no('The last day is before the first.')
          const info = LEAVE_TYPES[input.type]
          const half = info.half && input.from === input.to ? input.half : undefined
          const days = countDays(person, input.type, input.from, input.to, half, holidaysIn(get(), person.state, input.from, input.to))
          if (days <= 0) return no('Those dates have no working days for you: they are rest days or public holidays.')
          const clash = leaveOf(get(), personId).some(
            (l) => (l.status === 'pending' || l.status === 'approved') && l.from <= input.to && input.from <= l.to,
          )
          if (clash) return no('There is already leave on some of those days.')
          if (info.balance) {
            const bal = balancesOf(get(), personId, yearOf(input.from), todayMY()).find((b) => b.type === input.type)
            if (bal && bal.left < days) return no(`That is ${days} days, and ${bal.left} are left this year.`)
          }
          if (info.fixed && days > info.fixed) return no(`${info.label} is up to ${info.fixed} days.`)
          if (info.attachment && input.type === 'sick' && !input.attachment) return no('Attach the medical certificate.')

          const approver = approverFor(person, get().people, away, todayMY())
          const at = nowStamp()
          const req: LeaveRequest = {
            id: newId('L'),
            personId,
            type: input.type,
            from: input.from,
            to: input.to,
            ...(half ? { half } : {}),
            days,
            reason: input.reason.trim(),
            ...(input.attachment ? { attachment: input.attachment } : {}),
            status: approver ? 'pending' : 'approved',
            appliedAt: at,
            ...(approver ? {} : { decidedBy: actor.id, decidedAt: at }),
          }
          const range = formatRange(req.from, req.to)
          commit(
            { leave: [...get().leave, req] },
            {
              category: 'leave',
              text: personId === actor.id
                ? `Applied for ${info.label.toLowerCase()} for ${range}.`
                : `Recorded ${info.label.toLowerCase()} for ${person.name} for ${range}.`,
              subjectId: personId,
            },
            approver ? [{ personId: approver.id, text: `${person.name} asked for ${info.label.toLowerCase()} for ${range}.`, link: '/leave' }] : [],
          )
          return ok
        },

        decideLeave: (id, approve, note) => {
          const actor = editable()
          if (isResult(actor)) return actor
          const req = get().leave.find((l) => l.id === id)
          if (!req || req.status !== 'pending') return no('That request is no longer waiting.')
          const requester = personOf(get(), req.personId)!
          if (!canApprove(actor, requester, get().people, away, todayMY())) return no(`Only ${requester.name}'s approver can decide this.`)
          const label = LEAVE_TYPES[req.type].label.toLowerCase()
          const range = formatRange(req.from, req.to)
          commit(
            {
              leave: get().leave.map((l) =>
                l.id === id
                  ? { ...l, status: approve ? 'approved' : 'rejected', decidedBy: actor.id, decidedAt: nowStamp(), ...(note ? { note } : {}) }
                  : l,
              ),
            },
            { category: 'leave', text: `${approve ? 'Approved' : 'Turned down'} ${requester.name}'s ${label} for ${range}.`, subjectId: req.personId },
            [{
              personId: req.personId,
              text: `${actor.name} ${approve ? 'approved' : 'turned down'} your ${label} for ${range}.${note ? ` "${note}"` : ''}`,
              link: '/me/leave',
            }],
          )
          return ok
        },

        cancelLeave: (id) => {
          const actor = editable()
          if (isResult(actor)) return actor
          const req = get().leave.find((l) => l.id === id)
          if (!req || (req.status !== 'pending' && req.status !== 'approved')) return no('That request cannot be cancelled.')
          if (req.personId !== actor.id && !can(actor.role).managePeople) return no('Only the person or HR can cancel this.')
          if (req.status === 'approved' && req.from <= todayMY()) return no('Leave that has started cannot be cancelled. Ask HR.')
          commit(
            { leave: get().leave.map((l) => (l.id === id ? { ...l, status: 'cancelled' } : l)) },
            { category: 'leave', text: `Cancelled ${req.personId === actor.id ? 'their' : `${nameOf(req.personId)}'s`} ${LEAVE_TYPES[req.type].label.toLowerCase()} for ${formatRange(req.from, req.to)}.`, subjectId: req.personId },
          )
          return ok
        },

        changeLeaveDates: (id, from, to) => {
          const actor = editable()
          if (isResult(actor)) return actor
          const req = get().leave.find((l) => l.id === id)
          if (!req || (req.status !== 'pending' && req.status !== 'approved')) return no('That leave cannot be moved.')
          const hr = can(actor.role).managePeople
          if (req.personId !== actor.id && !hr) return no('Only the person or HR can move this leave.')
          if (req.from <= todayMY() && req.status === 'approved') return no('Leave that has started cannot be moved. Cancel what is left and apply again.')
          if (from < todayMY()) return no('The new dates cannot be in the past.')
          if (to < from) return no('The last day is before the first.')
          const person = personOf(get(), req.personId)!
          const info = LEAVE_TYPES[req.type]
          const half = info.half && from === to ? req.half : undefined
          const days = countDays(person, req.type, from, to, half, holidaysIn(get(), person.state, from, to))
          if (days <= 0) return no('Those dates have no working days: they are rest days or public holidays.')
          const clash = leaveOf(get(), req.personId).some(
            (l) => l.id !== id && (l.status === 'pending' || l.status === 'approved') && l.from <= to && from <= l.to,
          )
          if (clash) return no('There is already leave on some of those days.')
          if (info.balance) {
            const bal = balancesOf(get(), req.personId, yearOf(from), todayMY()).find((b) => b.type === req.type)
            const freed = yearOf(req.from) === yearOf(from) ? req.days : 0
            if (bal && bal.left + freed < days) return no(`That is ${days} days, and ${bal.left + freed} are left this year.`)
          }
          if (info.fixed && days > info.fixed) return no(`${info.label} is up to ${info.fixed} days.`)
          // HR's change stands; the person's own change of approved leave goes back to the approver.
          const backForApproval = !hr && req.status === 'approved'
          const approver = backForApproval ? approverFor(person, get().people, away, todayMY()) : undefined
          const label = info.label.toLowerCase()
          const was = formatRange(req.from, req.to)
          const now = formatRange(from, to)
          commit(
            {
              leave: get().leave.map((l) =>
                l.id === id
                  ? {
                      ...l, from, to, days, ...(half ? { half } : { half: undefined }),
                      ...(approver ? { status: 'pending' as const, decidedBy: undefined, decidedAt: undefined } : {}),
                    }
                  : l,
              ),
            },
            {
              category: 'leave',
              text: `Moved ${req.personId === actor.id ? 'their' : `${person.name}'s`} ${label} from ${was} to ${now}.`,
              subjectId: req.personId,
            },
            [
              ...(req.personId !== actor.id ? [{ personId: req.personId, text: `${actor.name} moved your ${label} to ${now}.`, link: '/me/leave' }] : []),
              ...(approver ? [{ personId: approver.id, text: `${person.name} moved ${label} to ${now} and needs it approved again.`, link: '/leave' }] : []),
            ],
          )
          return ok
        },

        // ── Claims ───────────────────────────────────────────────────────
        submitClaim: (input) => {
          const actor = editable()
          if (isResult(actor)) return actor
          if (!actor.employee) return no('Claims are for employees only.')
          if (input.date > todayMY()) return no('The date of the expense cannot be in the future.')
          const amount = input.type === 'mileage' ? round2((input.km ?? 0) * MILEAGE_RATE) : round2(input.amount ?? 0)
          if (amount <= 0) return no(input.type === 'mileage' ? 'Give the distance in kilometres.' : 'Give the amount.')
          if (input.type !== 'mileage' && !input.receipt) return no('Attach a photo of the receipt.')
          if (!input.description.trim()) return no('Say what the expense was for.')
          const approver = approverFor(actor, get().people, away, todayMY())
          const at = nowStamp()
          const claim: Claim = {
            id: newId('C'),
            personId: actor.id,
            type: input.type,
            date: input.date,
            amount,
            ...(input.km ? { km: input.km } : {}),
            description: input.description.trim(),
            ...(input.receipt ? { receipt: input.receipt } : {}),
            status: approver ? 'submitted' : 'approved',
            submittedAt: at,
            ...(approver ? {} : { decidedBy: actor.id, decidedAt: at }),
          }
          commit(
            { claims: [...get().claims, claim] },
            { category: 'claims', text: `Submitted a claim: ${claim.description}.`, subjectId: actor.id },
            approver ? [{ personId: approver.id, text: `${actor.name} sent a claim: ${claim.description}.`, link: '/claims' }] : [],
          )
          return ok
        },

        decideClaim: (id, approve, note) => {
          const actor = editable()
          if (isResult(actor)) return actor
          const claim = get().claims.find((c) => c.id === id)
          if (!claim || claim.status !== 'submitted') return no('That claim is no longer waiting.')
          const requester = personOf(get(), claim.personId)!
          if (!canApprove(actor, requester, get().people, away, todayMY())) return no(`Only ${requester.name}'s approver can decide this.`)
          if (!approve && !note.trim()) return no('Say why, so the person knows what to do next.')
          // Paid with the first pay run still open from this month on.
          let paidMonth = monthOf(todayMY())
          while (runOf(get(), paidMonth) && runOf(get(), paidMonth)!.status !== 'open') paidMonth = addMonths(paidMonth, 1)
          commit(
            {
              claims: get().claims.map((c) =>
                c.id === id
                  ? {
                      ...c,
                      status: approve ? 'approved' : 'rejected',
                      decidedBy: actor.id,
                      decidedAt: nowStamp(),
                      ...(approve && requester.payroll ? { paidMonth } : {}),
                      ...(note ? { note } : {}),
                    }
                  : c,
              ),
            },
            { category: 'claims', text: `${approve ? 'Approved' : 'Turned down'} ${requester.name}'s claim: ${claim.description}.`, subjectId: claim.personId },
            [{
              personId: claim.personId,
              text: approve
                ? `${actor.name} approved your claim (${claim.description}). It is paid with ${formatMonth(paidMonth)}'s pay.`
                : `${actor.name} turned down your claim (${claim.description}): "${note}"`,
              link: '/me/claims',
            }],
          )
          return ok
        },

        // ── Pay ──────────────────────────────────────────────────────────
        setPayInput: (month, personId, input) => {
          const actor = editable()
          if (isResult(actor)) return actor
          if (!can(actor.role).runPayroll) return no('Only Finance and Davy enter pay.')
          const run = runOf(get(), month)
          if (!run || run.status !== 'open') return no(`${formatMonth(month)}'s pay run is not open.`)
          if (input.incentive < 0 || input.otherDeduction < 0) return no('Amounts cannot be below zero.')
          if (input.otherDeduction > 0 && !input.otherNote.trim()) return no('Say what the deduction is for.')
          commit(
            { payInputs: { ...get().payInputs, [`${month}|${personId}`]: { ...input, otherNote: input.otherNote.trim() } } },
            { category: 'payroll', text: `Changed ${nameOf(personId)}'s pay inputs for ${formatMonth(month)}.`, subjectId: personId },
          )
          return ok
        },

        submitRun: (month) => {
          const actor = editable()
          if (isResult(actor)) return actor
          if (!can(actor.role).runPayroll) return no('Only Finance and Davy send a pay run.')
          const run = runOf(get(), month)
          if (!run || run.status !== 'open') return no(`${formatMonth(month)}'s pay run is not open.`)
          const today = todayMY()
          if (lastDayOf(month) >= today) return no(`${formatMonth(month)} is not over yet. Send its pay run from ${formatDate(addDays(lastDayOf(month), 1))}.`)
          const ctx = ctxFor(actor.id)
          const lines = runLines(get(), month, ctx)
          const next = addMonths(month, 1)
          const runs = get().runs.map((r) =>
            r.month === month
              ? { ...r, status: 'submitted' as const, lines, submittedBy: actor.id, submittedAt: nowStamp(), returned: undefined }
              : r,
          )
          if (!runs.some((r) => r.month === next)) runs.push({ month: next, status: 'open', payDate: `${addMonths(next, 1)}-07`, lines: [] })
          const approvers = get().people.filter((p) => can(p.role).approvePayroll && p.id !== actor.id)
          commit(
            { runs },
            { category: 'payroll', text: `Sent ${formatMonth(month)}'s pay run to Davy.` },
            approvers.map((p) => ({ personId: p.id, text: `${actor.name} sent ${formatMonth(month)}'s pay run for your approval.`, link: `/payroll/${month}` })),
          )
          return ok
        },

        approveRun: (month) => {
          const actor = editable()
          if (isResult(actor)) return actor
          if (!can(actor.role).approvePayroll) return no('Only Davy approves a pay run.')
          const run = runOf(get(), month)
          if (!run || run.status !== 'submitted') return no(`${formatMonth(month)}'s pay run is not waiting for approval.`)
          commit(
            { runs: get().runs.map((r) => (r.month === month ? { ...r, status: 'approved', approvedBy: actor.id, approvedAt: nowStamp() } : r)) },
            { category: 'payroll', text: `Approved ${formatMonth(month)}'s pay run.` },
            financeIds().map((id) => ({ personId: id, text: `${actor.name} approved ${formatMonth(month)}'s pay run. It can be paid.`, link: `/payroll/${month}` })),
          )
          return ok
        },

        returnRun: (month, note) => {
          const actor = editable()
          if (isResult(actor)) return actor
          if (!can(actor.role).approvePayroll) return no('Only Davy sends a pay run back.')
          const run = runOf(get(), month)
          if (!run || run.status !== 'submitted') return no(`${formatMonth(month)}'s pay run is not waiting for approval.`)
          if (!note.trim()) return no('Say what needs looking at.')
          commit(
            {
              runs: get().runs.map((r) =>
                r.month === month ? { ...r, status: 'open', lines: [], returned: { by: actor.id, at: nowStamp(), note: note.trim() } } : r,
              ),
            },
            { category: 'payroll', text: `Sent ${formatMonth(month)}'s pay run back to Finance.` },
            financeIds().map((id) => ({ personId: id, text: `${actor.name} sent ${formatMonth(month)}'s pay run back: "${note.trim()}"`, link: `/payroll/${month}` })),
          )
          return ok
        },

        markPaid: (month) => {
          const actor = editable()
          if (isResult(actor)) return actor
          if (!can(actor.role).runPayroll) return no('Only Finance and Davy mark a pay run paid.')
          const run = runOf(get(), month)
          if (!run || run.status !== 'approved') return no(`${formatMonth(month)}'s pay run is not approved yet.`)
          commit(
            {
              runs: get().runs.map((r) => (r.month === month ? { ...r, status: 'paid', paidBy: actor.id, paidAt: nowStamp() } : r)),
              claims: get().claims.map((c) => (c.paidMonth === month && c.status === 'approved' ? { ...c, status: 'paid' } : c)),
            },
            { category: 'payroll', text: `Marked ${formatMonth(month)}'s pay run paid.` },
            run.lines.map((l) => ({ personId: l.personId, text: `Your ${formatMonth(month)} payslip is ready.`, link: `/me/payslips/${month}` })),
          )
          return ok
        },

        // ── People ───────────────────────────────────────────────────────
        savePerson: (person, pay) => {
          const actor = editable()
          if (isResult(actor)) return actor
          if (!can(actor.role).managePeople) return no('Only Chloe and Davy change people’s records.')
          if (!person.name.trim()) return no('Give the person’s name.')
          const exists = get().people.some((p) => p.id === person.id)
          const clash = get().people.some((p) => p.id !== person.id && p.username === person.username)
          if (clash) return no('That username is taken. Choose another.')
          if (exists) {
            commit(
              { people: get().people.map((p) => (p.id === person.id ? person : p)) },
              { category: 'people', text: `Updated ${person.name}'s record.`, subjectId: person.id },
            )
            return ok
          }
          if (person.payroll && !pay) return no('Set the starting pay.')
          const journey = {
            id: newId('J'),
            personId: person.id,
            kind: 'joining' as const,
            startedAt: nowStamp(),
            dueOn: person.joinedOn,
            tasks: journeyTasks('joining', person),
          }
          commit(
            {
              people: [...get().people, person],
              comp: pay ? [...get().comp, { ...pay, personId: person.id }] : get().comp,
              journeys: [...get().journeys, journey],
            },
            { category: 'people', text: `Added ${person.name} as ${person.title}, starting ${formatDate(person.joinedOn)}.`, subjectId: person.id },
          )
          return ok
        },

        setPay: (personId, comp) => {
          const actor = editable()
          if (isResult(actor)) return actor
          if (!can(actor.role).managePeople || !can(actor.role).seePay) return no('Only Chloe and Davy change pay.')
          if (comp.basic < 1700) return no('Basic pay cannot be under the RM1,700 minimum wage.')
          commit(
            { comp: [...get().comp, { ...comp, personId }] },
            { category: 'people', text: `Changed ${nameOf(personId)}'s pay from ${formatDate(comp.from)}.`, subjectId: personId },
          )
          return ok
        },

        startJourney: (personId, kind, dueOn) => {
          const actor = editable()
          if (isResult(actor)) return actor
          if (!can(actor.role).managePeople) return no('Only Chloe and Davy start this.')
          const person = personOf(get(), personId)
          if (!person) return no('That person is not on record.')
          if (get().journeys.some((j) => j.personId === personId && j.kind === kind && !j.closedAt)) {
            return no(`${person.name} already has this checklist open.`)
          }
          const journey = { id: newId('J'), personId, kind, startedAt: nowStamp(), dueOn, tasks: journeyTasks(kind, person) }
          commit(
            {
              journeys: [...get().journeys, journey],
              people: kind === 'leaving' ? get().people.map((p) => (p.id === personId ? { ...p, leftOn: dueOn } : p)) : get().people,
            },
            {
              category: 'onboarding',
              text: kind === 'leaving' ? `Started ${person.name}'s leaving checklist; last day ${formatDate(dueOn)}.` : `Started ${person.name}'s joining checklist.`,
              subjectId: personId,
            },
          )
          return ok
        },

        changeLastDay: (personId, lastDay) => {
          const actor = editable()
          if (isResult(actor)) return actor
          if (!can(actor.role).managePeople) return no('Only Chloe and Davy change a last day.')
          const person = personOf(get(), personId)
          if (!person || !person.leftOn || person.leftOn < todayMY()) return no('That person is not leaving.')
          if (lastDay < todayMY()) return no('The last day cannot be in the past.')
          commit(
            {
              people: get().people.map((p) => (p.id === personId ? { ...p, leftOn: lastDay } : p)),
              journeys: get().journeys.map((j) => (j.personId === personId && j.kind === 'leaving' && !j.closedAt ? { ...j, dueOn: lastDay } : j)),
            },
            { category: 'onboarding', text: `Moved ${person.name}'s last day from ${formatDate(person.leftOn)} to ${formatDate(lastDay)}.`, subjectId: personId },
          )
          return ok
        },

        cancelLeaving: (personId) => {
          const actor = editable()
          if (isResult(actor)) return actor
          if (!can(actor.role).managePeople) return no('Only Chloe and Davy call off a leaving.')
          const person = personOf(get(), personId)
          if (!person || !person.leftOn || person.leftOn < todayMY()) return no('That person is not leaving.')
          commit(
            {
              people: get().people.map((p) => {
                if (p.id !== personId) return p
                const { leftOn: _gone, ...rest } = p
                return rest
              }),
              journeys: get().journeys.filter((j) => !(j.personId === personId && j.kind === 'leaving' && !j.closedAt)),
            },
            { category: 'onboarding', text: `Called off ${person.name}'s leaving; ${person.name} stays.`, subjectId: personId },
          )
          return ok
        },

        tickTask: (journeyId, taskId) => {
          const actor = editable()
          if (isResult(actor)) return actor
          const journey = get().journeys.find((j) => j.id === journeyId)
          const task = journey?.tasks.find((t) => t.id === taskId)
          if (!journey || !task) return no('That task is not on record.')
          const mayTick =
            actor.role === 'md' ||
            (task.owner === 'chloe' && actor.role === 'pa') ||
            (task.owner === 'kelly' && actor.role === 'ops') ||
            (task.owner === 'finance' && actor.role === 'finance') ||
            (task.owner === 'imran' && (actor.role === 'it' || actor.role === 'pa'))
          if (!mayTick) return no('This task belongs to someone else.')
          const tasks = journey.tasks.map((t) =>
            t.id === taskId ? (t.doneAt ? { id: t.id, label: t.label, owner: t.owner } : { ...t, doneBy: actor.id, doneAt: nowStamp() }) : t,
          )
          const allDone = tasks.every((t) => t.doneAt)
          commit(
            { journeys: get().journeys.map((j) => (j.id === journeyId ? { ...j, tasks, ...(allDone ? { closedAt: nowStamp() } : { closedAt: undefined }) } : j)) },
            { category: 'onboarding', text: `${task.doneAt ? 'Unticked' : 'Ticked'} "${task.label}" for ${nameOf(journey.personId)}.`, subjectId: journey.personId },
          )
          return ok
        },

        // ── Notices and training ─────────────────────────────────────────
        post: (input) => {
          const actor = editable()
          if (isResult(actor)) return actor
          if (!can(actor.role).post) return no('Only Davy, Kelly and Chloe post notices.')
          if (!input.title.trim() || !input.body.trim()) return no('Give the notice a title and some words.')
          const a: Announcement = { id: newId('A'), title: input.title.trim(), body: input.body.trim(), authorId: actor.id, postedAt: nowStamp(), audience: input.audience, pinned: input.pinned }
          const audience = get().people.filter((p) =>
            p.employee && p.status !== 'left' && p.id !== actor.id &&
            (a.audience === 'everyone' || (a.audience === 'stores' ? p.role === 'promoter' : a.audience === 'hq' ? p.role !== 'promoter' : p.town === a.audience)),
          )
          commit(
            { announcements: [a, ...get().announcements], reads: { ...get().reads, [a.id]: [actor.id] } },
            { category: 'announcements', text: `Posted "${a.title}".` },
            audience.map((p) => ({ personId: p.id, text: `${actor.name} posted: ${a.title}`, link: '/notices' })),
          )
          return ok
        },

        markRead: (announcementId) => {
          const id = useAuth.getState().userId
          if (!id) return
          const readers = get().reads[announcementId] ?? []
          if (readers.includes(id)) return
          set({ reads: { ...get().reads, [announcementId]: [...readers, id] }, dirty: true })
        },

        addDocument: (doc) => {
          const actor = editable()
          if (isResult(actor)) return actor
          if (!can(actor.role).managePeople && doc.personId !== actor.id) return no('Only Chloe and Davy add papers to someone’s record.')
          if (!doc.name.trim()) return no('Give the document a name.')
          const record: DocumentRecord = { ...doc, id: newId('D'), addedAt: nowStamp(), addedBy: actor.id }
          commit(
            { documents: [...get().documents, record] },
            { category: 'people', text: `Added "${record.name}" to ${nameOf(doc.personId)}'s papers.`, subjectId: doc.personId },
          )
          return ok
        },

        markAttended: (sessionId, personId, attended) => {
          const actor = editable()
          if (isResult(actor)) return actor
          if (!can(actor.role).managePeople) return no('Only Chloe and Davy keep training records.')
          const session = get().training.find((t) => t.id === sessionId)
          if (!session) return no('That session is not on record.')
          const list = attended ? [...new Set([...session.attended, personId])] : session.attended.filter((x) => x !== personId)
          commit(
            { training: get().training.map((t) => (t.id === sessionId ? { ...t, attended: list } : t)) },
            { category: 'people', text: `Marked ${nameOf(personId)} as ${attended ? 'attended' : 'not attended'} at "${session.title}".`, subjectId: personId },
          )
          return ok
        },

        readNotices: () => {
          const id = useAuth.getState().userId
          if (!id) return
          if (!get().notices.some((n) => n.personId === id && !n.read)) return
          set({ notices: get().notices.map((n) => (n.personId === id ? { ...n, read: true } : n)) })
        },

        saveSettings: (patch, what) => {
          const actor = editable()
          if (isResult(actor)) return actor
          if (!can(actor.role).manageSettings) return no('Only Davy, Chloe and Imran change settings.')
          commit({ settings: { ...get().settings, ...patch } }, { category: 'settings', text: `Changed the settings: ${what}.` })
          return ok
        },
      }
    },
    {
      name: 'legendary-hr-v1',
      version: 1,
      // Only the data is stored; the actions come from the code.
      partialize: (s) => {
        const data: Partial<DataState> = {}
        for (const [k, v] of Object.entries(s)) if (typeof v !== 'function') (data as Record<string, unknown>)[k] = v
        return data
      },
      onRehydrateStorage: () => (state) => {
        // A sample nobody has touched is remade for today, so it never goes stale.
        if (state && !state.dirty && state.anchor !== todayMY()) state.resetSample(todayMY())
      },
    },
  ),
)

/** Overtime still waiting when a run goes: shown on the run page as a warning. */
export function pendingOvertimeFor(month: Month): { personId: string; minutes: number }[] {
  const s = useData.getState()
  return payrollPeople(s, month)
    .map((p) => ({ personId: p.id, minutes: otForRun(s, p.id, month, ctxFor(null)).pendingMin }))
    .filter((x) => x.minutes > 0)
}
