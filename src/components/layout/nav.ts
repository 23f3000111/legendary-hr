import type { IconName } from '../ui/icons'
import type { Role } from '../../domain/types'

export interface NavItem {
  to: string
  label: string
  icon: IconName
  /** Under "More": a page used now and then. */
  secondary?: boolean
  end?: boolean
}

const home: NavItem = { to: '/home', label: 'Home', icon: 'home' }
const people: NavItem = { to: '/people', label: 'People', icon: 'users' }
const roster: NavItem = { to: '/roster', label: 'Roster', icon: 'calendar' }
const attendance: NavItem = { to: '/attendance', label: 'Attendance', icon: 'clock' }
const leave: NavItem = { to: '/leave', label: 'Leave', icon: 'sun' }
const claims: NavItem = { to: '/claims', label: 'Claims', icon: 'receipt' }
const payroll: NavItem = { to: '/payroll', label: 'Payroll', icon: 'coins' }
const onboarding: NavItem = { to: '/onboarding', label: 'Joining & leaving', icon: 'userPlus' }
const notices: NavItem = { to: '/notices', label: 'Notices', icon: 'megaphone' }
const reports: NavItem = { to: '/reports', label: 'Reports', icon: 'chart' }
const activity: NavItem = { to: '/activity', label: 'Activity', icon: 'list' }
const settings: NavItem = { to: '/settings', label: 'Settings', icon: 'gear' }
const logins: NavItem = { to: '/logins', label: 'Logins', icon: 'lock' }

const more = (...items: NavItem[]) => items.map((i) => ({ ...i, secondary: true }))

const leadership = [home, people, roster, attendance, leave, payroll, ...more(claims, onboarding, notices, reports, activity, settings)]

/** Each role's pills, most used first, the rest under More. */
export const NAV: Record<Role, NavItem[]> = {
  director: leadership,
  md: leadership,
  pa: [home, people, leave, onboarding, notices, ...more(roster, attendance, claims, payroll, reports, activity, settings, logins)],
  ops: [home, roster, attendance, leave, claims, ...more(people, onboarding, notices, reports)],
  finance: [home, payroll, claims, people, ...more(leave, reports, notices)],
  it: [home, people, logins, activity, settings, ...more(notices)],
  promoter: [
    { to: '/me', label: 'Today', icon: 'home', end: true },
    { to: '/me/roster', label: 'My roster', icon: 'calendar' },
    { to: '/me/leave', label: 'Leave', icon: 'sun' },
    { to: '/me/claims', label: 'Claims', icon: 'receipt' },
    { to: '/me/payslips', label: 'Payslips', icon: 'coins' },
    notices,
  ],
  warehouse: [
    { to: '/me', label: 'Today', icon: 'home', end: true },
    { to: '/me/leave', label: 'Leave', icon: 'sun' },
    { to: '/me/claims', label: 'Claims', icon: 'receipt' },
    { to: '/me/payslips', label: 'Payslips', icon: 'coins' },
    notices,
  ],
}

/** Every page a role may open, for the route guard and the jump-to box. */
export const allowedPaths = (role: Role): string[] => [
  ...NAV[role].map((i) => i.to),
  '/me',
  '/me/leave',
  '/me/claims',
  '/me/payslips',
  '/me/roster',
  '/me/profile',
  '/notices',
]
