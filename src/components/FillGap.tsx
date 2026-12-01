import { Modal } from './ui/Modal'
import { Avatar } from './ui/Avatar'
import { Badge } from './ui/Badge'
import { Button } from './ui/Button'
import { useData } from '../store/useData'
import { personOf, townDay } from '../store/selectors'
import { shiftOf, storeById } from '../data/stores'
import { formatClock, formatDay } from '../domain/dates'
import { useAct } from './Decisions'
import type { ISODate, Person, Town } from '../domain/types'

export interface Gap {
  town: Town
  date: ISODate
  storeId: string
  shift: string
}

interface Candidate {
  person: Person
  why: string
  cost: 'none' | 'rest-day'
  rank: number
}

/** Who could fill a gap: spare hands first, then anyone on a shift with too many, then rest days. */
export function candidatesFor(gap: Gap): Candidate[] {
  const s = useData.getState()
  const { cells, coverage } = townDay(s, gap.town, gap.date)
  const out: Candidate[] = []
  for (const [id, cell] of cells) {
    const person = personOf(s, id)
    if (!person) continue
    if (cell.kind === 'shift') {
      if (cell.storeId === gap.storeId && cell.shift === gap.shift) continue
      const cov = coverage.find((c) => c.storeId === cell.storeId && c.shift === cell.shift)
      const label = `${storeById(cell.storeId)?.shortName} ${shiftOf(cell.storeId, cell.shift)?.label}`
      if (cell.support) out.push({ person, why: `Extra pair of hands at ${label}`, cost: 'none', rank: 0 })
      else if (cov && cov.people.length > cov.need) out.push({ person, why: `On ${label}, which has one more than it needs`, cost: 'none', rank: 1 })
    } else if (cell.kind === 'rest' && !cell.pendingLeave) {
      out.push({ person, why: 'On a rest day', cost: 'rest-day', rank: 2 })
    }
  }
  return out.sort((a, b) => a.rank - b.rank || a.person.name.localeCompare(b.person.name))
}

export function FillGap({ gap, onClose }: { gap: Gap | null; onClose: () => void }) {
  const act = useAct()
  const setCell = useData((s) => s.setCell)
  useData((s) => s.rosterEdits) // redraw when the roster changes
  if (!gap) return null
  const sh = shiftOf(gap.storeId, gap.shift)
  const store = storeById(gap.storeId)
  const list = candidatesFor(gap)
  return (
    <Modal
      open={!!gap}
      onClose={onClose}
      title={`Fill ${store?.shortName} ${sh?.label}`}
      subtitle={`${formatDay(gap.date)}, ${sh ? `${formatClock(sh.start)} to ${formatClock(sh.end)}` : ''}. People in ${gap.town} who are free.`}
    >
      {list.length === 0 ? (
        <p className="text-[13px] leading-relaxed text-ink-2">
          Everyone in {gap.town} is already on a shift that needs them, or on leave. The counter can open short, or a
          promoter from another town can be sent: change their roster from the Roster page.
        </p>
      ) : (
        <ul className="space-y-2">
          {list.map((c) => (
            <li key={c.person.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-line px-3 py-2.5">
              <Avatar person={c.person} size="sm" />
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-medium text-ink">{c.person.name}</p>
                <p className="text-[11.5px] text-ink-3">{c.why}</p>
              </div>
              {c.cost === 'rest-day' && <Badge tone="warn">One extra day's wages</Badge>}
              <Button
                size="sm"
                variant="primary"
                onClick={() => {
                  const ok = act(
                    setCell(c.person.id, gap.date, { kind: 'shift', storeId: gap.storeId, shift: gap.shift }),
                    `${c.person.name} is on ${store?.shortName} ${sh?.label} for ${formatDay(gap.date)}.`,
                  )
                  if (ok) onClose()
                }}
              >
                Put on this shift
              </Button>
            </li>
          ))}
        </ul>
      )}
    </Modal>
  )
}
