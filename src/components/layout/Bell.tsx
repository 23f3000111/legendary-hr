import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Icon } from '../ui/icons'
import { useData } from '../../store/useData'
import { useAuth } from '../../store/useAuth'
import { formatStamp } from '../../domain/dates'

/** Messages in the app only, as the client chose for the CRM (Q75). A dark card drops from the bell. */
export function Bell({ className = '' }: { className?: string }) {
  const userId = useAuth((s) => s.userId)
  const s = useData()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const mine = s.notices.filter((n) => n.personId === userId).sort((a, b) => b.at.localeCompare(a.at))
  const unread = mine.filter((n) => !n.read).length
  const close = () => {
    setOpen(false)
    s.readNotices()
  }

  return (
    <div className="relative">
      <button
        onClick={() => (open ? close() : setOpen(true))}
        aria-label={unread ? `Messages, ${unread} new` : 'Messages'}
        aria-expanded={open}
        className={`relative flex h-11 w-11 items-center justify-center rounded-full text-ink-2 transition-colors hover:text-ink ${className}`}
      >
        <Icon name="bell" className="h-[18px] w-[18px]" />
        {unread > 0 && (
          <span className="absolute right-2 top-2 flex h-[16px] min-w-[16px] items-center justify-center rounded-full bg-honey px-1 text-[9.5px] font-semibold leading-none text-[#1E1B16] ring-2 ring-surface">
            {unread}
          </span>
        )}
      </button>
      <AnimatePresence>
        {open && (
          <>
            <div className="fixed inset-0 z-10" onClick={close} />
            <motion.div
              initial={{ opacity: 0, y: -8, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.98 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="on-dark absolute right-0 z-20 mt-2 w-[340px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-[24px] shadow-lift"
            >
              <div className="flex items-center justify-between px-5 pt-4 pb-2">
                <p className="text-[15px] font-medium text-ink">Messages</p>
                <button onClick={close} aria-label="Close" className="rounded-full p-1 text-ink-3 transition-colors hover:text-ink">
                  <Icon name="x" className="h-4 w-4" />
                </button>
              </div>
              {mine.length === 0 ? (
                <p className="px-5 pt-2 pb-6 text-[13px] text-ink-3">Nothing new. Decisions on your requests and new notices arrive here.</p>
              ) : (
                <ul className="max-h-[60vh] overflow-y-auto px-2 pb-2">
                  {mine.slice(0, 30).map((n) => {
                    const icon = n.link?.startsWith('/notices') ? 'megaphone' : n.link?.includes('payslip') ? 'coins' : n.link?.includes('claim') ? 'receipt' : 'sun'
                    return (
                      <li key={n.id}>
                        <button
                          onClick={() => {
                            close()
                            if (n.link) navigate(n.link)
                          }}
                          className="flex w-full items-start gap-3 rounded-[18px] px-3 py-2.5 text-left transition-colors hover:bg-sunken"
                        >
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sunken text-ink-2">
                            <Icon name={icon} className="h-4 w-4" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block text-[13px] leading-snug text-ink">{n.text}</span>
                            <span className="mt-0.5 block text-[11.5px] text-ink-3">{formatStamp(n.at)}</span>
                          </span>
                          {!n.read && <span aria-label="New" className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-honey" />}
                        </button>
                      </li>
                    )
                  })}
                </ul>
              )}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  )
}
