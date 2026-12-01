/**
 * The people, from the CRM (`../Legendary_CRM/src/data/people.ts`): the same
 * names, usernames, roles and towns, taken from the client's hierarchy chart
 * and the username list in CRM Revision 2 and its fourth revision.
 *
 * Everything the CRM does not know is invented for the demo and marked so on
 * screen: join dates, birthdays, marital status, IC, bank and statutory
 * numbers. Numbers are only ever kept as their last four digits. The four
 * people with `invented: true` (two joiners, two leavers) are not on the
 * client's list at all; they exist so onboarding and turnover have something
 * to show without inventing events about real staff.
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

/**
 * One password for every demo login. Deliberately unlike the CRM's: the
 * usernames here are real, so the demo never publishes a rule that could be
 * tried against a live account.
 */
export const DEMO_PASSWORD = 'hrdemo2026'
export const demoPassword = (_username: string): string => DEMO_PASSWORD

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
  { id: 'vins', username: 'vinslim', name: 'Vins Lim', role: 'director', title: 'Director & Founder', joinedOn: '2015-03-02', age: [58, 64] },
  { id: 'davy', username: 'limdavy28', name: 'Lim Davy', role: 'md', title: 'Managing Director', joinedOn: '2015-03-02', age: [38, 45] },
  { id: 'chloe', username: 'chloechock', name: 'Chloe Chock', role: 'pa', title: 'PA to the Managing Director', joinedOn: '2021-08-02', age: [28, 34] },
  { id: 'kelly', username: 'kellytew', name: 'Kelly Tew', role: 'ops', title: 'Operational Manager', joinedOn: '2017-04-03', age: [36, 42] },
  { id: 'siew-fang', username: 'siewfang', name: 'Siew Fang', role: 'finance', joinedOn: '2018-06-04', age: [30, 46] },
  { id: 'ivvi', username: 'ivvichin', name: 'Ivvi Chin', role: 'finance', joinedOn: '2022-02-07', age: [26, 40] },
  { id: 'eunice', username: 'eunicelim', name: 'Eunice Lim', role: 'finance', joinedOn: '2023-09-04', age: [25, 38] },
  { id: 'an', username: 'xianan', name: 'Xi An', role: 'warehouse', joinedOn: '2016-10-03', age: [28, 50] },
  { id: 'loong', username: 'tianloong', name: 'Tian Loong', role: 'warehouse', joinedOn: '2019-05-06', age: [24, 48] },
  { id: 'low', username: 'lowchunhui', name: 'Low Chun Hui', role: 'warehouse', joinedOn: '2021-11-01', age: [24, 48] },
  { id: 'kim', username: 'kimlim', name: 'Kim Lim', role: 'warehouse', joinedOn: '2024-07-01', age: [22, 40] },
  { id: 'imran', username: 'imran', name: 'Imran', role: 'it', title: 'IT Administrator', joinedOn: '2026-08-01', age: [28, 40] },
]

const promoter = (
  username: string,
  name: string,
  town: Town,
  joinedOn: ISODate,
  extra: Partial<Seed> = {},
): Seed => ({ id: username, username, name, role: 'promoter', town, joinedOn, age: [21, 38], ...extra })

/** The 28 from the CRM, town by town in the CRM's order. */
const promoters: Seed[] = [
  promoter('teokoknian', 'Teo Kok Nian', 'KLIA', '2023-02-01'),
  promoter('tanshimin', 'Tan Shi Min', 'KLIA', '2023-02-01'),
  promoter('yongsetyee', 'Yong Set Yee', 'KLIA', '2023-08-14'),
  promoter('sayzhengqiang', 'Say Zheng Qiang', 'KLIA', '2024-03-04'),
  promoter('gohmeeling', 'Goh Mee Ling', 'KLIA', '2025-01-06'),
  promoter('chweehuining', 'Chwee Hui Ning', 'KLIA', '2025-09-01'),
  promoter('lookpohlei', 'Look Poh Lei', 'Langkawi', '2023-07-03'),
  promoter('tangwinnie', 'Tang Winnie', 'Langkawi', '2024-02-05'),
  promoter('quahchuen', 'Quah Chuen', 'Langkawi', '2025-05-05'),
  promoter('engellahii', 'Engella Hii', 'Kota Kinabalu', '2024-04-15'),
  promoter('siewziching', 'Siew Zi Ching', 'Genting Highlands', '2021-06-07'),
  promoter('ngmengxiang', 'Ng Meng Xiang', 'Genting Highlands', '2023-11-06'),
  promoter('leekwansern', 'Lee Kwan Sern', 'Kuala Lumpur', '2019-03-04'),
  promoter('limzhixuan', 'Lim Zhi Xuan', 'Kuala Lumpur', '2019-10-07'),
  promoter('tanjiwei', 'Tan Ji Wei', 'Kuala Lumpur', '2020-07-20'),
  promoter('eddielee', 'Eddie Lee', 'Kuala Lumpur', '2020-08-03'),
  promoter('limyongkent', 'Lim Yong Kent', 'Kuala Lumpur', '2021-04-05'),
  promoter('shannesslow', 'Shanness Low', 'Kuala Lumpur', '2022-01-10'),
  promoter('fonghaobin', 'Fong Hao Bin', 'Kuala Lumpur', '2022-09-05'),
  promoter('yapboonming', 'Yap Boon Ming', 'Kuala Lumpur', '2023-05-02'),
  promoter('desmondchang', 'Desmond Chang', 'Kuala Lumpur', '2024-01-08'),
  promoter('gohzixuan', 'Goh Zi Xuan', 'Kuala Lumpur', '2024-10-01'),
  promoter('chanqijun', 'Chan Qi Jun', 'Kuala Lumpur', '2025-11-17'),
  // Probation ended on 17 November 2026 and nobody has confirmed the job yet.
  promoter('danzeltan', 'Danzel Tan', 'Kuala Lumpur', '2026-08-17', { confirmPending: true }),
  // Added to the CRM in the client's fourth revision: the newest on the team.
  promoter('thongguehling', 'Thong Gueh Ling', 'Kuala Lumpur', '2026-09-28'),
  promoter('khookwoktsu', 'Khoo Kwok Tsu', 'Melaka', '2018-01-15'),
  promoter('chewyingtian', 'Chew Ying Tian', 'Melaka', '2020-03-02'),
  promoter('kokchewling', 'Kok Chew Ling', 'Melaka', '2023-06-05'),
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
