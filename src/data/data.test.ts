import { WITH_PHOTO } from './photos'
import { makeSample } from './seed'
import { describe, expect, it } from 'vitest'
import { seedPeople, demoPassword, initialsOf, DEMO_PASSWORD } from './people'
import { STORES, TOWNS, storesInTown, storeById } from './stores'
import { HOLIDAYS, holidayOn, holidaysFor } from './holidays'
import { clockToMin } from '../domain/dates'

const people = seedPeople('2026-12-01')
const clientList = people.filter((p) => !p.invented)

describe('the people, from the CRM', () => {
  it('has the 40 on the client list, 39 of them employees', () => {
    expect(clientList).toHaveLength(40)
    expect(clientList.filter((p) => p.employee)).toHaveLength(39)
  })

  it('keeps Imran hidden, off payroll and not an employee', () => {
    const imran = people.find((p) => p.id === 'imran')!
    expect(imran).toMatchObject({ hidden: true, payroll: false, employee: false, pattern: 'none' })
  })

  it('leaves the two directors out of the pay run and the clock', () => {
    for (const id of ['vins', 'davy']) {
      expect(people.find((p) => p.id === id)).toMatchObject({ payroll: false, clocks: false })
    }
  })

  it('has the promoters in their towns, as the CRM does', () => {
    const count = (town: string) =>
      clientList.filter((p) => p.role === 'promoter' && p.town === town).length
    expect(count('Kuala Lumpur')).toBe(13)
    expect(count('KLIA')).toBe(6)
    expect(count('Langkawi')).toBe(3)
    expect(count('Genting Highlands')).toBe(2)
    expect(count('Melaka')).toBe(3)
    expect(count('Kota Kinabalu')).toBe(1)
  })

  it('gives every promoter a rest day and spreads them across the week in each town', () => {
    for (const town of TOWNS) {
      const inTown = clientList.filter((p) => p.role === 'promoter' && p.town === town)
      expect(inTown.every((p) => p.restDay !== undefined && p.restDay >= 0 && p.restDay <= 6)).toBe(true)
      if (inTown.length > 1) expect(new Set(inTown.map((p) => p.restDay)).size).toBeGreaterThan(1)
    }
  })

  it('marks the invented joiners and leavers', () => {
    const invented = people.filter((p) => p.invented)
    expect(invented.filter((p) => p.status === 'joining')).toHaveLength(2)
    expect(invented.filter((p) => p.status === 'left')).toHaveLength(2)
  })

  it('is the same every time for the same day', () => {
    expect(seedPeople('2026-12-01')).toEqual(people)
  })

  it('gives every demo login one password of its own', () => {
    // One password for the demo, unlike the CRM's demo rule, so the real
    // usernames here are never published next to a guessable CRM password.
    expect(demoPassword('limdavy28')).toBe(DEMO_PASSWORD)
    expect(DEMO_PASSWORD.startsWith('Start-')).toBe(false)
    expect(initialsOf('Lim Davy')).toBe('LD')
  })
})

describe('the stores', () => {
  it('has an open store in every promoter town', () => {
    for (const town of TOWNS) expect(storesInTown(town, '2026-12-01').length).toBeGreaterThan(0)
  })

  it('gives every shift 8.5 hours with an hour of break, 7.5 paid', () => {
    for (const store of STORES) {
      for (const shift of store.shifts) {
        expect(clockToMin(shift.end) - clockToMin(shift.start)).toBe(510)
        expect(shift.breakMin).toBe(60)
      }
    }
  })

  it('opens Sogo 118 and TRX on 18 November 2026, and not Parkland yet', () => {
    expect(storesInTown('Kuala Lumpur', '2026-11-17').map((s) => s.id)).not.toContain('sogo-118')
    expect(storesInTown('Kuala Lumpur', '2026-11-18').map((s) => s.id)).toContain('trx')
    expect(storesInTown('Melaka', '2026-12-01').map((s) => s.id)).toEqual(['melaka'])
    expect(storeById('klia-t2')?.state).toBe('SGR')
  })
})

describe('public holidays', () => {
  it('is sorted, without duplicates', () => {
    const keys = HOLIDAYS.map((h) => `${h.date}|${h.name}`)
    expect(new Set(keys).size).toBe(keys.length)
    expect([...HOLIDAYS].sort((a, b) => a.date.localeCompare(b.date))).toEqual(HOLIDAYS)
  })

  it('knows Christmas everywhere and Christmas Eve only in Sabah', () => {
    expect(holidayOn('KUL', '2026-12-25', [])?.name).toBe('Christmas Day')
    expect(holidayOn('SBH', '2026-12-24', [])?.name).toBe('Christmas Eve')
    expect(holidayOn('KUL', '2026-12-24', [])).toBeUndefined()
  })

  it('drops a holiday the company has switched off', () => {
    expect(holidayOn('SGR', '2026-12-11', ['SGR|2026-12-11'])).toBeUndefined()
    expect(holidaysFor('SGR', '2026-12-01', '2026-12-31', []).map((h) => h.date)).toEqual([
      '2026-12-11',
      '2026-12-25',
    ])
  })
})

describe('stand-in portraits', () => {
  it('has a file on disk for every portrait listed, and one for everyone in the sample', () => {
    // The files themselves, found the way the build finds them.
    const files = new Set(Object.keys(import.meta.glob('../../public/people/*.jpg')).map((f) => f.split('/').pop()!.replace('.jpg', '')))
    for (const id of WITH_PHOTO) expect(files.has(id), id).toBe(true)
    for (const p of makeSample('2026-12-01').people.filter((x) => x.employee)) expect(WITH_PHOTO.has(p.id), p.id).toBe(true)
  })
})
