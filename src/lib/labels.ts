import type { ClaimType, DocumentKind, RequestStatus } from '../domain/types'
import type { Tone } from '../components/ui/Badge'

export const CLAIM_LABEL: Record<ClaimType, string> = {
  mileage: 'Mileage',
  parking: 'Parking',
  toll: 'Tolls',
  meal: 'Meals away from home',
  medical: 'Clinic visit',
  phone: 'Phone',
  other: 'Other',
}

export const CLAIM_ORDER: ClaimType[] = ['mileage', 'parking', 'toll', 'meal', 'medical', 'phone', 'other']

export const CLAIM_RULE: Record<ClaimType, string> = {
  mileage: 'RM 0.60 a kilometre in your own car, for work trips.',
  parking: 'Parking for work, with the ticket or receipt.',
  toll: 'Tolls on work trips, with the Touch n Go statement.',
  meal: 'Only when working away from your own town.',
  medical: 'Outpatient clinic visits, up to RM 500 a year.',
  phone: 'Work calls on your own line, up to RM 50 a month.',
  other: 'Anything else for work, with a receipt.',
}

export const REQUEST_WORD: Record<RequestStatus, { text: string; tone: Tone }> = {
  pending: { text: 'Waiting', tone: 'warn' },
  approved: { text: 'Approved', tone: 'good' },
  rejected: { text: 'Turned down', tone: 'critical' },
  cancelled: { text: 'Cancelled', tone: 'neutral' },
}

export const CLAIM_WORD: Record<'submitted' | 'approved' | 'rejected' | 'paid', { text: string; tone: Tone }> = {
  submitted: { text: 'Waiting', tone: 'warn' },
  approved: { text: 'Approved', tone: 'good' },
  rejected: { text: 'Turned down', tone: 'critical' },
  paid: { text: 'Paid', tone: 'active' },
}

export const DOCUMENT_LABEL: Record<DocumentKind, string> = {
  offer: 'Offer letter',
  contract: 'Contract',
  ic: 'IC',
  bank: 'Bank',
  statutory: 'EPF, SOCSO, EIS',
  'airport-pass': 'Airport pass',
  mc: 'Medical certificate',
  certificate: 'Certificate',
  other: 'Other',
}

export const RUN_WORD: Record<'open' | 'submitted' | 'approved' | 'paid', { text: string; tone: Tone }> = {
  open: { text: 'Open', tone: 'neutral' },
  submitted: { text: 'With Daniel', tone: 'warn' },
  approved: { text: 'Approved', tone: 'active' },
  paid: { text: 'Paid', tone: 'good' },
}

export const greeting = (nowMin: number): string =>
  nowMin < 12 * 60 ? 'Good morning' : nowMin < 18 * 60 ? 'Good afternoon' : 'Good evening'

export const firstName = (name: string): string => {
  // Leadership is called by first name in the app's sentences; everyone
  // else by their full name.
  const called: Record<string, string> = { 'Daniel Ong': 'Daniel', 'Victor Lau': 'Victor', 'Karen Yap': 'Karen', 'Clara Teh': 'Clara' }
  return called[name] ?? name
}
