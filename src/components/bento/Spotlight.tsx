import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { Accent, Person } from '../../domain/types'
import { photoOf } from '../../data/photos'

/** Warm light behind a face without a photo, one per accent: honey, sandalwood, vetiver, rose. */
const ART: Record<Accent, string> = {
  emerald:
    'radial-gradient(120% 90% at 88% 4%, #F6C65A 0%, rgba(246,198,90,0) 58%), radial-gradient(90% 70% at 0% 100%, #EFC9B2 0%, rgba(239,201,178,0) 70%), #F3E7CF',
  teal: 'radial-gradient(120% 90% at 88% 4%, #E9C98F 0%, rgba(233,201,143,0) 58%), radial-gradient(90% 70% at 0% 100%, #D9C3A2 0%, rgba(217,195,162,0) 70%), #EFE5D3',
  sky: 'radial-gradient(120% 90% at 88% 4%, #E7D58C 0%, rgba(231,213,140,0) 58%), radial-gradient(90% 70% at 0% 100%, #BFCFAA 0%, rgba(191,207,170,0) 70%), #E9EADB',
  violet:
    'radial-gradient(120% 90% at 88% 4%, #F3C77A 0%, rgba(243,199,122,0) 58%), radial-gradient(90% 70% at 0% 100%, #E2B8C6 0%, rgba(226,184,198,0) 70%), #F1E3E0',
}

const bottle = `url("${import.meta.env.BASE_URL}icon-perfume.png") center / contain no-repeat`

/**
 * A person, large: the card the home screens lead with. A clock in selfie
 * fills it when there is one; otherwise the initials stand in warm light,
 * with the house's bottle behind them.
 */
export function Spotlight({
  person,
  photo,
  caption,
  chip,
  to,
  label,
  className = '',
}: {
  person: Pick<Person, 'name' | 'initials' | 'accent' | 'title'> & { id?: string }
  photo?: string
  caption?: ReactNode
  chip?: ReactNode
  to?: string
  /** A line above the name: "Joins next", "You". */
  label?: string
  className?: string
}) {
  // Today's clock in selfie first, then the stand-in portrait, then the initials in warm light.
  photo = photo ?? photoOf(person.id)
  return (
    <article className={`relative isolate flex min-h-[290px] flex-col justify-between overflow-hidden rounded-card shadow-glass ${className}`}>
      {photo ? (
        <img src={photo} alt="" className="absolute inset-0 -z-10 h-full w-full object-cover" />
      ) : (
        <div aria-hidden="true" className="absolute inset-0 -z-10" style={{ background: ART[person.accent] }}>
          <span
            className="absolute -bottom-6 -right-4 block h-[78%] w-[52%] bg-white/45"
            style={{ WebkitMask: bottle, mask: bottle }}
          />
        </div>
      )}
      <div className="flex items-start justify-between gap-3 p-5">
        {label ? <span className="rounded-full bg-white/60 px-3 py-1 text-[12px] font-medium text-[#1E1B16] backdrop-blur-md">{label}</span> : <span />}
      </div>
      {!photo && (
        <span aria-hidden="true" className="pointer-events-none absolute left-5 top-14 font-display text-[104px] font-light leading-none tracking-[-0.06em] text-[#1E1B16]/85">
          {person.initials}
        </span>
      )}
      <div className="m-3 flex items-end justify-between gap-3 rounded-[20px] bg-white/55 px-4 py-3 backdrop-blur-md">
        <div className="min-w-0">
          <p className="truncate text-[17px] font-medium leading-tight text-[#1E1B16]">{person.name}</p>
          <p className="truncate text-[12.5px] text-[#1E1B16]/65">{caption ?? person.title}</p>
        </div>
        {chip && <span className="shrink-0 rounded-full bg-[#1E1B16] px-3 py-1.5 text-[12.5px] font-medium text-white">{chip}</span>}
      </div>
      {to && <Link to={to} className="absolute inset-0 rounded-card" aria-label={`Open ${person.name}`} />}
    </article>
  )
}
