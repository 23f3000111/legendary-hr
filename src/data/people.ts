/**
 * The people in the demo. Every name and username is invented; the shape is
 * Legendary's: leadership, Finance and the warehouse at head office, and
 * promoters who rotate between the counters of their own town.
 *
 * Everything else is invented too and marked so on screen: join dates,
 * birthdays, marital status, IC, bank and statutory numbers, the last two
 * kept only as their last four digits. The four people with
 * `invented: true` are the joiners and leavers the onboarding and turnover
 * screens show.
 */
import type { Accent, Department, ISODate, Person, Role, Town } from '../domain/types'
import { addDays, addMonthsTo, weekday } from '../domain/dates'
import { between, chance, pick } from '../domain/rng'
import { TOWN_STATE } from './stores'

export const ROLE_LABEL: Record<Role, string> = {
  director: 'Director (Founder)',
  md: 'Managing Director',
  pa: 'PA to the MD',
  ops: 'Operational Manager',
  finance: 'Finance',
  warehouse: 'Warehouse',
  promoter: 'Store Promoter',
  it: 'IT',
}

export const DEPARTMENT_OF: Record<Role, Department> = {
  director: 'Leadership',
  md: 'Leadership',
  pa: 'Leadership',
  ops: 'Leadership',
  finance: 'Finance',
  warehouse: 'Warehouse',
  promoter: 'Stores',
  it: 'IT',
}

const ACCENT_OF: Record<Department, Accent> = {
  Leadership: 'violet',
  Finance: 'sky',
  Warehouse: 'teal',
  Stores: 'emerald',
  IT: 'sky',
}

/** The CRM's demo password rule, so a walkthrough uses the same habit in both. */
export const demoPassword = (username: string): string => `Start-${username.slice(0, 5)}-26`

export const initialsOf = (name: string): string =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('') || '??'

interface Seed {
  id: string
  username: string
  name: string
  role: Role
  title?: string
  town?: Town
  joinedOn: ISODate
  /** Age on 1 December 2026, for the invented birthday. */
  age: [number, number]
  invented?: boolean
  status?: Person['status']
  leftOn?: ISODate
  confirmPending?: boolean
}

const headOffice: Seed[] = [
  { id: 'victor', username: 'victorlau', name: 'Victor Lau', role: 'director', title: 'Director & Founder', joinedOn: '2015-03-02', age: [58, 64] },
  { id: 'daniel', username: 'danielong', name: 'Daniel Ong', role: 'md', title: 'Managing Director', joinedOn: '2015-03-02', age: [38, 45] },
  { id: 'clara', username: 'clarateh', name: 'Clara Teh', role: 'pa', title: 'PA to the Managing Director', joinedOn: '2021-08-02', age: [28, 34] },
  { id: 'karen', username: 'karenyap', name: 'Karen Yap', role: 'ops', title: 'Operational Manager', joinedOn: '2017-04-03', age: [36, 42] },
  { id: 'serene', username: 'serenekoh', name: 'Serene Koh', role: 'finance', joinedOn: '2018-06-04', age: [30, 46] },
  { id: 'nadia', username: 'nadiarahim', name: 'Nadia Rahim', role: 'finance', joinedOn: '2022-02-07', age: [26, 40] },
  { id: 'joanne', username: 'joanneleong', name: 'Joanne Leong', role: 'finance', joinedOn: '2023-09-04', age: [25, 38] },
  { id: 'ravi', username: 'ravikumar', name: 'Ravi Kumar', role: 'warehouse', joinedOn: '2016-10-03', age: [28, 50] },
  { id: 'hafiz', username: 'hafizosman', name: 'Hafiz Osman', role: 'warehouse', joinedOn: '2019-05-06', age: [24, 48] },
  { id: 'weijie', username: 'chongweijie', name: 'Chong Wei Jie', role: 'warehouse', joinedOn: '2021-11-01', age: [24, 48] },
  { id: 'arun', username: 'arunraj', name: 'Arun Raj', role: 'warehouse', joinedOn: '2024-07-01', age: [22, 40] },
  { id: 'ian', username: 'ian', name: 'Ian Wong', role: 'it', title: 'IT Administrator', joinedOn: '2026-08-01', age: [28, 40] },
]

const promoter = (
  username: string,
  name: string,
  town: Town,
  joinedOn: ISODate,
  extra: Partial<Seed> = {},
): Seed => ({ id: username, username, name, role: 'promoter', town, joinedOn, age: [21, 38], ...extra })

/** The 28 promoters, town by town. */
const promoters: Seed[] = [
  promoter('jaredlim', 'Jared Lim', 'KLIA', '2023-02-01'),
  promoter('aishahkamal', 'Aishah Kamal', 'KLIA', '2023-02-01'),
  promoter('brandonchew', 'Brandon Chew', 'KLIA', '2023-08-14'),
  promoter('priyamenon', 'Priya Menon', 'KLIA', '2024-03-04'),
  promoter('wendytan', 'Wendy Tan', 'KLIA', '2025-01-06'),
  promoter('syafiqrahman', 'Syafiq Rahman', 'KLIA', '2025-09-01'),
  promoter('amirahzain', 'Amirah Zain', 'Langkawi', '2023-07-03'),
  promoter('kennethlee', 'Kenneth Lee', 'Langkawi', '2024-02-05'),
  promoter('nurulhuda', 'Nurul Huda', 'Langkawi', '2025-05-05'),
  promoter('gracechong', 'Grace Chong', 'Kota Kinabalu', '2024-04-15'),
  promoter('melissawong', 'Melissa Wong', 'Genting Highlands', '2021-06-07'),
  promoter('faizalhamid', 'Faizal Hamid', 'Genting Highlands', '2023-11-06'),
  promoter('ryanteo', 'Ryan Teo', 'Kuala Lumpur', '2019-03-04'),
  promoter('cherylng', 'Cheryl Ng', 'Kuala Lumpur', '2019-10-07'),
  promoter('haziqazman', 'Haziq Azman', 'Kuala Lumpur', '2020-07-20'),
  promoter('kavithanair', 'Kavitha Nair', 'Kuala Lumpur', '2020-08-03'),
  promoter('marcusho', 'Marcus Ho', 'Kuala Lumpur', '2021-04-05'),
  promoter('sarahlim', 'Sarah Lim', 'Kuala Lumpur', '2022-01-10'),
  promoter('danishiskandar', 'Danish Iskandar', 'Kuala Lumpur', '2022-09-05'),
  promoter('felicialoh', 'Felicia Loh', 'Kuala Lumpur', '2023-05-02'),
  promoter('alvinchua', 'Alvin Chua', 'Kuala Lumpur', '2024-01-08'),
  promoter('zarinaismail', 'Zarina Ismail', 'Kuala Lumpur', '2024-10-01'),
  promoter('ethanyeo', 'Ethan Yeo', 'Kuala Lumpur', '2025-11-17'),
  // Probation ended on 17 November 2026 and nobody has confirmed the job yet.
  promoter('vanessatay', 'Vanessa Tay', 'Kuala Lumpur', '2026-08-17', { confirmPending: true }),
  // The newest on the team.
  promoter('irfanhakim', 'Irfan Hakim', 'Kuala Lumpur', '2026-09-28'),
  promoter('joshuaang', 'Joshua Ang', 'Melaka', '2018-01-15'),
  promoter('rachelsee', 'Rachel See', 'Melaka', '2020-03-02'),
  promoter('hidayahnoor', 'Hidayah Noor', 'Melaka', '2023-06-05'),
]

/**
 * Rest days handed out in this order within a town: weekdays first, since
 * weekends sell the most, and never two of a small team on the same day.
 */
const REST_ORDER = [2, 3, 1, 4, 5, 0, 2, 3, 1, 4, 5, 6, 0]

/** The Monday at least ten days after `today`: when the invented joiners start. */
function joinersStart(today: ISODate): ISODate {
  let d = addDays(today, 10)
  while (weekday(d) !== 1) d = addDays(d, 1)
  return d
}

function invented(today: ISODate): Seed[] {
  const start = joinersStart(today)
  return [
    promoter('nuraina', 'Nur Aina Hassan', 'Melaka', start, { id: 'nur-aina', invented: true, status: 'joining' }),
    promoter('tanmeixin', 'Tan Mei Xin', 'Melaka', start, { id: 'tan-mei-xin', invented: true, status: 'joining' }),
    promoter('farahizzati', 'Farah Izzati', 'KLIA', '2024-05-06', {
      id: 'farah-izzati', invented: true, status: 'left', leftOn: '2026-03-31',
    }),
    promoter('jasonwong', 'Jason Wong', 'Kuala Lumpur', '2022-03-07', {
      id: 'jason-wong', invented: true, status: 'left', leftOn: '2026-07-15',
    }),
  ]
}

const BANKS = ['Maybank', 'CIMB Bank', 'Public Bank', 'RHB Bank', 'Hong Leong Bank']

const digits4 = (key: string) => String(between(key, 1000, 9999))

/** An invented birthday that makes the person `age` on 1 December 2026. */
function birthday(key: string, age: number): ISODate {
  const month = between(`${key}|m`, 1, 12)
  const day = between(`${key}|d`, 1, 28)
  const notYet = month === 12 && day > 1
  return `${2026 - age - (notYet ? 1 : 0)}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

function toPerson(s: Seed, restDay: number | undefined, today: ISODate): Person {
  const k = (field: string) => `${s.id}|${field}`
  const department = DEPARTMENT_OF[s.role]
  const married = chance(k('married'), s.role === 'promoter' ? 0.28 : 0.6)
  const isPromoter = s.role === 'promoter'
  const isEmployee = s.role !== 'it'
  const probationEndsOn = addMonthsTo(s.joinedOn, 3)
  const status = s.status ?? 'active'
  const pastProbation = probationEndsOn <= today

  return {
    id: s.id,
    username: s.username,
    name: s.name,
    initials: initialsOf(s.name),
    role: s.role,
    title:
      s.title ??
      (s.role === 'finance'
        ? 'Finance Executive'
        : s.role === 'warehouse'
          ? 'Warehouse Assistant'
          : ROLE_LABEL[s.role]),
    department,
    email: `${s.username}@legendary.com.my`,
    phone: `+60 1• ••• ${digits4(k('phone'))}`,
    ...(s.town ? { town: s.town } : {}),
    state: s.town ? TOWN_STATE[s.town] : 'SGR',
    pattern: isPromoter ? 'roster' : s.role === 'warehouse' ? 'warehouse' : isEmployee ? 'office' : 'none',
    ...(restDay !== undefined ? { restDay } : {}),
    clocks: isPromoter || s.role === 'warehouse' || s.role === 'finance',
    payroll: isEmployee && s.role !== 'director' && s.role !== 'md',
    employee: isEmployee,
    ...(s.role === 'it' ? { hidden: true } : {}),
    ...(s.invented ? { invented: true } : {}),
    status,
    joinedOn: s.joinedOn,
    ...(s.leftOn ? { leftOn: s.leftOn } : {}),
    probationEndsOn,
    ...(pastProbation && !s.confirmPending && status !== 'joining' ? { confirmedOn: probationEndsOn } : {}),
    dateOfBirth: birthday(k('dob'), between(k('age'), s.age[0], s.age[1])),
    icLast4: digits4(k('ic')),
    marital: married ? 'married' : 'single',
    spouseWorking: married && chance(k('spouse'), 0.7),
    children: married ? between(k('kids'), 0, 3) : 0,
    bankName: pick(k('bank'), BANKS),
    bankLast4: digits4(k('acct')),
    epfNo: `•••• ${digits4(k('epf'))}`,
    socsoNo: `•••• ${digits4(k('socso'))}`,
    taxNo: `SG •••• ${digits4(k('tax'))}`,
    emergencyName: '',
    emergencyRelation: '',
    emergencyPhone: '',
    accent: ACCENT_OF[department],
  }
}

/** Everyone, the client's 40 first, then the four invented people. */
export function seedPeople(today: ISODate): Person[] {
  const seeds = [...headOffice, ...promoters, ...invented(today)]
  const nextInTown = new Map<Town, number>()
  return seeds.map((s) => {
    let rest: number | undefined
    if (s.town) {
      const n = nextInTown.get(s.town) ?? 0
      rest = REST_ORDER[n % REST_ORDER.length]
      nextInTown.set(s.town, n + 1)
    }
    return toPerson(s, rest, today)
  })
}
