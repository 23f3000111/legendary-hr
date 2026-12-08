import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { PageHeader } from '../../components/ui/PageHeader'
import { Panel, PanelHeader, Rule } from '../../components/ui/Panel'
import { Button } from '../../components/ui/Button'
import { Badge } from '../../components/ui/Badge'
import { Avatar } from '../../components/ui/Avatar'
import { Icon } from '../../components/ui/icons'
import { Modal } from '../../components/ui/Modal'
import { Select } from '../../components/ui/Field'
import { FillGap, type Gap } from '../../components/FillGap'
import { useAct } from '../../components/Decisions'
import { SERIES } from '../../components/charts/MonthBars'
import { useData } from '../../store/useData'
import { useCan } from '../../store/useAuth'
import { useCtx } from '../../lib/hooks'
import { cellOf, holidayFor, personOf, townDay, townTeam, weekOf } from '../../store/selectors'
import { storesInTown, shiftOf, storeById, TOWNS, TOWN_STATE } from '../../data/stores'
import { addDays, dayName, formatClock, formatDay, formatRange, formatStamp, weekStart } from '../../domain/dates'
import { LEAVE_TYPES } from '../../domain/leave'
import type { ISODate, Person, RosterCell, Town } from '../../domain/types'
import { firstName } from '../../lib/labels'

/** Each of a town's stores keeps one colour on the grid, in the validated order. */
const storeColor = (town: Town, storeId: string) => {
  const ids = storesInTown(town, '2099-01-01').map((s) => s.id)
  return SERIES[Math.max(0, ids.indexOf(storeId)) % SERIES.length]
}

function Chip({ cell, town }: { cell: RosterCell; town: Town }) {
  if (cell.kind === 'shift') {
    const store = storeById(cell.storeId)
    const sh = shiftOf(cell.storeId, cell.shift)
    return (
      <span
        className={`relative block rounded-lg border border-line bg-surface px-2 py-1.5 text-left ${cell.pendingLeave ? 'hatch' : ''}`}
        style={{ borderLeft: `3px solid ${storeColor(town, cell.storeId)}` }}
      >
        <span className="block truncate text-[11.5px] font-medium text-ink">{store?.shortName}</span>
        <span className="block truncate text-[10.5px] text-ink-3">
          {sh?.label}
          {cell.support ? ', extra' : ''}
          {cell.pendingLeave ? ', leave asked' : ''}
        </span>
        {(cell.edited || cell.restDay) && (
          <span className={`absolute right-1 top-1 h-1.5 w-1.5 rounded-full ${cell.restDay ? 'bg-warn' : 'bg-honey'}`} title={cell.restDay ? 'On a rest day' : 'Changed by hand'} />
        )}
      </span>
    )
  }
  if (cell.kind === 'leave') {
    return (
      <span className="block rounded-lg border border-info/25 bg-info-soft px-2 py-1.5">
        <span className="block truncate text-[11.5px] font-medium text-info">{LEAVE_TYPES[cell.type].label}</span>
        <span className="block truncate text-[10.5px] text-ink-3">{cell.pending ? 'MC with Kelly' : cell.underlying ? `${storeById(cell.underlying.storeId)?.shortName} empty` : 'Off'}</span>
      </span>
    )
  }
  if (cell.kind === 'rest') {
    return (
      <span className={`block rounded-lg px-2 py-1.5 text-[11.5px] text-ink-3 ${cell.pendingLeave ? 'hatch' : 'bg-sunken/70'}`}>
        Rest{cell.edited ? ' (moved)' : ''}
      </span>
    )
  }
  return <span className="block px-2 py-1.5 text-[11px] text-ink-3/60">·</span>
}

function CellEditor({
  target,
  onClose,
}: {
  target: { person: Person; date: ISODate } | null
  onClose: () => void
}) {
  const s = useData()
  const act = useAct()
  if (!target) return null
  const { person, date } = target
  const town = person.town as Town
  const cell = cellOf(s, person.id, date)
  const cov = townDay(s, town, date).coverage
  const restDay = (date && new Date(`${date}T12:00:00Z`).getUTCDay()) === person.restDay
  const set = (edit: Parameters<typeof s.setCell>[2], words: string) => {
    if (act(s.setCell(person.id, date, edit), words)) onClose()
  }
  return (
    <Modal open onClose={onClose} title={`${person.name}, ${formatDay(date)}`} subtitle={restDay ? `This is ${person.name}'s rest day. A shift today pays an extra day's wages.` : `${town} counters`}>
      <div className="space-y-2">
        {storesInTown(town, date).flatMap((store) =>
          store.shifts.map((sh) => {
            const c = cov.find((x) => x.storeId === store.id && x.shift === sh.code)
            const here = cell.kind === 'shift' && cell.storeId === store.id && cell.shift === sh.code
            return (
              <button
                key={store.id + sh.code}
                disabled={here}
                onClick={() => set({ kind: 'shift', storeId: store.id, shift: sh.code }, `${person.name} is on ${store.shortName} ${sh.label} for ${formatDay(date)}.`)}
                className={`flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors ${here ? 'border-ink/30 bg-honey-soft/50' : 'border-line hover:border-ink/30 hover:bg-sunken/60'}`}
                style={{ borderLeft: `3px solid ${storeColor(town, store.id)}` }}
              >
                <span className="min-w-0 flex-1">
                  <span className="block text-[13px] font-medium text-ink">
                    {store.shortName} {sh.label}
                  </span>
                  <span className="block text-[11.5px] text-ink-3">
                    {formatClock(sh.start)} to {formatClock(sh.end)}
                  </span>
                </span>
                {here ? (
                  <Badge tone="active">Now</Badge>
                ) : c && c.short > 0 ? (
                  <Badge tone="critical">{c.short} short</Badge>
                ) : (
                  <span className="readout text-[11.5px] text-ink-3">
                    {c?.people.length ?? 0} of {c?.need ?? 1}
                  </span>
                )}
              </button>
            )
          }),
        )}
        <div className="flex flex-wrap gap-2 pt-2">
          {cell.kind !== 'rest' && (
            <Button variant="secondary" onClick={() => set({ kind: 'rest' }, `${person.name} rests on ${formatDay(date)}.`)}>
              Make it a rest day
            </Button>
          )}
          {(cell.kind === 'shift' || cell.kind === 'rest') && cell.edited && (
            <Button variant="ghost" onClick={() => set(null, `${person.name}'s ${formatDay(date)} is back to the plan.`)}>
              Back to the plan
            </Button>
          )}
        </div>
      </div>
    </Modal>
  )
}

export function RosterPage() {
  const s = useData()
  const can = useCan()
  const ctx = useCtx()
  const act = useAct()
  const [params, setParams] = useSearchParams()
  const town = (TOWNS.find((t) => t === params.get('town')) ?? 'Kuala Lumpur') as Town
  const monday = params.get('week') ?? weekStart(ctx.today)
  const [edit, setEdit] = useState<{ person: Person; date: ISODate } | null>(null)
  const [fill, setFill] = useState<Gap | null>(null)

  const week = weekOf(s, town, monday)
  const team = townTeam(s, town, monday)
  const stores = storesInTown(town, addDays(monday, 6))
  const editable = can.manageRoster && can.canEdit
  const go = (patch: Record<string, string>) => setParams({ town, week: monday, ...patch })
  const published = week.published
  const uncovered = week.issues.filter((i) => i.kind === 'uncovered' && i.date >= ctx.today)
  const others = week.issues.filter((i) => i.kind !== 'uncovered')

  return (
    <div className="space-y-5">
      <PageHeader
        title="Roster"
        meta={`Promoters rotate between their own town's counters. ${team.length} ${team.length === 1 ? 'person' : 'people'} in ${town} for ${stores.length} ${stores.length === 1 ? 'counter' : 'counters'}.`}
        actions={
          <>
            <Select value={town} onChange={(e) => go({ town: e.target.value })} className="w-[190px]">
              {TOWNS.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </Select>
            <div className="flex items-center rounded-xl border border-line bg-surface">
              <button onClick={() => go({ week: addDays(monday, -7) })} className="p-2.5 text-ink-2 hover:text-ink" aria-label="The week before">
                <Icon name="chevronLeft" className="h-4 w-4" />
              </button>
              <button onClick={() => go({ week: weekStart(ctx.today) })} className="px-2 text-[12.5px] font-medium text-ink">
                {formatRange(monday, addDays(monday, 6))}
              </button>
              <button onClick={() => go({ week: addDays(monday, 7) })} className="p-2.5 text-ink-2 hover:text-ink" aria-label="The week after">
                <Icon name="chevronRight" className="h-4 w-4" />
              </button>
            </div>
          </>
        }
      />

      <Panel>
        <div className="flex flex-wrap items-center gap-3 border-b border-line px-4 py-3 sm:px-5">
          {published ? (
            <Badge tone="good" icon="check">
              Published by {firstName(personOf(s, published.by)?.name ?? '')}, {formatStamp(published.at)}
            </Badge>
          ) : (
            <Badge tone="warn" icon="pencil">
              Draft: promoters do not see this week yet
            </Badge>
          )}
          <div className="flex flex-wrap gap-x-3 gap-y-1">
            {stores.map((st) => (
              <span key={st.id} className="flex items-center gap-1.5 text-[11.5px] text-ink-2">
                <span className="h-2.5 w-2.5 rounded-[3px]" style={{ background: storeColor(town, st.id) }} />
                {st.shortName}
              </span>
            ))}
          </div>
          {editable && (
            <div className="ml-auto flex gap-2">
              <Button size="sm" variant="ghost" icon="copy" onClick={() => act(s.copyWeek(town, addDays(monday, -7), monday), `Copied last week into ${formatRange(monday, addDays(monday, 6))}.`)}>
                Copy last week
              </Button>
              {!published && (
                <Button size="sm" variant="primary" icon="send" onClick={() => act(s.publishWeek(town, monday), `Published the ${town} roster. The team has been told.`)}>
                  Publish
                </Button>
              )}
            </div>
          )}
        </div>

        <div className="scroll-x px-4 pb-4 sm:px-5">
          <table className="w-full min-w-[860px] border-separate border-spacing-x-1.5 border-spacing-y-1.5">
            <thead>
              <tr>
                <th className="w-[170px] text-left text-[11px] font-medium text-ink-3">Person</th>
                {week.days.map((d) => {
                  const h = holidayFor(s, TOWN_STATE[town], d)
                  return (
                    <th key={d} className={`text-left text-[11px] font-medium ${d === ctx.today ? 'text-honey-ink' : 'text-ink-3'}`}>
                      {d === ctx.today ? 'Today' : `${dayName(d)} ${Number(d.slice(8))}`}
                      {h && <span className="block truncate text-[10px] font-normal text-info">{h.name}</span>}
                    </th>
                  )
                })}
              </tr>
            </thead>
            <tbody>
              {team.map((p) => (
                <tr key={p.id}>
                  <td className="pr-2">
                    <Link to={`/people/${p.id}`} className="flex items-center gap-2">
                      <Avatar person={p} size="xs" />
                      <span className="truncate text-[12px] font-medium text-ink hover:text-honey-ink">{p.name}</span>
                    </Link>
                  </td>
                  {week.days.map((d) => {
                    const cell = week.byDay.get(d)?.get(p.id) ?? cellOf(s, p.id, d)
                    const clickable = editable && d >= ctx.today && cell.kind !== 'none' && cell.kind !== 'leave'
                    return (
                      <td key={d} className="align-top">
                        {clickable ? (
                          <button onClick={() => setEdit({ person: p, date: d })} className="block w-full rounded-lg transition-transform hover:-translate-y-0.5">
                            <Chip cell={cell} town={town} />
                          </button>
                        ) : (
                          <Chip cell={cell} town={town} />
                        )}
                      </td>
                    )
                  })}
                </tr>
              ))}
              <tr>
                <td colSpan={8} className="pt-2">
                  <p className="text-[11px] font-semibold text-ink-2">People on each shift</p>
                </td>
              </tr>
              {stores.flatMap((st) =>
                st.shifts.map((sh) => (
                  <tr key={st.id + sh.code}>
                    <td className="pr-2 text-[11.5px] text-ink-2">
                      <span className="inline-block h-2 w-2 rounded-[2px]" style={{ background: storeColor(town, st.id) }} /> {st.shortName} {sh.label}
                    </td>
                    {week.days.map((d) => {
                      const c = townDay(s, town, d).coverage.find((x) => x.storeId === st.id && x.shift === sh.code)
                      if (!c) return <td key={d} className="text-[11px] text-ink-3/60">·</td>
                      const short = c.short > 0
                      return (
                        <td key={d}>
                          {short && editable && d >= ctx.today ? (
                            <button onClick={() => setFill({ town, date: d, storeId: st.id, shift: sh.code })} className="readout w-full rounded-md bg-critical-soft px-2 py-1 text-left text-[11.5px] font-semibold text-critical hover:bg-critical-soft">
                              {c.people.length} of {c.need} · fill
                            </button>
                          ) : (
                            <span className={`readout block rounded-md px-2 py-1 text-[11.5px] ${short ? 'bg-critical-soft font-semibold text-critical' : 'text-ink-2'}`}>
                              {c.people.length} of {c.need}
                            </span>
                          )}
                        </td>
                      )
                    })}
                  </tr>
                )),
              )}
            </tbody>
          </table>
        </div>
      </Panel>

      <div className="grid gap-5 lg:grid-cols-2">
        <Panel>
          <PanelHeader title="Shifts short this week" meta={uncovered.length ? 'From today on. Fill each from the people free that day.' : 'Every shift from today on has its people.'} />
          <Rule />
          <ul className="divide-y divide-line/70 px-5 sm:px-6">
            {uncovered.map((i) => (
              <li key={i.text} className="flex items-center justify-between gap-3 py-2.5 text-[12.5px]">
                <span className="text-ink">{i.text}</span>
                {editable && (
                  <Button size="sm" variant="secondary" onClick={() => setFill({ town, date: i.date, storeId: i.storeId!, shift: i.shift! })}>
                    Fill
                  </Button>
                )}
              </li>
            ))}
          </ul>
        </Panel>
        <Panel>
          <PanelHeader title="Worth a look" meta="Rest days worked and anyone without a rest day." />
          <Rule />
          <ul className="divide-y divide-line/70 px-5 sm:px-6">
            {others.length === 0 && <li className="py-5 text-[12.5px] text-ink-3">Nothing unusual this week.</li>}
            {others.map((i) => (
              <li key={i.text + i.personId + i.date} className="py-2.5 text-[12.5px] text-ink">
                <span className="font-medium">{personOf(s, i.personId!)?.name}</span>: {i.text}
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <CellEditor target={edit} onClose={() => setEdit(null)} />
      <FillGap gap={fill} onClose={() => setFill(null)} />
    </div>
  )
}
