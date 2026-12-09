import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { createPortal } from 'react-dom'
import { useEffect } from 'react'
import { Avatar } from '../../components/ui/Avatar'
import { Badge } from '../../components/ui/Badge'
import { buttonClasses } from '../../components/ui/Button'
import { Icon, type IconName } from '../../components/ui/icons'
import { photoOf } from '../../data/photos'
import { useData } from '../../store/useData'
import { useCtx } from '../../lib/hooks'
import { balancesOf, cellOf, leaveOf } from '../../store/selectors'
import { serviceWords } from '../../store/insights'
import { cellWords } from '../me/MyRoster'
import { personStatus } from './PeoplePage'
import { addDays, DAYS, formatDate, formatRange, weekday, weekStart, yearOf } from '../../domain/dates'
import { LEAVE_TYPES } from '../../domain/leave'
import type { Person } from '../../domain/types'

/**
 * A person at a glance, over the list: the face, where they are today, this
 * week, leave left and how to reach them, with the full record one click on.
 */
export function PersonCard({ person, onClose }: { person: Person | null; onClose: () => void }) {
  const s = useData()
  const ctx = useCtx()

  useEffect(() => {
    if (!person) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [person, onClose])

  return createPortal(
    <AnimatePresence>
      {person && (
        <div className="no-print fixed inset-0 z-[60] flex items-center justify-center p-4">
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} className="absolute inset-0 bg-[#1E1B16]/30 backdrop-blur-[3px]" />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={person.name}
            initial={{ opacity: 0, y: 14, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="relative max-h-[88vh] w-full max-w-[440px] overflow-y-auto rounded-card bg-surface shadow-lift"
          >
            <Body person={person} today={ctx.today} s={s} onClose={onClose} />
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  )
}

function Body({ person: p, today, s, onClose }: { person: Person; today: string; s: ReturnType<typeof useData.getState>; onClose: () => void }) {
  const photo = photoOf(p.id)
  const cell = cellOf(s, p.id, today)
  const words = cellWords(cell)
  const status = personStatus(p, cell.kind === 'leave', today)
  const annual = p.employee ? balancesOf(s, p.id, yearOf(today), today).find((b) => b.type === 'annual') : undefined
  const next = leaveOf(s, p.id)
    .filter((l) => (l.status === 'approved' || l.status === 'pending') && l.to >= today)
    .sort((a, b) => a.from.localeCompare(b.from))[0]
  const monday = weekStart(today)
  const facts: [IconName, string, string][] = [
    ['briefcase', 'Team', p.department],
    ['pin', 'Based', p.town ? `${p.town} counters` : p.role === 'warehouse' ? 'Warehouse' : 'Head office'],
    ['calendar', 'Started', `${formatDate(p.joinedOn)}, ${serviceWords(p.joinedOn, today)}`],
    ['send', 'Email', p.email],
    ['user', 'Phone', p.phone],
  ]

  return (
    <>
      <div className="relative h-[220px] overflow-hidden rounded-t-card bg-[radial-gradient(120%_90%_at_88%_4%,#F6C65A_0%,rgba(246,198,90,0)_58%),#F3E7CF]">
        {photo ? (
          <img src={photo} alt="" className="h-full w-full object-cover object-[50%_28%]" />
        ) : (
          <div className="flex h-full items-center justify-center">
            <Avatar person={p} size="2xl" />
          </div>
        )}
        <button onClick={onClose} aria-label="Close" className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/70 text-[#1E1B16] backdrop-blur-md hover:bg-white">
          <Icon name="x" className="h-4 w-4" />
        </button>
        <span className="absolute left-3 top-3">
          <Badge tone={status.tone}>{status.text}</Badge>
        </span>
      </div>

      <div className="space-y-5 p-5 sm:p-6">
        <div>
          <p className="font-display text-[26px] font-light leading-tight tracking-[-0.02em] text-ink">{p.name}</p>
          <p className="text-[13px] text-ink-3">
            {p.title} · {p.username}
            {p.invented ? ' · invented for the demo' : ''}
          </p>
        </div>

        <div className="rounded-[18px] bg-sunken/70 px-4 py-3">
          <p className="text-[12px] text-ink-3">Today</p>
          <p className="text-[14px] text-ink">
            {words.title || 'Not on the roster'}
            {words.detail ? <span className="text-ink-3"> · {words.detail}</span> : null}
          </p>
        </div>

        {p.pattern === 'roster' && (
          <div>
            <p className="mb-2 text-[12px] text-ink-3">This week</p>
            <div className="grid grid-cols-7 gap-1">
              {Array.from({ length: 7 }, (_, i) => addDays(monday, i)).map((d) => {
                const c = cellOf(s, p.id, d)
                const w = cellWords(c)
                const look = c.kind === 'shift' ? 'bg-honey-soft text-[#1E1B16]' : c.kind === 'leave' ? 'bg-info-soft text-info' : 'bg-sunken text-ink-3'
                return (
                  <div key={d} title={`${DAYS[weekday(d)]}: ${w.title}${w.detail ? `, ${w.detail}` : ''}`} className={`rounded-[12px] px-1 py-1.5 text-center ${look} ${d === today ? 'ring-2 ring-[#1E1B16]/70' : ''}`}>
                    <p className="text-[10px] opacity-70">{DAYS[weekday(d)]}</p>
                    <p className="truncate text-[10.5px] font-medium">{c.kind === 'shift' ? w.title.split(' ')[0] : c.kind === 'leave' ? 'Leave' : c.kind === 'rest' ? 'Rest' : 'Off'}</p>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {annual && (
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-[18px] bg-sunken/70 px-4 py-3">
              <p className="text-[12px] text-ink-3">Annual leave left</p>
              <p className="font-display text-[24px] font-light leading-tight text-ink">{annual.left}</p>
            </div>
            <div className="rounded-[18px] bg-sunken/70 px-4 py-3">
              <p className="text-[12px] text-ink-3">Next leave</p>
              <p className="text-[13.5px] leading-snug text-ink">{next ? `${LEAVE_TYPES[next.type].label}, ${formatRange(next.from, next.to)}` : 'None booked'}</p>
            </div>
          </div>
        )}

        <ul className="space-y-2 text-[13px]">
          {facts.map(([icon, label, value]) => (
            <li key={label} className="flex items-center gap-3">
              <Icon name={icon} className="h-4 w-4 shrink-0 text-ink-3" />
              <span className="w-[56px] shrink-0 text-ink-3">{label}</span>
              <span className="min-w-0 truncate text-ink">{value}</span>
            </li>
          ))}
        </ul>

        <div className="flex flex-wrap gap-2">
          <Link to={`/people/${p.id}`} onClick={onClose} className={buttonClasses('primary')}>
            Open the full record
          </Link>
          <button onClick={onClose} className={buttonClasses('ghost')}>
            Close
          </button>
        </div>
      </div>
    </>
  )
}
