/**
 * The checklists for someone joining and someone leaving. Each task names
 * who does it: Chloe for papers and training, Kelly for the counter, Finance
 * for statutory and final pay, Imran for logins (Imran sets up CRM logins today).
 */
import type { JourneyKind, JourneyTask, Person, Stamp, TaskOwner } from '../domain/types'

type Template = [id: string, label: string, owner: TaskOwner, airportOnly?: boolean]

const JOINING: Template[] = [
  ['offer', 'Offer letter signed and returned', 'chloe'],
  ['papers', 'IC, bank account and next of kin received', 'chloe'],
  ['statutory', 'Registered with EPF, SOCSO and EIS', 'finance'],
  ['hr-login', 'HR app login set up', 'imran'],
  ['crm-login', 'CRM login set up for the right town', 'imran'],
  ['uniform', 'Uniform and name tag ready', 'kelly'],
  ['pass', 'Airport pass applied for', 'kelly', true],
  ['product', 'Product training: the fragrances', 'chloe'],
  ['crm-training', 'CRM training: recording a sale and closing the day', 'chloe'],
  ['roster', 'First week on the roster', 'kelly'],
  ['probation', 'Probation review booked for three months in', 'chloe'],
]

const LEAVING: Template[] = [
  ['letter', 'Resignation letter received', 'chloe'],
  ['last-day', 'Last day agreed, with the notice period', 'chloe'],
  ['roster', 'Off the roster after the last day', 'kelly'],
  ['returns', 'Uniform, name tag and any pass returned', 'kelly', false],
  ['final-pay', 'Final pay worked out, unused leave included', 'finance'],
  ['crm-login', 'CRM login closed', 'imran'],
  ['hr-login', 'HR app login closed on the last day', 'imran'],
  ['exit', 'Exit conversation', 'chloe'],
]

const AIRPORT_TOWNS = ['KLIA', 'Langkawi']

export const isAirport = (p: Person): boolean => !!p.town && AIRPORT_TOWNS.includes(p.town)

/** The tasks for this person: the airport pass only where there is an airport. */
export function journeyTasks(kind: JourneyKind, person: Person): JourneyTask[] {
  const list = kind === 'joining' ? JOINING : LEAVING
  return list
    .filter(([, , , airportOnly]) => !airportOnly || isAirport(person))
    .map(([id, label, owner]) => ({ id, label, owner }))
}

export const OWNER_LABEL: Record<TaskOwner, string> = {
  chloe: 'Chloe',
  kelly: 'Kelly',
  finance: 'Finance',
  imran: 'Imran',
}

/** Marks the first `n` tasks done, for the sample. */
export function doneUpTo(tasks: JourneyTask[], n: number, by: (t: JourneyTask) => string, at: Stamp): JourneyTask[] {
  return tasks.map((t, i) => (i < n ? { ...t, doneBy: by(t), doneAt: at } : t))
}

/**
 * The Employment Act's minimum notice by service (section 12): under two
 * years 4 weeks, two to five years 6 weeks, five years or more 8 weeks.
 */
export const noticeWeeks = (years: number): number => (years < 2 ? 4 : years < 5 ? 6 : 8)
