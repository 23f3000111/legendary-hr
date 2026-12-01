import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Icon } from '../ui/icons'
import { Count } from '../ui/Badge'
import { useData } from '../../store/useData'
import { useAuth } from '../../store/useAuth'
import { formatStamp } from '../../domain/dates'

/** Messages in the app only, as the client chose for the CRM (Q75). */
export function Bell() {
  const userId = useAuth((s) => s.userId)
  const notices = useData((s) => s.notices)
  const readNotices = useData((s) => s.readNotices)
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const mine = notices.filter((n) => n.personId === userId).sort((a, b) => b.at.localeCompare(a.at))
  const unread = mine.filter((n) => !n.read).length

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        aria-label={unread ? `Messages, ${unread} new` : 'Messages'}
        className="relative flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-white/12 text-white transition-colors hover:bg-white/20"
      >
        <Icon name="bell" className="h-4 w-4" />
        {unread > 0 && (
          <span className="absolute -right-1 -top-1">
            <Count n={unread} />
          </span>
        )}
      </button>
      {open && (
        <>
          <div
            className="fixed inset-0 z-10"
            onClick={() => {
              setOpen(false)
              readNotices()
            }}
          />
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="absolute right-0 z-20 mt-2 w-[320px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-line bg-surface shadow-lift"
          >
            <p className="border-b border-line px-4 py-2.5 font-display text-[14px] font-semibold text-ink">Messages</p>
            {mine.length === 0 ? (
              <p className="px-4 py-6 text-center text-[12.5px] text-ink-3">Nothing new. Decisions on your requests and new notices arrive here.</p>
            ) : (
              <ul className="max-h-[60vh] overflow-y-auto">
                {mine.slice(0, 30).map((n) => (
                  <li key={n.id}>
                    <button
                      onClick={() => {
                        setOpen(false)
                        readNotices()
                        if (n.link) navigate(n.link)
                      }}
                      className="flex w-full gap-2.5 border-b border-line/70 px-4 py-2.5 text-left transition-colors last:border-0 hover:bg-sunken"
                    >
                      <span className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${n.read ? 'bg-transparent' : 'bg-primary'}`} />
                      <span className="min-w-0">
                        <span className="block text-[12.5px] leading-snug text-ink">{n.text}</span>
                        <span className="mt-0.5 block text-[11px] text-ink-3">{formatStamp(n.at)}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </motion.div>
        </>
      )}
    </div>
  )
}
