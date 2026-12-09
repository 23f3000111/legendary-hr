import type { Accent, Person } from '../../domain/types'
import { photoOf } from '../../data/photos'

/**
 * Four warm tints for faces without a photo, named as the accents always were.
 * Initials stay in ink on all four, so every one reads the same.
 */
export const ACCENT_TINT: Record<Accent, string> = {
  emerald: 'bg-[#F6D58A]', // honey
  teal: 'bg-[#E9DCC3]', // sandalwood
  sky: 'bg-[#D9E2CB]', // vetiver
  violet: 'bg-[#E8D3DA]', // rose
}

/** The ring around a face says where the person is right now; the word beside it says it again. */
export type Presence = 'in' | 'late' | 'not-in' | 'done' | 'away' | 'none'

const RING: Record<Presence, string> = {
  in: 'ring-2 ring-good ring-offset-2 ring-offset-surface',
  late: 'ring-2 ring-warn ring-offset-2 ring-offset-surface',
  'not-in': 'ring-2 ring-critical ring-offset-2 ring-offset-surface',
  done: 'ring-2 ring-line-strong ring-offset-2 ring-offset-surface',
  away: 'ring-2 ring-info/60 ring-offset-2 ring-offset-surface',
  none: '',
}

export function Avatar({
  person,
  size = 'md',
  presence = 'none',
  photo,
  className = '',
}: {
  person: Pick<Person, 'initials' | 'accent' | 'name'> & { id?: string }
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl'
  presence?: Presence
  /** A clock in selfie, when there is one. */
  photo?: string
  className?: string
}) {
  const box = {
    xs: 'h-6 w-6 text-[9.5px]',
    sm: 'h-7 w-7 text-[10.5px]',
    md: 'h-9 w-9 text-[12px]',
    lg: 'h-12 w-12 text-[15px]',
    xl: 'h-16 w-16 text-[19px]',
    '2xl': 'h-24 w-24 text-[26px]',
  }[size]
  const src = photo ?? photoOf(person.id)
  return (
    <span
      title={person.name}
      className={`relative inline-flex shrink-0 select-none items-center justify-center overflow-hidden rounded-full font-medium tracking-[0.02em] text-[#1E1B16] ${ACCENT_TINT[person.accent]} ${box} ${RING[presence]} ${className}`}
    >
      {src ? <img src={src} alt="" loading="lazy" className="h-full w-full object-cover" /> : person.initials}
    </span>
  )
}

/** Faces overlapping in a row, as on a calendar chip: "who is on this". */
export function AvatarStack({
  people,
  max = 3,
  size = 'xs',
}: {
  people: Pick<Person, 'initials' | 'accent' | 'name' | 'id'>[]
  max?: number
  size?: 'xs' | 'sm'
}) {
  const shown = people.slice(0, max)
  const more = people.length - shown.length
  return (
    <span className="flex items-center -space-x-1.5">
      {shown.map((p) => (
        <Avatar key={p.id} person={p} size={size} className="ring-2 ring-surface" />
      ))}
      {more > 0 && (
        <span
          className={`inline-flex items-center justify-center rounded-full bg-sunken font-medium text-ink-2 ring-2 ring-surface ${
            size === 'xs' ? 'h-6 min-w-[24px] px-1 text-[9.5px]' : 'h-7 min-w-[28px] px-1 text-[10.5px]'
          }`}
        >
          +{more}
        </span>
      )}
    </span>
  )
}
