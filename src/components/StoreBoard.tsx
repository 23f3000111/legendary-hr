import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Panel, PanelHeader, Rule } from './ui/Panel'
import { Avatar, type Presence } from './ui/Avatar'
import { Badge } from './ui/Badge'
import { Icon } from './ui/icons'
import { Modal } from './ui/Modal'
import { buttonClasses } from './ui/Button'
import { useData } from '../store/useData'
import { boardOf, officeBoard, townDay, type BoardPerson, type BoardState, type StoreBoard as Board } from '../store/selectors'
import { shiftOf, storeById, TOWNS } from '../data/stores'
import { addDays, formatClock, formatDay, weekStart } from '../domain/dates'
import { LEAVE_TYPES } from '../domain/leave'
import type { Ctx } from '../store/selectors'
import type { Town } from '../domain/types'

const PRESENCE: Record<BoardState, Presence> = {
  in: 'in',
  late: 'late',
  'not-in': 'not-in',
  upcoming: 'none',
  done: 'done',
  leave: 'away',
}

/** What a person's state reads as, in words beside the face. */
export function stateWords(b: BoardPerson): { text: string; tone: 'good' | 'warn' | 'critical' | 'neutral' } {
  const d = b.day
  switch (b.state) {
    case 'in':
      return { text: d?.in ? `In at ${formatClock(d.in)}` : 'In', tone: 'good' }
    case 'late':
      return { text: d?.in ? `Late, in at ${formatClock(d.in)}` : 'Late', tone: 'warn' }
    case 'not-in':
      return { text: 'Not clocked in', tone: 'critical' }
    case 'done':
      return { text: d?.out ? `Finished at ${formatClock(d.out)}` : 'Finished', tone: 'neutral' }
    case 'leave':
      return { text: 'On leave', tone: 'neutral' }
    default: {
      const start = d?.start
      return { text: start ? `Starts ${formatClock(start)}` : 'Later today', tone: 'neutral' }
    }
  }
}

const toneText = { good: 'text-good', warn: 'text-warn', critical: 'text-critical', neutral: 'text-ink-3' }

function PersonLine({ b }: { b: BoardPerson }) {
  const words = stateWords(b)
  return (
    <li className="flex items-center gap-2.5">
      <Avatar person={b.person} size="sm" presence={PRESENCE[b.state]} photo={b.day?.photo} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[12.5px] font-medium text-ink">{b.person.name}</span>
        <span className={`block truncate text-[11px] ${toneText[words.tone]}`}>{words.text}</span>
      </span>
    </li>
  )
}

function StoreCard({ board, onOpen }: { board: Board; onOpen: () => void }) {
  const store = storeById(board.storeId)!
  const shifts = store.shifts
  return (
    <button
      onClick={onOpen}
      className="group flex h-full flex-col rounded-2xl border border-line bg-surface p-3.5 text-left transition-all duration-200 ease-luxe hover:-translate-y-0.5 hover:border-ink/30 hover:shadow-glass"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-[10.5px] font-medium text-ink-3">{store.town}</p>
          <p className="truncate font-display text-[14px] font-semibold text-ink">{store.shortName}</p>
          <p className="truncate text-[11px] text-ink-3">{store.hours[0]}</p>
        </div>
        {board.short > 0 ? (
          <Badge tone="critical" icon="alert">
            {board.short} short
          </Badge>
        ) : (
          <Badge tone="good" icon="check">
            Covered
          </Badge>
        )}
      </div>
      <div className="mt-3 space-y-2.5">
        {shifts.map((sh) => {
          const people = board.people.filter((p) => p.shift === sh.code)
          const cov = board.coverage.find((c) => c.shift === sh.code)
          return (
            <div key={sh.code}>
              <p className="mb-1.5 text-[10.5px] font-medium text-ink-3">
                {sh.label} · {formatClock(sh.start)} to {formatClock(sh.end)}
              </p>
              <ul className="space-y-1.5">
                {people.map((b) => (
                  <PersonLine key={b.person.id} b={b} />
                ))}
                {cov && cov.short > 0 && (
                  <li className="flex items-center gap-2.5 rounded-lg border border-dashed border-critical/40 bg-critical-soft px-2 py-1.5 text-[11.5px] text-critical">
                    <Icon name="alert" className="h-3.5 w-3.5 shrink-0" />
                    {cov.short === cov.need ? 'Nobody on this shift' : `${cov.short} more needed`}
                  </li>
                )}
              </ul>
            </div>
          )
        })}
        {board.away.length > 0 && (
          <p className="text-[11px] text-ink-3">
            {board.away.map((p) => p.name).join(', ')} {board.away.length === 1 ? 'is' : 'are'} away today.
          </p>
        )}
      </div>
    </button>
  )
}

/** One store's day, in a pop-up first, as the client asked of the CRM. */
function StoreDetail({ storeId, ctx, onClose }: { storeId: string | null; ctx: Ctx; onClose: () => void }) {
  const state = useData()
  if (!storeId) return null
  const store = storeById(storeId)!
  const board = boardOf(state, ctx).find((b) => b.storeId === storeId)
  const monday = weekStart(ctx.today)
  const week = Array.from({ length: 7 }, (_, i) => addDays(monday, i))
  return (
    <Modal
      open={!!storeId}
      onClose={onClose}
      title={store.name}
      subtitle={`${store.town} · ${store.hours.join(' · ')}${store.hoursToConfirm ? ' (to confirm with Davy)' : ''}`}
      width="max-w-2xl"
      footer={
        <Link to={`/roster?town=${encodeURIComponent(store.town)}`} onClick={onClose} className={buttonClasses('primary')}>
          <Icon name="calendar" className="h-4 w-4" />
          Open the {store.town} roster
        </Link>
      }
    >
      <p className="eyebrow mb-2">Today</p>
      <div className="space-y-2">
        {board?.people.map((b) => {
          const words = stateWords(b)
          const sh = shiftOf(storeId, b.shift)
          return (
            <div key={b.person.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-line px-3 py-2">
              <Avatar person={b.person} presence={PRESENCE[b.state]} photo={b.day?.photo} />
              <div className="min-w-0 flex-1">
                <Link to={`/people/${b.person.id}`} onClick={onClose} className="text-[13px] font-medium text-ink hover:text-honey-ink">
                  {b.person.name}
                </Link>
                <p className="text-[11.5px] text-ink-3">
                  {sh?.label}, {sh && formatClock(sh.start)} to {sh && formatClock(sh.end)}
                </p>
              </div>
              <span className={`text-[12px] ${toneText[words.tone]}`}>{words.text}</span>
              {b.day?.located && b.day.in && (
                <Badge tone="good" icon="pin">
                  At the counter
                </Badge>
              )}
            </div>
          )
        })}
        {board && board.people.length === 0 && <p className="text-[12.5px] text-ink-3">Nobody is rostered here today.</p>}
      </div>

      <p className="eyebrow mb-2 mt-5">This week</p>
      <div className="scroll-x">
        <table className="w-full min-w-[520px] text-[12px]">
          <thead>
            <tr className="text-left text-ink-3">
              <th className="pb-1.5 font-medium">Shift</th>
              {week.map((d) => (
                <th key={d} className={`pb-1.5 font-medium ${d === ctx.today ? 'text-honey-ink' : ''}`}>
                  {formatDay(d).split(' ').slice(0, 2).join(' ')}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {store.shifts.map((sh) => (
              <tr key={sh.code} className="border-t border-line/70">
                <td className="py-1.5 pr-2 text-ink-2">{sh.label}</td>
                {week.map((d) => {
                  const cov = townDay(state, store.town as Town, d).coverage.find((c) => c.storeId === storeId && c.shift === sh.code)
                  return (
                    <td key={d} className="py-1.5 pr-2">
                      {cov && cov.short > 0 ? (
                        <span className="font-medium text-critical">Short</span>
                      ) : (
                        <span className="readout text-ink-2">{cov?.people.length ?? 0}</span>
                      )}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Modal>
  )
}

/** Every open counter, grouped by town: who is in, who is late, which shift has nobody. */
export function CountersBoard({ ctx, compact = false }: { ctx: Ctx; compact?: boolean }) {
  const state = useData()
  const boards = boardOf(state, ctx)
  const office = officeBoard(state, ctx)
  const [open, setOpen] = useState<string | null>(null)
  const inNow = boards.flatMap((b) => b.people).filter((p) => p.state === 'in' || p.state === 'late').length
  const short = boards.reduce((a, b) => a + b.short, 0)

  return (
    <Panel id="counters">
      <PanelHeader
        title="At the counters now"
        meta={`${inNow} clocked in across ${boards.length} counters.${short > 0 ? ` ${short} shift${short === 1 ? '' : 's'} today ${short === 1 ? 'has' : 'have'} nobody or too few.` : ' Every shift today is covered.'}`}
        action={
          <Link to="/attendance" className={buttonClasses('secondary', 'sm')}>
            Attendance
          </Link>
        }
      />
      <Rule />
      <div className="space-y-5 px-4 py-4 sm:px-5">
        <div className={`grid gap-3 ${compact ? 'sm:grid-cols-2' : 'sm:grid-cols-2 xl:grid-cols-3'}`}>
          {TOWNS.flatMap((town) => boards.filter((b) => storeById(b.storeId)?.town === town)).map((b) => (
            <StoreCard key={b.storeId} board={b} onOpen={() => setOpen(b.storeId)} />
          ))}
        </div>
        {office.length > 0 && (
          <section>
            <p className="mb-2 text-[12px] font-semibold text-ink-2">Head office and warehouse</p>
            <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
              {office.map((b) => (
                <li key={b.person.id} className="rounded-xl border border-line bg-surface px-3 py-2">
                  <ul>
                    <PersonLine b={b} />
                  </ul>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
      <StoreDetail storeId={open} ctx={ctx} onClose={() => setOpen(null)} />
    </Panel>
  )
}

export const leaveWord = (type: keyof typeof LEAVE_TYPES) => LEAVE_TYPES[type].label
