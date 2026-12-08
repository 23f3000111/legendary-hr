import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { Icon, type IconName } from '../ui/icons'
import { Avatar } from '../ui/Avatar'
import { NAV } from './nav'
import { useMe, useCan } from '../../store/useAuth'
import { useData } from '../../store/useData'
import { activePeople } from '../../store/selectors'
import { ROLE_LABEL } from '../../data/people'
import type { Person } from '../../domain/types'

export function usePaletteHotkey(open: () => void) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        open()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])
}

interface Hit {
  key: string
  label: string
  detail: string
  to: string
  icon?: IconName
  person?: Person
}

/** Find a page or a person by typing. Ctrl K or ⌘ K from anywhere. */
export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const me = useMe()
  const can = useCan()
  const state = useData()
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const [i, setI] = useState(0)
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (open) {
      setQ('')
      setI(0)
      setTimeout(() => input.current?.focus(), 20)
    }
  }, [open])

  const hits = useMemo<Hit[]>(() => {
    if (!me) return []
    const pages: Hit[] = NAV[me.role].map((n) => ({ key: n.to, label: n.label, detail: 'Page', to: n.to, icon: n.icon }))
    const people: Hit[] = can.viewAll
      ? activePeople(state).map((p) => ({
          key: p.id,
          label: p.name,
          detail: p.town ? `${ROLE_LABEL[p.role]} · ${p.town}` : p.title,
          to: `/people/${p.id}`,
          person: p,
        }))
      : []
    const term = q.trim().toLowerCase()
    const all = [...pages, ...people]
    if (!term) return all.slice(0, 9)
    const score = (h: Hit) => {
      const l = h.label.toLowerCase()
      if (l.startsWith(term)) return 0
      if (l.split(' ').some((w) => w.startsWith(term))) return 1
      if (l.includes(term) || h.detail.toLowerCase().includes(term)) return 2
      return 9
    }
    return all.filter((h) => score(h) < 9).sort((a, b) => score(a) - score(b)).slice(0, 12)
  }, [q, me, can.viewAll, state])

  if (!open) return null
  const go = (h: Hit) => {
    onClose()
    navigate(h.to)
  }

  return createPortal(
    <div className="no-print fixed inset-0 z-[65] flex items-start justify-center p-4 pt-[12vh]" onClick={onClose}>
      <div className="absolute inset-0 bg-[#1E1B16]/30 backdrop-blur-[3px]" />
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-lg overflow-hidden rounded-card bg-surface p-2 shadow-lift"
      >
        <div className="flex items-center gap-2.5 rounded-full bg-sunken px-4">
          <Icon name="search" className="h-4 w-4 text-ink-3" />
          <input
            ref={input}
            value={q}
            onChange={(e) => {
              setQ(e.target.value)
              setI(0)
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') onClose()
              if (e.key === 'ArrowDown') setI((x) => Math.min(x + 1, hits.length - 1))
              if (e.key === 'ArrowUp') setI((x) => Math.max(x - 1, 0))
              if (e.key === 'Enter' && hits[i]) go(hits[i])
            }}
            placeholder={can.viewAll ? 'Find a person or a page' : 'Find a page'}
            className="h-12 flex-1 bg-transparent text-[14px] text-ink outline-none placeholder:text-ink-3"
          />
        </div>
        <ul className="max-h-[50vh] overflow-y-auto pt-2">
          {hits.map((h, n) => (
            <li key={h.key}>
              <button
                onMouseEnter={() => setI(n)}
                onClick={() => go(h)}
                className={`flex w-full items-center gap-3 rounded-full px-3 py-2 text-left ${n === i ? 'bg-honey-soft/60' : ''}`}
              >
                {h.person ? (
                  <Avatar person={h.person} size="sm" />
                ) : (
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-sunken text-ink-2">
                    <Icon name={h.icon ?? 'arrowRight'} className="h-3.5 w-3.5" />
                  </span>
                )}
                <span className="min-w-0">
                  <span className="block truncate text-[14px] text-ink">{h.label}</span>
                  <span className="block truncate text-[12px] text-ink-3">{h.detail}</span>
                </span>
              </button>
            </li>
          ))}
          {hits.length === 0 && <li className="px-4 py-6 text-center text-[12.5px] text-ink-3">Nothing matches "{q}".</li>}
        </ul>
      </div>
    </div>,
    document.body,
  )
}
