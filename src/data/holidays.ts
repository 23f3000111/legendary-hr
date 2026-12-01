/**
 * Public holidays in the six states Legendary works in, for 2026 and 2027.
 *
 * Gathered on 1 December 2026 from the published lists (officeholidays.com,
 * which follows the gazette notices). Islamic dates are as gazetted and can
 * move on the sighting of the moon. The 2027 list did not yet carry the
 * replacement days for holidays that fall on a Sunday: check the gazette
 * before December's roster for 2027 is published. Settings lets HR switch
 * off any holiday the company does not observe.
 */
import type { Holiday, ISODate, StateCode } from '../domain/types'

const ALL: StateCode[] = ['KUL', 'SGR', 'PHG', 'MLK', 'KDH', 'SBH']
const NOT_KEDAH: StateCode[] = ['KUL', 'SGR', 'PHG', 'MLK', 'SBH']

const h = (date: ISODate, name: string, states: StateCode[] = ALL): Holiday => ({ date, name, states })

export const HOLIDAYS: Holiday[] = [
  // ── December 2025, for January's pay run (it pays December's overtime) ──
  h('2025-12-11', "Sultan of Selangor's Birthday", ['SGR']),
  h('2025-12-24', 'Christmas Eve', ['SBH']),
  h('2025-12-25', 'Christmas Day'),

  // ── 2026 ────────────────────────────────────────────────────────────────
  h('2026-01-01', "New Year's Day", NOT_KEDAH),
  h('2026-01-17', 'Israk and Mikraj', ['KDH']),
  h('2026-02-01', 'Thaipusam', ['KUL', 'SGR', 'KDH']),
  h('2026-02-02', 'Federal Territory Day', ['KUL']),
  h('2026-02-02', 'Thaipusam holiday', ['SGR']),
  h('2026-02-03', 'Thaipusam holiday', ['KUL']),
  h('2026-02-17', 'Chinese New Year'),
  h('2026-02-18', 'Chinese New Year, second day'),
  h('2026-02-19', 'Beginning of Ramadan', ['KDH']),
  h('2026-02-20', 'Declaration of Independence Day', ['MLK']),
  h('2026-03-07', 'Nuzul Al-Quran', ['KUL', 'SGR', 'PHG']),
  h('2026-03-20', 'Hari Raya Aidilfitri holiday'),
  h('2026-03-21', 'Hari Raya Aidilfitri'),
  h('2026-03-22', 'Hari Raya Aidilfitri, second day'),
  h('2026-03-23', 'Hari Raya Aidilfitri holiday'),
  h('2026-03-24', 'Hari Raya Aidilfitri holiday', ['MLK']),
  h('2026-04-03', 'Good Friday', ['SBH']),
  h('2026-04-15', 'Melaka Historical City Day', ['MLK']),
  h('2026-05-01', 'Labour Day'),
  h('2026-05-22', 'Hari Hol Pahang', ['PHG']),
  h('2026-05-27', 'Hari Raya Haji'),
  h('2026-05-28', 'Hari Raya Haji, second day', ['KDH']),
  h('2026-05-30', 'Pesta Kaamatan', ['SBH']),
  h('2026-05-31', 'Pesta Kaamatan, second day', ['SBH']),
  h('2026-05-31', 'Wesak Day'),
  h('2026-06-01', "Agong's Birthday"),
  h('2026-06-17', 'Awal Muharram'),
  h('2026-07-05', "Sultan of Kedah's Birthday", ['KDH']),
  h('2026-07-31', "Sultan of Pahang's Birthday", ['PHG']),
  h('2026-08-24', "Governor of Melaka's Birthday", ['MLK']),
  h('2026-08-25', 'Maulidur Rasul'),
  h('2026-08-31', 'National Day'),
  h('2026-09-01', 'Selangor public holiday', ['SGR']),
  h('2026-09-16', 'Malaysia Day'),
  h('2026-10-26', "Sultan of Selangor's Silver Jubilee", ['SGR']),
  h('2026-11-08', 'Deepavali'),
  h('2026-11-09', 'Deepavali holiday', NOT_KEDAH),
  h('2026-11-16', 'Special public holiday', ['MLK']),
  h('2026-12-11', "Sultan of Selangor's Birthday", ['SGR']),
  h('2026-12-24', 'Christmas Eve', ['SBH']),
  h('2026-12-25', 'Christmas Day'),

  // ── 2027 ────────────────────────────────────────────────────────────────
  h('2027-01-01', "New Year's Day", NOT_KEDAH),
  h('2027-01-06', 'Israk and Mikraj', ['KDH']),
  h('2027-01-22', 'Thaipusam', ['KUL', 'SGR']),
  h('2027-02-01', 'Federal Territory Day', ['KUL']),
  h('2027-02-06', 'Chinese New Year'),
  h('2027-02-07', 'Chinese New Year, second day'),
  h('2027-02-08', 'Beginning of Ramadan', ['KDH']),
  h('2027-02-20', 'Declaration of Independence Day', ['MLK']),
  h('2027-02-24', 'Nuzul Al-Quran', ['KUL', 'SGR', 'PHG']),
  h('2027-03-10', 'Hari Raya Aidilfitri'),
  h('2027-03-11', 'Hari Raya Aidilfitri, second day'),
  h('2027-03-12', 'Hari Raya Aidilfitri holiday', ['MLK']),
  h('2027-03-26', 'Good Friday', ['SBH']),
  h('2027-03-30', "Governor of Sabah's Birthday", ['SBH']),
  h('2027-04-15', 'Melaka Historical City Day', ['MLK']),
  h('2027-05-01', 'Labour Day'),
  h('2027-05-17', 'Hari Raya Haji'),
  h('2027-05-18', 'Hari Raya Haji, second day', ['KDH']),
  h('2027-05-20', 'Wesak Day'),
  h('2027-05-22', 'Hari Hol Pahang', ['PHG']),
  h('2027-05-30', 'Pesta Kaamatan', ['SBH']),
  h('2027-05-31', 'Pesta Kaamatan, second day', ['SBH']),
  h('2027-06-06', 'Awal Muharram'),
  h('2027-06-07', "Agong's Birthday"),
  h('2027-06-20', "Sultan of Kedah's Birthday", ['KDH']),
  h('2027-07-30', "Sultan of Pahang's Birthday", ['PHG']),
  h('2027-08-15', 'Maulidur Rasul'),
  h('2027-08-24', "Governor of Melaka's Birthday", ['MLK']),
  h('2027-08-31', 'National Day'),
  h('2027-09-16', 'Malaysia Day'),
  h('2027-10-29', 'Deepavali'),
  h('2027-12-11', "Sultan of Selangor's Birthday", ['SGR']),
  h('2027-12-24', 'Christmas Eve', ['SBH']),
  h('2027-12-25', 'Christmas Day'),
  h('2027-12-26', 'Israk and Mikraj', ['KDH']),
]

/** The key Settings uses to switch one state's holiday off. */
export const holidayKey = (state: StateCode, date: ISODate): string => `${state}|${date}`

const byState = new Map<string, Holiday>()
for (const day of HOLIDAYS) {
  for (const s of day.states) {
    // Two holidays on one day in one state (Wesak and Kaamatan in Sabah):
    // the first named wins the cell, the list still shows both.
    if (!byState.has(holidayKey(s, day.date))) byState.set(holidayKey(s, day.date), day)
  }
}

/** The holiday the company observes in `state` on `date`, if any. */
export function holidayOn(state: StateCode, date: ISODate, off: string[]): Holiday | undefined {
  const key = holidayKey(state, date)
  if (off.includes(key)) return undefined
  return byState.get(key)
}

/** Observed holidays in `state` between two dates, inclusive, one per day. */
export function holidaysFor(state: StateCode, from: ISODate, to: ISODate, off: string[]): Holiday[] {
  const seen = new Set<ISODate>()
  return HOLIDAYS.filter((day) => {
    if (day.date < from || day.date > to || !day.states.includes(state)) return false
    if (off.includes(holidayKey(state, day.date)) || seen.has(day.date)) return false
    seen.add(day.date)
    return true
  })
}
