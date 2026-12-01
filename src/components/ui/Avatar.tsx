import type { Accent, Person } from '../../domain/types'

export const ACCENT_GRADIENT: Record<Accent, string> = {
  emerald: 'bg-grad-emerald',
  teal: 'bg-grad-teal',
  sky: 'bg-grad-sky',
  violet: 'bg-grad-violet',
}

/** The ring around a face says where the person is right now; the word beside it says it again. */
export type Presence = 'in' | 'late' | 'not-in' | 'done' | 'away' | 'none'

const RING: Record<Presence, string> = {
  in: 'ring-2 ring-good ring-offset-2 ring-offset-surface',
  late: 'ring-2 ring-warn ring-offset-2 ring-offset-surface',
  'not-in': 'ring-2 ring-critical ring-offset-2 ring-offset-surface',
  done: 'ring-2 ring-line-strong ring-offset-2 ring-offset-surface',
  away: 'ring-2 ring-s3/50 ring-offset-2 ring-offset-surface',
  none: '',
}

export function Avatar({
  person,
  size = 'md',
  presence = 'none',
  photo,
}: {
  person: Pick<Person, 'initials' | 'accent' | 'name'>
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl'
  presence?: Presence
  /** A clock in selfie, when there is one. */
  photo?: string
}) {
  const box = {
    xs: 'h-6 w-6 text-[9px]',
    sm: 'h-7 w-7 text-[10px]',
    md: 'h-9 w-9 text-[11.5px]',
    lg: 'h-12 w-12 text-[14px]',
    xl: 'h-16 w-16 text-[18px]',
  }[size]
  return (
    <span
      title={person.name}
      className={`relative inline-flex shrink-0 select-none items-center justify-center overflow-hidden rounded-full font-semibold text-white ${ACCENT_GRADIENT[person.accent]} ${box} ${RING[presence]}`}
    >
      {photo ? <img src={photo} alt="" className="h-full w-full object-cover" /> : person.initials}
    </span>
  )
}
