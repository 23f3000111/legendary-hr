/**
 * Malaysia dates and clocks.
 *
 * All arithmetic runs on UTC noon, so no time zone or daylight saving rule
 * anywhere can move a day. Legendary is on Malaysia time (UTC+8, no daylight
 * saving); the developer's computer is on India time, which is why "today"
 * is always read through `Asia/Kuala_Lumpur` and never from `new Date()`
 * directly.
 */
import type { Clock, ISODate, Month, Stamp } from './types'

const MY = 'Asia/Kuala_Lumpur'

const ymd = new Intl.DateTimeFormat('en-CA', {
  timeZone: MY,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

const hm = new Intl.DateTimeFormat('en-GB', {
  timeZone: MY,
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

/** Today's date in Malaysia. */
export const todayMY = (now: Date = new Date()): ISODate => ymd.format(now)

/** Minutes since midnight in Malaysia. */
export function nowMinutesMY(now: Date = new Date()): number {
  const [h, m] = hm.format(now).split(':').map(Number)
  return h * 60 + m
}

const toUtcNoon = (d: ISODate): Date => {
  const [y, m, day] = d.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, day, 12))
}

const fromUtc = (dt: Date): ISODate => dt.toISOString().slice(0, 10)

const DAY_MS = 86_400_000

export const addDays = (d: ISODate, n: number): ISODate =>
  fromUtc(new Date(toUtcNoon(d).getTime() + n * DAY_MS))

/** Whole days from `a` to `b`: positive when `b` is later. */
export const daysBetween = (a: ISODate, b: ISODate): number =>
  Math.round((toUtcNoon(b).getTime() - toUtcNoon(a).getTime()) / DAY_MS)

/** 0 Sunday to 6 Saturday. */
export const weekday = (d: ISODate): number => toUtcNoon(d).getUTCDay()

/** The Monday of the week `d` falls in. Weeks run Monday to Sunday. */
export const weekStart = (d: ISODate): ISODate => addDays(d, -((weekday(d) + 6) % 7))

/** Every day from `from` to `to`, both included. */
export function eachDay(from: ISODate, to: ISODate): ISODate[] {
  const out: ISODate[] = []
  for (let d = from; d <= to; d = addDays(d, 1)) out.push(d)
  return out
}

export const monthOf = (d: ISODate): Month => d.slice(0, 7)

/** 1 for January to 12 for December. */
export const monthIndex = (m: Month): number => Number(m.slice(5, 7))

export function addMonths(m: Month, n: number): Month {
  const [y, mo] = m.split('-').map(Number)
  const total = y * 12 + (mo - 1) + n
  return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, '0')}`
}

export const firstDayOf = (m: Month): ISODate => `${m}-01`

export const lastDayOf = (m: Month): ISODate => addDays(firstDayOf(addMonths(m, 1)), -1)

/** `d` moved by whole months; a day the target month lacks becomes its last. */
export function addMonthsTo(d: ISODate, n: number): ISODate {
  const target = addMonths(monthOf(d), n)
  const last = lastDayOf(target)
  const day = `${target}-${d.slice(8, 10)}`
  return day > last ? last : day
}

export const monthDays = (m: Month): ISODate[] => eachDay(firstDayOf(m), lastDayOf(m))

export const yearOf = (d: ISODate | Month): number => Number(d.slice(0, 4))

// ── Service and age ────────────────────────────────────────────────────────

/** Whole calendar months from `from` to `on`, counting a month once its day comes round. */
export function completedMonths(from: ISODate, on: ISODate): number {
  const [fy, fm, fd] = from.split('-').map(Number)
  const [oy, om, od] = on.split('-').map(Number)
  let months = (oy - fy) * 12 + (om - fm)
  if (od < fd) months -= 1
  return Math.max(0, months)
}

export const completedYears = (from: ISODate, on: ISODate): number =>
  Math.floor(completedMonths(from, on) / 12)

export const ageOn = (dob: ISODate, on: ISODate): number => completedYears(dob, on)

// ── Clocks ─────────────────────────────────────────────────────────────────

export function clockToMin(c: Clock): number {
  const [h, m] = c.split(':').map(Number)
  return h * 60 + m
}

export function minToClock(n: number): Clock {
  const clamped = Math.max(0, Math.min(24 * 60 - 1, Math.round(n)))
  return `${String(Math.floor(clamped / 60)).padStart(2, '0')}:${String(clamped % 60).padStart(2, '0')}`
}

/** A Malaysia date and clock as an instant. */
export const stamp = (d: ISODate, c: Clock): Stamp => `${d}T${c}:00+08:00`

/** Right now, as a Malaysia stamp. */
export const nowStamp = (now: Date = new Date()): Stamp =>
  stamp(todayMY(now), minToClock(nowMinutesMY(now)))

// ── How they read ──────────────────────────────────────────────────────────

export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const MONTHS_LONG = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]
export const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
export const DAYS_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

/** `1 Dec 2026` */
export function formatDate(d: ISODate): string {
  const [y, m, day] = d.split('-').map(Number)
  return `${day} ${MONTHS[m - 1]} ${y}`
}

/** `Tue 1 Dec` */
export function formatDay(d: ISODate): string {
  const [, m, day] = d.split('-').map(Number)
  return `${DAYS[weekday(d)]} ${day} ${MONTHS[m - 1]}`
}

/** `1 Dec` */
export function formatShort(d: ISODate): string {
  const [, m, day] = d.split('-').map(Number)
  return `${day} ${MONTHS[m - 1]}`
}

export const dayName = (d: ISODate): string => DAYS[weekday(d)]

/** `November 2026` */
export function formatMonth(m: Month): string {
  return `${MONTHS_LONG[monthIndex(m) - 1]} ${m.slice(0, 4)}`
}

/** `Nov` */
export const monthShort = (m: Month): string => MONTHS[monthIndex(m) - 1]

/** `9:57 am` */
export function formatClock(c: Clock): string {
  const [h, m] = c.split(':').map(Number)
  const suffix = h < 12 ? 'am' : 'pm'
  const hour = h % 12 === 0 ? 12 : h % 12
  return `${hour}:${String(m).padStart(2, '0')} ${suffix}`
}

/** `1 Dec 2026, 9:57 am` */
export function formatStamp(s: Stamp): string {
  return `${formatDate(s.slice(0, 10))}, ${formatClock(s.slice(11, 16))}`
}

/** A range of days the way a person says it: `1 to 3 Dec 2026`. */
export function formatRange(from: ISODate, to: ISODate): string {
  if (from === to) return formatDate(from)
  const [fy, fm, fd] = from.split('-').map(Number)
  const [ty, tm, td] = to.split('-').map(Number)
  if (fy === ty && fm === tm) return `${fd} to ${td} ${MONTHS[tm - 1]} ${ty}`
  if (fy === ty) return `${fd} ${MONTHS[fm - 1]} to ${td} ${MONTHS[tm - 1]} ${ty}`
  return `${formatDate(from)} to ${formatDate(to)}`
}

/** Hours as a person writes them: `7.5 h`, `30 min`. */
export function formatHours(minutes: number): string {
  if (minutes < 60) return `${minutes} min`
  const h = minutes / 60
  return `${Number.isInteger(h) ? h : h.toFixed(1)} h`
}
