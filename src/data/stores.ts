/**
 * Where Legendary's people work: the main stores from the CRM (same ids),
 * hours from legendary.com.my, and head office.
 *
 * Only main stores have Legendary's own promoters. Dealers and consignment
 * partners staff their own counters, so they are not in HR at all.
 *
 * Shift times are this demo's proposal for Daniel to confirm: each spans 8.5
 * hours with an hour's unpaid break, 7.5 paid, six days a week, which is the
 * Employment Act's 45 hour week.
 */
import type { ISODate, ShiftTemplate, StateCode, Store, Town } from '../domain/types'

const shift = (code: string, label: string, start: string, end: string, need = 1): ShiftTemplate => ({
  code,
  label,
  start,
  end,
  breakMin: 60,
  need,
})

const MALL = [shift('O', 'Opening', '10:00', '18:30'), shift('C', 'Closing', '13:30', '22:00')]

export const STORES: Store[] = [
  // Kuala Lumpur, in the order a shortage should fall: BSAS last.
  {
    id: 'pavilion-5', code: 'PV5', name: 'Pavilion 5th Floor', shortName: 'Pavilion KL',
    town: 'Kuala Lumpur', state: 'KUL', status: 'open', openedOn: '2019-03-14',
    hours: ['Daily, 10:00 to 22:00'], hoursToConfirm: false, shifts: MALL,
  },
  {
    id: 'klcc-isetan', code: 'KLC', name: 'KLCC Isetan', shortName: 'KLCC Isetan',
    town: 'Kuala Lumpur', state: 'KUL', status: 'open', openedOn: '2020-08-01',
    hours: ['Daily, 10:00 to 22:00'], hoursToConfirm: false, shifts: MALL,
  },
  {
    id: 'parkson-pavilion', code: 'PKP', name: 'Parkson Pavilion', shortName: 'Parkson Pavilion',
    town: 'Kuala Lumpur', state: 'KUL', status: 'open', openedOn: '2025-11-20',
    hours: ['Daily, 10:00 to 22:00'], hoursToConfirm: false, shifts: MALL,
  },
  {
    id: 'sogo-118', code: 'SG1', name: 'Sogo 118', shortName: 'Sogo 118',
    town: 'Kuala Lumpur', state: 'KUL', status: 'open', openedOn: '2026-11-18',
    hours: ['Daily, 10:00 to 22:00'], hoursToConfirm: true, shifts: MALL,
  },
  {
    id: 'trx', code: 'TRX', name: 'TRX', shortName: 'TRX',
    town: 'Kuala Lumpur', state: 'KUL', status: 'open', openedOn: '2026-11-18',
    hours: ['Daily, 10:00 to 22:00'], hoursToConfirm: true, shifts: MALL,
  },
  {
    id: 'bsas', code: 'BSA', name: 'Bangunan Sultan Abdul Samad', shortName: 'BSAS',
    town: 'Kuala Lumpur', state: 'KUL', status: 'open', openedOn: '2024-10-02',
    hours: ['Hours to confirm'], hoursToConfirm: true, shifts: [shift('D', 'Day', '10:00', '18:30')],
  },
  {
    id: 'klia-t2', code: 'KA2', name: 'KLIA T2', shortName: 'KLIA T2',
    town: 'KLIA', state: 'SGR', status: 'open', openedOn: '2023-02-17',
    hours: ['Daily, 07:00 to 23:00'], hoursToConfirm: false,
    shifts: [shift('E', 'Early', '07:00', '15:30', 2), shift('L', 'Late', '14:30', '23:00', 2)],
  },
  {
    id: 'langkawi', code: 'LGK', name: 'Langkawi Airport', shortName: 'Langkawi',
    town: 'Langkawi', state: 'KDH', status: 'open', openedOn: '2023-07-08',
    hours: ['Daily, 07:00 to 21:30'], hoursToConfirm: false,
    shifts: [shift('E', 'Early', '07:00', '15:30'), shift('L', 'Late', '13:00', '21:30')],
  },
  {
    id: 'genting', code: 'GEN', name: 'Genting Sky Avenue', shortName: 'Genting',
    town: 'Genting Highlands', state: 'PHG', status: 'open', openedOn: '2021-06-11',
    hours: ['Daily, 10:00 to 22:00'], hoursToConfirm: false, shifts: MALL,
  },
  {
    id: 'melaka', code: 'MLK', name: 'Melaka Flagship', shortName: 'Melaka',
    town: 'Melaka', state: 'MLK', status: 'open', openedOn: '2018-01-22',
    hours: ['Mon to Thu, 10:00 to 21:00', 'Fri to Sun, 09:00 to 22:00'], hoursToConfirm: false,
    shifts: [shift('O', 'Opening', '09:30', '18:00'), shift('C', 'Closing', '13:30', '22:00')],
  },
  {
    id: 'melaka-parkland', code: 'MPM', name: 'Melaka Parkland Mall', shortName: 'Parkland Melaka',
    town: 'Melaka', state: 'MLK', status: 'coming', openedOn: null,
    hours: ['Opening soon'], hoursToConfirm: true, shifts: MALL,
  },
  {
    id: 'parkson-imago', code: 'IKK', name: 'Parkson KK Imago', shortName: 'Imago KK',
    town: 'Kota Kinabalu', state: 'SBH', status: 'open', openedOn: '2024-04-19',
    hours: ['Daily, 10:00 to 22:00'], hoursToConfirm: false, shifts: [shift('D', 'Day', '11:00', '19:30')],
  },
]

/** Head office and the warehouse, both at Kota Damansara. */
export const HQ = {
  id: 'hq',
  name: 'Head office',
  company: 'Legendary Distribution Sdn Bhd',
  address:
    '12E, Pusat Teknologi Sunsuria, Jalan Teknologi, Taman Sains Selangor, PJU 5, Kota Damansara, 47810 Petaling Jaya, Selangor',
  state: 'SGR' as StateCode,
}

export const OFFICE_HOURS = { start: '09:00', end: '18:00', breakMin: 60, paidHours: 8 }
export const WAREHOUSE_HOURS = { start: '08:30', end: '17:30', breakMin: 60, paidHours: 8 }

/** Paid hours in a promoter's day: the Employment Act's 45 hours over six days. */
export const ROSTER_DAILY_HOURS = 7.5

export const TOWNS: Town[] = ['Kuala Lumpur', 'KLIA', 'Langkawi', 'Genting Highlands', 'Melaka', 'Kota Kinabalu']

export const TOWN_STATE: Record<Town, StateCode> = {
  'Kuala Lumpur': 'KUL',
  KLIA: 'SGR',
  Langkawi: 'KDH',
  'Genting Highlands': 'PHG',
  Melaka: 'MLK',
  'Kota Kinabalu': 'SBH',
}

export const STATE_NAME: Record<StateCode, string> = {
  KUL: 'Kuala Lumpur',
  SGR: 'Selangor',
  PHG: 'Pahang',
  MLK: 'Melaka',
  KDH: 'Kedah',
  SBH: 'Sabah',
}

export const STATES: StateCode[] = ['KUL', 'SGR', 'PHG', 'MLK', 'KDH', 'SBH']

export const storeById = (id: string): Store | undefined => STORES.find((s) => s.id === id)

/** A store's short name, or "Head office". */
export const placeName = (id: string): string =>
  id === 'hq' ? 'Head office' : (storeById(id)?.shortName ?? id)

export const isOpenOn = (store: Store, date: ISODate): boolean =>
  store.status === 'open' && (store.openedOn === null || store.openedOn <= date)

/** The town's stores trading on `date`, in roster order. */
export const storesInTown = (town: Town, date: ISODate): Store[] =>
  STORES.filter((s) => s.town === town && isOpenOn(s, date))

export const shiftOf = (storeId: string, code: string): ShiftTemplate | undefined =>
  storeById(storeId)?.shifts.find((s) => s.code === code)
