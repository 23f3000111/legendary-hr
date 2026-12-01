/**
 * Who may do what, from the client's hierarchy chart and the HR decisions of
 * 1 December 2026.
 *
 *   Victor ......... sees everything, pay included; changes nothing
 *   Daniel ......... everything; approves pay runs; covers Karen
 *   Clara ........ people, documents, onboarding, notices, training, settings
 *   Karen ........ rosters, attendance, approvals; never others' pay
 *   Finance ...... pay runs and paying claims
 *   Ian ........ logins and settings; reads the activity log; never pay
 *   Everyone ..... their own clock, leave, claims and payslips
 */
import type { ISODate, Person, Role } from './types'

export interface Capability {
  /** Sees everyone's records, not only their own. */
  viewAll: boolean
  /** Sees other people's pay. */
  seePay: boolean
  /** Read-only roles get no action anywhere. */
  canEdit: boolean
  managePeople: boolean
  manageRoster: boolean
  /** Approves leave, claims, overtime and corrections (for their people). */
  approve: boolean
  runPayroll: boolean
  approvePayroll: boolean
  payClaims: boolean
  post: boolean
  viewActivity: boolean
  manageSettings: boolean
  manageLogins: boolean
}

const none: Capability = {
  viewAll: false, seePay: false, canEdit: true, managePeople: false, manageRoster: false, approve: false,
  runPayroll: false, approvePayroll: false, payClaims: false, post: false, viewActivity: false,
  manageSettings: false, manageLogins: false,
}

const CAPABILITY: Record<Role, Capability> = {
  director: { ...none, viewAll: true, seePay: true, canEdit: false, viewActivity: true },
  md: {
    viewAll: true, seePay: true, canEdit: true, managePeople: true, manageRoster: true, approve: true,
    runPayroll: true, approvePayroll: true, payClaims: true, post: true, viewActivity: true,
    manageSettings: true, manageLogins: true,
  },
  pa: {
    ...none, viewAll: true, seePay: true, managePeople: true, post: true, viewActivity: true,
    manageSettings: true, manageLogins: true,
  },
  ops: { ...none, viewAll: true, manageRoster: true, approve: true, post: true },
  finance: { ...none, viewAll: true, seePay: true, runPayroll: true, payClaims: true },
  warehouse: none,
  promoter: none,
  it: { ...none, viewAll: true, manageSettings: true, manageLogins: true, viewActivity: true },
}

export const can = (role: Role): Capability => CAPABILITY[role]

/** Where each role lands after signing in. */
export const HOME: Record<Role, string> = {
  director: '/home',
  md: '/home',
  pa: '/home',
  ops: '/home',
  finance: '/home',
  it: '/home',
  warehouse: '/me',
  promoter: '/me',
}

const firstWithRole = (people: Person[], role: Role) => people.find((p) => p.role === role && p.status !== 'left') ?? null

/** Who normally decides this person's requests. */
export function primaryApprover(person: Person, people: Person[]): Person | null {
  switch (person.role) {
    case 'promoter':
    case 'warehouse':
    case 'finance':
      return firstWithRole(people, 'ops')
    case 'ops':
    case 'pa':
      return firstWithRole(people, 'md')
    default:
      return null
  }
}

/** Who decides this person's requests on `date`: Daniel covers while Karen is away. */
export function approverFor(
  person: Person,
  people: Person[],
  isAway: (id: string, date: ISODate) => boolean,
  date: ISODate,
): Person | null {
  const primary = primaryApprover(person, people)
  if (primary && primary.role === 'ops' && isAway(primary.id, date)) return firstWithRole(people, 'md')
  return primary
}

/** Whether `viewer` may decide `requester`'s leave, claims, overtime or corrections. */
export function canApprove(
  viewer: Person,
  requester: Person,
  people: Person[],
  isAway: (id: string, date: ISODate) => boolean,
  date: ISODate,
): boolean {
  if (viewer.id === requester.id || !can(viewer.role).canEdit || !can(viewer.role).approve) return false
  if (viewer.role === 'md') return requester.role !== 'md' && requester.role !== 'director'
  return approverFor(requester, people, isAway, date)?.id === viewer.id || primaryApprover(requester, people)?.id === viewer.id
}

export const canSeePayOf = (viewer: Person, target: Person): boolean =>
  viewer.id === target.id || can(viewer.role).seePay
