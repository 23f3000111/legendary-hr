/**
 * Every shared shape in Legendary People & HR.
 *
 * Dates are Malaysia calendar days as `YYYY-MM-DD` strings and clock times
 * are `HH:mm` on a 24 hour clock, always Malaysia time. Strings rather than
 * `Date` objects, because a day in Kuala Lumpur must stay that day on a
 * developer's computer in India and on a server in Singapore.
 */

export type ISODate = string
/** `YYYY-MM` */
export type Month = string
/** `HH:mm`, 24 hour, Malaysia time */
export type Clock = string
/** An instant, written with Malaysia's offset: `2026-12-01T09:57:00+08:00` */
export type Stamp = string

// ── People ─────────────────────────────────────────────────────────────────

export type Role = 'director' | 'md' | 'pa' | 'ops' | 'finance' | 'warehouse' | 'promoter' | 'it'

/** The six states whose public holidays matter to Legendary. */
export type StateCode = 'KUL' | 'SGR' | 'PHG' | 'MLK' | 'KDH' | 'SBH'

/** A town with counters. Promoters belong to a town and rotate within it. */
export type Town =
  | 'Kuala Lumpur'
  | 'KLIA'
  | 'Langkawi'
  | 'Genting Highlands'
  | 'Melaka'
  | 'Kota Kinabalu'

export type Department = 'Leadership' | 'Finance' | 'Warehouse' | 'Stores' | 'IT'

/**
 * How someone's working week is shaped. `roster`: six shifts a week on the
 * counters, rest day by roster. `office` and `warehouse`: Monday to Friday.
 * `none`: not an employee (Imran).
 */
export type WorkPattern = 'office' | 'warehouse' | 'roster' | 'none'

export type Accent = 'emerald' | 'teal' | 'sky' | 'violet'

export type PersonStatus = 'active' | 'joining' | 'left'

export interface Person {
  id: string
  username: string
  name: string
  initials: string
  role: Role
  title: string
  department: Department
  email: string
  phone: string
  /** Promoters only: the town whose counters they work. */
  town?: Town
  /** Whose public holidays apply. */
  state: StateCode
  pattern: WorkPattern
  /** Promoters only: 0 Sunday to 6 Saturday. */
  restDay?: number
  /** Clocks in and out. Leadership does not. */
  clocks: boolean
  /** In the monthly pay run. Directors are paid fees separately. */
  payroll: boolean
  /** False for Imran, who has a login and nothing else. */
  employee: boolean
  /** Hidden from everyone else's lists (Imran, as in the CRM). */
  hidden?: boolean
  /** Not on the client's list: made up for the demo (joiners, leavers). */
  invented?: boolean
  status: PersonStatus
  joinedOn: ISODate
  leftOn?: ISODate
  probationEndsOn?: ISODate
  confirmedOn?: ISODate
  // Sample personal details: every value below is invented.
  dateOfBirth: ISODate
  icLast4: string
  marital: 'single' | 'married'
  spouseWorking: boolean
  children: number
  bankName: string
  bankLast4: string
  epfNo: string
  socsoNo: string
  taxNo: string
  emergencyName: string
  emergencyRelation: string
  emergencyPhone: string
  accent: Accent
}

/** Pay in force from a date. A person's pay history is a list of these. */
export interface Compensation {
  personId: string
  from: ISODate
  basic: number
  /** Meal allowance: wages for EPF, SOCSO, EIS and tax. */
  fixedAllowance: number
  /** Petrol, parking and tolls: outside EPF, SOCSO, EIS and tax. */
  travelAllowance: number
  note: string
}

// ── Places ─────────────────────────────────────────────────────────────────

export interface ShiftTemplate {
  code: string
  label: string
  start: Clock
  end: Clock
  breakMin: number
  /** How many people the shift needs, unless Settings says otherwise. */
  need: number
}

export interface Store {
  id: string
  code: string
  name: string
  shortName: string
  town: Town
  state: StateCode
  status: 'open' | 'coming'
  /** The first day it traded. Null where the client gave none. */
  openedOn: ISODate | null
  hours: string[]
  hoursToConfirm: boolean
  shifts: ShiftTemplate[]
}

export interface Holiday {
  date: ISODate
  name: string
  states: StateCode[]
}

// ── Leave ──────────────────────────────────────────────────────────────────

export type LeaveType =
  | 'annual'
  | 'sick'
  | 'hospital'
  | 'maternity'
  | 'paternity'
  | 'compassionate'
  | 'marriage'
  | 'replacement'
  | 'unpaid'

export type RequestStatus = 'pending' | 'approved' | 'rejected' | 'cancelled'

export interface LeaveRequest {
  id: string
  personId: string
  type: LeaveType
  from: ISODate
  to: ISODate
  half?: 'am' | 'pm'
  days: number
  reason: string
  /** A file name: the medical certificate for sick leave. */
  attachment?: string
  status: RequestStatus
  appliedAt: Stamp
  decidedBy?: string
  decidedAt?: Stamp
  note?: string
}

// ── Roster ─────────────────────────────────────────────────────────────────

export interface Slot {
  storeId: string
  shift: string
  /** Which of the shift's places this is: 0 for the first person. */
  n: number
  /** An extra pair of hands beyond the shift's need. */
  support?: boolean
}

/** What Kelly changed on one person's day. Replaces the generated roster. */
/** A hand change to one day: a shift, a rest day, or off the roster altogether. */
export type RosterEdit = { kind: 'shift'; storeId: string; shift: string } | { kind: 'rest' } | { kind: 'off' }

export type RosterCell =
  | {
      kind: 'shift'
      storeId: string
      shift: string
      edited: boolean
      support?: boolean
      /** Worked on the person's own rest day: pays a day's wages. */
      restDay?: boolean
      /** A public holiday in the store's state: earns a replacement day. */
      holiday?: string
      /** Leave asked for this day and not yet decided. */
      pendingLeave?: LeaveType
    }
  | { kind: 'rest'; edited: boolean; holiday?: string; pendingLeave?: LeaveType }
  | {
      kind: 'leave'
      leaveId: string
      type: LeaveType
      half?: 'am' | 'pm'
      /** Reported sick and the MC is not checked yet: off work all the same. */
      pending?: boolean
      /** The shift the leave took the person off, if they had one. */
      underlying?: Slot
    }
  | { kind: 'office'; start: Clock; end: Clock; holiday?: undefined; pendingLeave?: LeaveType }
  /** `removed`: taken off the roster by hand for the day (no shift, and not a rest day). */
  | { kind: 'off'; reason: 'weekend' | 'holiday' | 'removed'; holiday?: string }
  | { kind: 'none' }

// ── Attendance ─────────────────────────────────────────────────────────────

export type OtStatus = 'pending' | 'approved' | 'rejected'

/** What a person or an approver did to a day. Laid over the simulation. */
export interface AttendanceEdit {
  in?: Clock
  out?: Clock
  /** A small JPEG data URL, for clock ins made in the app. */
  photo?: string
  located?: boolean
  otStatus?: OtStatus
  otDecidedBy?: string
  otDecidedAt?: Stamp
  fixedBy?: string
  fixedAt?: Stamp
  note?: string
}

export interface AttendanceDay {
  personId: string
  date: ISODate
  /** A store id, or 'hq'. */
  place: string
  start: Clock
  end: Clock
  paidHours: number
  in?: Clock
  out?: Clock
  photo?: string
  located: boolean
  lateMin: number
  /** Overtime in whole 30 minute blocks. */
  otMin: number
  otStatus?: OtStatus
  /** Clocked in, the shift is over and there is no clock out. */
  missingOut: boolean
  /** The shift has started and there is no clock in yet. */
  notIn: boolean
  restDay: boolean
  holiday?: string
  source: 'simulated' | 'app' | 'fixed'
  fixedBy?: string
  note?: string
}

export interface OtHours {
  normal: number
  rest: number
  holiday: number
}

// ── Claims ─────────────────────────────────────────────────────────────────

export type ClaimType = 'mileage' | 'parking' | 'toll' | 'meal' | 'medical' | 'phone' | 'other'

export interface Claim {
  id: string
  personId: string
  type: ClaimType
  date: ISODate
  amount: number
  km?: number
  description: string
  receipt?: string
  status: 'submitted' | 'approved' | 'rejected' | 'paid'
  submittedAt: Stamp
  decidedBy?: string
  decidedAt?: Stamp
  /** The pay run that paid it. */
  paidMonth?: Month
  note?: string
}

// ── Pay ────────────────────────────────────────────────────────────────────

export interface PayInput {
  incentive: number
  otherDeduction: number
  otherNote: string
}

/** Year to date, including the month it is attached to. */
export interface PayYtd {
  gross: number
  taxable: number
  epfEe: number
  socsoEe: number
  eisEe: number
  pcb: number
}

export interface PayLine {
  personId: string
  month: Month
  basic: number
  fixedAllowance: number
  travelAllowance: number
  ot: OtHours
  otRate: number
  otPay: number
  restDays: number
  restDayPay: number
  incentive: number
  unpaidDays: number
  unpaidDeduction: number
  claims: number
  /** basic + allowances + overtime + rest day pay + incentive − unpaid leave */
  gross: number
  epfWage: number
  socsoWage: number
  taxable: number
  epfEe: number
  epfEr: number
  socsoEe: number
  socsoEr: number
  eisEe: number
  eisEr: number
  pcb: number
  pcbCategory: 1 | 2 | 3
  hrdf: number
  otherDeduction: number
  otherNote: string
  /** epfEe + socsoEe + eisEe + pcb + otherDeduction */
  totalDeductions: number
  /** gross − totalDeductions + claims */
  net: number
  /** gross + epfEr + socsoEr + eisEr + hrdf + claims */
  employerCost: number
  ytd: PayYtd
}

export type RunStatus = 'open' | 'submitted' | 'approved' | 'paid'

export interface PayRun {
  month: Month
  status: RunStatus
  payDate: ISODate
  /** Frozen when Finance submits. Empty while the run is open. */
  lines: PayLine[]
  submittedBy?: string
  submittedAt?: Stamp
  approvedBy?: string
  approvedAt?: Stamp
  paidBy?: string
  paidAt?: Stamp
  returned?: { by: string; at: Stamp; note: string }
}

// ── Everything else ────────────────────────────────────────────────────────

export type Audience = 'everyone' | 'stores' | 'hq' | Town

export interface Announcement {
  id: string
  title: string
  body: string
  authorId: string
  postedAt: Stamp
  audience: Audience
  pinned: boolean
}

export type JourneyKind = 'joining' | 'leaving'
export type TaskOwner = 'chloe' | 'kelly' | 'finance' | 'imran'

export interface JourneyTask {
  id: string
  label: string
  owner: TaskOwner
  doneBy?: string
  doneAt?: Stamp
}

export interface Journey {
  id: string
  personId: string
  kind: JourneyKind
  startedAt: Stamp
  /** The first day at work, or the last. */
  dueOn: ISODate
  tasks: JourneyTask[]
  closedAt?: Stamp
}

export type DocumentKind =
  | 'offer'
  | 'contract'
  | 'ic'
  | 'bank'
  | 'statutory'
  | 'airport-pass'
  | 'mc'
  | 'certificate'
  | 'other'

export interface DocumentRecord {
  id: string
  personId: string
  kind: DocumentKind
  name: string
  addedAt: Stamp
  addedBy: string
  expiresOn?: ISODate
}

export interface TrainingSession {
  id: string
  title: string
  date: ISODate
  start: Clock
  trainerId: string
  place: string
  invited: string[]
  attended: string[]
}

export interface Notice {
  id: string
  personId: string
  text: string
  link?: string
  at: Stamp
  read: boolean
}

export type ActivityCategory =
  | 'people'
  | 'roster'
  | 'attendance'
  | 'leave'
  | 'claims'
  | 'payroll'
  | 'onboarding'
  | 'announcements'
  | 'settings'
  | 'sign-in'

export interface ActivityLine {
  id: string
  at: Stamp
  actorId: string
  category: ActivityCategory
  text: string
  subjectId?: string
}

export interface Settings {
  /** Holidays the company does not observe: `${state}|${date}` keys. */
  holidaysOff: string[]
  /** People needed on a shift, overriding the store's default: `${storeId}|${shift}`. */
  needs: Record<string, number>
  /** Most annual leave days carried into the next year. */
  carryMax: number
}

export interface HrState {
  version: 1
  /** The Malaysia day the sample was made for. */
  anchor: ISODate
  /** Someone has changed something since the sample was made. */
  dirty: boolean
  people: Person[]
  comp: Compensation[]
  /** Annual leave carried in: `${year}|${personId}` → days. */
  carry: Record<string, number>
  leave: LeaveRequest[]
  claims: Claim[]
  /** `${personId}|${date}` */
  rosterEdits: Record<string, RosterEdit>
  /** `${town}|${weekStart}` */
  published: Record<string, { by: string; at: Stamp }>
  /** `${personId}|${date}` */
  attendance: Record<string, AttendanceEdit>
  runs: PayRun[]
  /** `${month}|${personId}` */
  payInputs: Record<string, PayInput>
  announcements: Announcement[]
  /** announcement id → ids of the people who have read it */
  reads: Record<string, string[]>
  journeys: Journey[]
  documents: DocumentRecord[]
  training: TrainingSession[]
  notices: Notice[]
  activity: ActivityLine[]
  settings: Settings
}
