/**
 * The checklists for someone joining and someone leaving. Each task names
 * who does it: Clara for papers and training, Karen for the counter, Finance
 * for statutory and final pay, Ian for logins (Ian sets up CRM logins today).
 */
import type { JourneyKind, JourneyTask, Person, Stamp, TaskOwner } from '../domain/types'

type Template = [id: string, label: string, owner: TaskOwner, airportOnly?: boolean]

const JOINING: Template[] = [
  ['offer', 'Offer letter signed and returned', 'clara'],
  ['papers', 'IC, bank account and next of kin received', 'clara'],
  ['statutory', 'Registered with EPF, SOCSO and EIS', 'finance'],
  ['hr-login', 'HR app login set up', 'ian'],
  ['crm-login', 'CRM login set up for the right town', 'ian'],
  ['uniform', 'Uniform and name tag ready', 'karen'],
  ['pass', 'Airport pass applied for', 'karen', true],
  ['product', 'Product training: the fragrances', 'clara'],
  ['crm-training', 'CRM training: recording a sale and closing the day', 'clara'],
  ['roster', 'First week on the roster', 'karen'],
  ['probation', 'Probation review booked for three months in', 'clara'],
]

const LEAVING: Template[] = [
  ['letter', 'Resignation letter received', 'clara'],
  ['last-day', 'Last day agreed, with the notice period', 'clara'],
  ['roster', 'Off the roster after the last day', 'karen'],
  ['returns', 'Uniform, name tag and any pass returned', 'karen', false],
  ['final-pay', 'Final pay worked out, unused leave included', 'finance'],
  ['crm-login', 'CRM login closed', 'ian'],
  ['hr-login', 'HR app login closed on the last day', 'ian'],
  ['exit', 'Exit conversation', 'clara'],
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
  clara: 'Clara',
  karen: 'Karen',
  finance: 'Finance',
  ian: 'Ian',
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
