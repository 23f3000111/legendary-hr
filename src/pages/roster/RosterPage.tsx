import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { PageHeader } from '../../components/ui/PageHeader'
import { Panel, PanelHeader } from '../../components/ui/Panel'
import { Button } from '../../components/ui/Button'
import { Badge } from '../../components/ui/Badge'
import { Avatar } from '../../components/ui/Avatar'
import { Icon } from '../../components/ui/icons'
import { Modal } from '../../components/ui/Modal'
import { Field, Select, SegmentedControl } from '../../components/ui/Field'
import { useToasts } from '../../components/ui/Toast'
import { FromTo } from '../../components/FromTo'
import { FillGap, type Gap } from '../../components/FillGap'
import { useAct } from '../../components/Decisions'
import { SERIES } from '../../components/charts/MonthBars'
import { useData } from '../../store/useData'
import { useCan } from '../../store/useAuth'
import { useCtx } from '../../lib/hooks'
import { cellOf, holidayFor, lentTo, personOf, townDay, townTeam, weekOf } from '../../store/selectors'
import { storesInTown, shiftOf, storeById, TOWNS, TOWN_STATE } from '../../data/stores'
import { addDays, dayName, daysBetween, DAYS_LONG, eachDay, formatClock, formatDay, formatRange, formatStamp, weekStart, weekday } from '../../domain/dates'
import { LEAVE_TYPES } from '../../domain/leave'
import type { ISODate, Person, RosterCell, RosterEdit, Town } from '../../domain/types'
import { firstName } from '../../lib/labels'

/** Each of a town's stores keeps one colour on the grid, in the validated order. */
const storeColor = (storeId: string) => {
  const town = storeById(storeId)?.town
  if (!town) return SERIES[0]
  const ids = storesInTown(town, '2099-01-01').map((s) => s.id)
  return SERIES[Math.max(0, ids.indexOf(storeId)) % SERIES.length]
}

function Chip({ cell }: { cell: RosterCell }) {
  if (cell.kind === 'shift') {
    const store = storeById(cell.storeId)
    const sh = shiftOf(cell.storeId, cell.shift)
    return (
      <span
        className={`relative block rounded-lg border border-line bg-surface px-2 py-1.5 text-left ${cell.pendingLeave ? 'hatch' : ''}`}
        style={{ borderLeft: `3px solid ${storeColor(cell.storeId)}` }}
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
  if (cell.kind === 'off' && cell.reason === 'removed') {
    return <span className="block rounded-lg border border-dashed border-line-strong px-2 py-1.5 text-[11.5px] text-ink-3">Off roster</span>
  }
  return <span className="block px-2 py-1.5 text-[11px] text-ink-3/60">·</span>
}

function CellEditor({ target, onClose }: { target: { person: Person; date: ISODate; town: Town } | null; onClose: () => void }) {
  const s = useData()
  const act = useAct()
  if (!target) return null
  const { person, date, town } = target
  const cell = cellOf(s, person.id, date)
  const cov = townDay(s, town, date).coverage
  const restDay = weekday(date) === person.restDay
  const set = (edit: RosterEdit | null, words: string) => {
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
                className={`flex w-full items-center gap-3 rounded-[16px] border px-3 py-2.5 text-left transition-colors ${here ? 'border-ink/30 bg-honey-soft/50' : 'border-line hover:border-ink/30 hover:bg-sunken/60'}`}
                style={{ borderLeft: `3px solid ${storeColor(store.id)}` }}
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
          {!(cell.kind === 'off' && cell.reason === 'removed') && (
            <Button variant="secondary" icon="userMinus" onClick={() => set({ kind: 'off' }, `${person.name} is off the roster on ${formatDay(date)}.`)}>
              Take off the roster
            </Button>
          )}
          {((cell.kind === 'shift' || cell.kind === 'rest') && cell.edited) || (cell.kind === 'off' && cell.reason === 'removed') ? (
            <Button variant="ghost" onClick={() => set(null, `${person.name}'s ${formatDay(date)} is back to the plan.`)}>
              Back to the plan
            </Button>
          ) : null}
        </div>
      </div>
    </Modal>
  )
}

type Mode = 'add' | 'adjust' | 'remove'

const MODE_WORDS: Record<Mode, { title: string; subtitle: string; button: string }> = {
  add: {
    title: 'Add staff to the roster',
    subtitle: "Put a promoter on one of this town's counters for a run of days: someone from another town, or one of the town's own on days they are free.",
    button: 'Add to the roster',
  },
  adjust: {
    title: 'Adjust shifts',
    subtitle: 'Move someone to another counter or shift, or give them rest days, for a run of days.',
    button: 'Save the change',
  },
  remove: {
    title: 'Remove staff from the roster',
    subtitle: 'Off the roster on these days: no shift, nothing to clock, and their place shows as a gap to fill.',
    button: 'Remove from the roster',
  },
}

/** Add, adjust or remove someone on the roster by hand, for a run of days at once. */
function StaffAction({
  mode,
  town,
  from,
  to,
  team,
  onClose,
}: {
  mode: Mode | null
  town: Town
  from: ISODate
  to: ISODate
  team: Person[]
  onClose: () => void
}) {
  const s = useData()
  const ctx = useCtx()
  const push = useToasts((x) => x.push)
  const start = from < ctx.today ? ctx.today : from
  const [personId, setPersonId] = useState('')
  const [range, setRange] = useState<{ from: ISODate; to: ISODate } | null>(null)
  const [slot, setSlot] = useState('')
  const [skipRest, setSkipRest] = useState<'skip' | 'all'>('skip')
  if (!mode) return null
  const words = MODE_WORDS[mode]
  const r = range ?? { from: start, to: to < start ? start : to }
  const promoters = s.people.filter((p) => p.role === 'promoter' && p.status !== 'left' && p.joinedOn <= r.to)
  const choices = mode === 'add' ? [...promoters.filter((p) => p.town === town), ...promoters.filter((p) => p.town !== town)] : team
  const person = choices.find((p) => p.id === personId) ?? choices[0]
  const slots = storesInTown(town, r.from).flatMap((st) => st.shifts.map((sh) => ({ value: `${st.id}|${sh.code}`, label: `${st.shortName} ${sh.label}, ${formatClock(sh.start)} to ${formatClock(sh.end)}` })))
  const chosenSlot = slot || (mode === 'adjust' ? 'rest' : slots[0]?.value ?? '')
  const close = () => {
    setPersonId('')
    setRange(null)
    setSlot('')
    onClose()
  }

  const apply = () => {
    if (!person) return
    const edit: RosterEdit =
      mode === 'remove' ? { kind: 'off' } : chosenSlot === 'rest' ? { kind: 'rest' } : { kind: 'shift', storeId: chosenSlot.split('|')[0], shift: chosenSlot.split('|')[1] }
    let done = 0
    let error = ''
    for (const d of eachDay(r.from, r.to)) {
      if (d < ctx.today) continue
      if (mode !== 'remove' && edit.kind === 'shift' && skipRest === 'skip' && weekday(d) === person.restDay) continue
      const res = useData.getState().setCell(person.id, d, edit)
      if (res.ok) done++
      else if (!error) error = res.error
    }
    if (done === 0) {
      push(error || 'Nothing to change on those days.', 'critical')
      return
    }
    const what =
      edit.kind === 'off'
        ? 'off the roster'
        : edit.kind === 'rest'
          ? 'resting'
          : `on ${storeById(edit.storeId)?.shortName} ${shiftOf(edit.storeId, edit.shift)?.label}`
    push(`${person.name} is ${what} for ${done} ${done === 1 ? 'day' : 'days'}, ${formatRange(r.from, r.to)}.`, 'good')
    close()
  }

  return (
    <Modal
      open
      onClose={close}
      title={words.title}
      subtitle={words.subtitle}
      width="max-w-xl"
      footer={
        <>
          <Button variant="ghost" onClick={close}>
            Cancel
          </Button>
          <Button variant={mode === 'remove' ? 'danger' : 'primary'} onClick={apply} disabled={!person}>
            {words.button}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Who">
          <Select value={person?.id ?? ''} onChange={(e) => setPersonId(e.target.value)}>
            {mode === 'add' ? (
              <>
                <optgroup label={`${town} team`}>
                  {choices.filter((p) => p.town === town).map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </optgroup>
                {TOWNS.filter((t) => t !== town).map((t) => (
                  <optgroup key={t} label={`From ${t}`}>
                    {choices.filter((p) => p.town === t).map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </>
            ) : (
              choices.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                  {p.town !== town ? ` (from ${p.town})` : ''}
                </option>
              ))
            )}
          </Select>
        </Field>
        <div>
          <FromTo from={r.from} to={r.to} min={ctx.today} maxDays={31} onChange={(f, t) => setRange({ from: f, to: t })} label="Days" />
          <p className="mt-1.5 text-[12px] text-ink-3">
            {daysBetween(r.from, r.to) + 1} {daysBetween(r.from, r.to) === 0 ? 'day' : 'days'}. Days before today are left as they were.
          </p>
        </div>
        {mode !== 'remove' && (
          <Field label="Counter and shift">
            <Select value={chosenSlot} onChange={(e) => setSlot(e.target.value)}>
              {mode === 'adjust' && <option value="rest">A rest day</option>}
              {slots.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </Select>
          </Field>
        )}
        {mode !== 'remove' && chosenSlot !== 'rest' && person?.restDay !== undefined && (
          <div>
            <p className="eyebrow mb-1.5">{`${person.name}'s rest day (${DAYS_LONG[person.restDay]})`}</p>
            <SegmentedControl
              size="sm"
              value={skipRest}
              onChange={setSkipRest}
              options={[
                { value: 'skip', label: 'Keep it free' },
                { value: 'all', label: 'Work it too (an extra day’s wages)' },
              ]}
            />
          </div>
        )}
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
  const from = params.get('from') ?? params.get('week') ?? weekStart(ctx.today)
  const toParam = params.get('to')
  const to = toParam && toParam >= from ? toParam : addDays(from, 6)
  const [edit, setEdit] = useState<{ person: Person; date: ISODate; town: Town } | null>(null)
  const [fill, setFill] = useState<Gap | null>(null)
  const [mode, setMode] = useState<Mode | null>(null)

  const days = eachDay(from, to)
  const span = days.length
  const weeks = [...new Set(days.map((d) => weekStart(d)))]
  const team = townTeam(s, town, from, span)
  const stores = storesInTown(town, to)
  const editable = can.manageRoster && can.canEdit
  const go = (patch: Record<string, string>) => setParams({ town, from, to, ...patch })
  const issues = weeks.flatMap((m) => weekOf(s, town, m).issues).filter((i) => i.kind === 'seven-days' || (i.date >= from && i.date <= to))
  const uncovered = issues.filter((i) => i.kind === 'uncovered' && i.date >= ctx.today)
  const others = issues.filter((i) => i.kind !== 'uncovered')

  return (
    <div className="space-y-5">
      <PageHeader
        title="Roster"
        meta={`Promoters rotate between their own town's counters. ${team.length} ${team.length === 1 ? 'person' : 'people'} in ${town} for ${stores.length} ${stores.length === 1 ? 'counter' : 'counters'}.`}
        actions={
          <>
            <label className="block">
              <span className="eyebrow mb-1 block">Town</span>
              <Select value={town} onChange={(e) => go({ town: e.target.value })} className="w-[200px]">
                {TOWNS.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </Select>
            </label>
            <FromTo from={from} to={to} onChange={(f, t) => go({ from: f, to: t })} label="Roster" />
            <div className="flex items-center gap-1 self-end">
              <button onClick={() => go({ from: addDays(from, -span), to: addDays(to, -span) })} className="flex h-10 w-10 items-center justify-center rounded-full bg-surface text-ink-2 ring-1 ring-line hover:text-ink" aria-label="The days before">
                <Icon name="chevronLeft" className="h-4 w-4" />
              </button>
              <button onClick={() => go({ from: weekStart(ctx.today), to: addDays(weekStart(ctx.today), 6) })} className="h-10 rounded-full bg-surface px-4 text-[13px] text-ink ring-1 ring-line hover:ring-line-strong">
                This week
              </button>
              <button onClick={() => go({ from: addDays(from, span), to: addDays(to, span) })} className="flex h-10 w-10 items-center justify-center rounded-full bg-surface text-ink-2 ring-1 ring-line hover:text-ink" aria-label="The days after">
                <Icon name="chevronRight" className="h-4 w-4" />
              </button>
            </div>
          </>
        }
      />

      <Panel>
        <div className="space-y-3 border-b border-line px-5 py-4 sm:px-6">
          <div className="flex flex-wrap items-center gap-2">
            {weeks.map((m) => {
              const pub = s.published[`${town}|${m}`]
              return (
                <span key={m} className="flex flex-wrap items-center gap-1.5">
                  {pub ? (
                    <Badge tone="good" icon="check">
                      {formatRange(m, addDays(m, 6))}: published by {firstName(personOf(s, pub.by)?.name ?? '')}, {formatStamp(pub.at)}
                    </Badge>
                  ) : (
                    <Badge tone="warn" icon="pencil">
                      {formatRange(m, addDays(m, 6))}: draft, promoters do not see it yet
                    </Badge>
                  )}
                  {editable && !pub && (
                    <>
                      <Button size="sm" variant="ghost" icon="copy" onClick={() => act(s.copyWeek(town, addDays(m, -7), m), `Copied the week before into ${formatRange(m, addDays(m, 6))}.`)}>
                        Copy the week before
                      </Button>
                      <Button size="sm" variant="primary" icon="send" onClick={() => act(s.publishWeek(town, m), `Published the ${town} roster for ${formatRange(m, addDays(m, 6))}. The team has been told.`)}>
                        Publish
                      </Button>
                    </>
                  )}
                </span>
              )
            })}
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            {stores.map((st) => (
              <span key={st.id} className="flex items-center gap-1.5 text-[12px] text-ink-2">
                <span className="h-2.5 w-2.5 rounded-[3px]" style={{ background: storeColor(st.id) }} />
                {st.shortName}
              </span>
            ))}
            {editable && (
              <div className="ml-auto flex flex-wrap gap-2">
                <Button size="sm" variant="primary" icon="userPlus" onClick={() => setMode('add')}>
                  Add staff
                </Button>
                <Button size="sm" variant="secondary" icon="pencil" onClick={() => setMode('adjust')}>
                  Adjust shifts
                </Button>
                <Button size="sm" variant="secondary" icon="userMinus" onClick={() => setMode('remove')}>
                  Remove staff
                </Button>
              </div>
            )}
          </div>
        </div>

        <div className="scroll-x px-5 pb-4 sm:px-6">
          <table className="w-full border-separate border-spacing-x-1.5 border-spacing-y-1.5" style={{ minWidth: 190 + span * 118 }}>
            <thead>
              <tr>
                <th className="sticky left-0 z-10 w-[180px] bg-surface/95 text-left text-[11.5px] font-medium text-ink-3">Person</th>
                {days.map((d) => {
                  const h = holidayFor(s, TOWN_STATE[town], d)
                  return (
                    <th key={d} className={`min-w-[112px] text-left text-[11.5px] font-medium ${d === ctx.today ? 'text-honey-ink' : 'text-ink-3'}`}>
                      {d === ctx.today ? 'Today' : `${dayName(d)} ${Number(d.slice(8))}`}
                      {Number(d.slice(8)) === 1 || d === from ? <span className="ml-1 font-normal text-ink-3">{formatDay(d).split(' ').pop()}</span> : null}
                      {h && <span className="block truncate text-[10px] font-normal text-good">{h.name}</span>}
                    </th>
                  )
                })}
              </tr>
            </thead>
            <tbody>
              {team.map((p) => {
                const visitor = p.town !== town
                return (
                  <tr key={p.id}>
                    <td className="sticky left-0 z-10 bg-surface/95 pr-2">
                      <Link to={`/people/${p.id}`} className="flex items-center gap-2">
                        <Avatar person={p} size="xs" />
                        <span className="min-w-0">
                          <span className="block truncate text-[12.5px] font-medium text-ink hover:text-honey-ink">{p.name}</span>
                          {visitor && <span className="block truncate text-[10.5px] text-ink-3">Lent from {p.town}</span>}
                        </span>
                      </Link>
                    </td>
                    {days.map((d) => {
                      const cell = cellOf(s, p.id, d)
                      // Someone lent in shows only on the days they are here.
                      const here = !visitor || lentTo(s, p.id, d) === town
                      const clickable = editable && here && d >= ctx.today && cell.kind !== 'none' && cell.kind !== 'leave'
                      return (
                        <td key={d} className="align-top">
                          {!here ? (
                            <span className="block px-2 py-1.5 text-[11px] text-ink-3/60">·</span>
                          ) : clickable ? (
                            <button onClick={() => setEdit({ person: p, date: d, town })} className="block w-full rounded-lg transition-transform hover:-translate-y-0.5">
                              <Chip cell={cell} />
                            </button>
                          ) : (
                            <Chip cell={cell} />
                          )}
                        </td>
                      )
                    })}
                  </tr>
                )
              })}
              <tr>
                <td colSpan={span + 1} className="pt-2">
                  <p className="text-[12px] font-medium text-ink-2">People on each shift</p>
                </td>
              </tr>
              {stores.flatMap((st) =>
                st.shifts.map((sh) => (
                  <tr key={st.id + sh.code}>
                    <td className="sticky left-0 z-10 bg-surface/95 pr-2 text-[12px] text-ink-2">
                      <span className="inline-block h-2 w-2 rounded-[2px]" style={{ background: storeColor(st.id) }} /> {st.shortName} {sh.label}
                    </td>
                    {days.map((d) => {
                      const c = townDay(s, town, d).coverage.find((x) => x.storeId === st.id && x.shift === sh.code)
                      if (!c) return <td key={d} className="text-[11px] text-ink-3/60">·</td>
                      const short = c.short > 0
                      return (
                        <td key={d}>
                          {short && editable && d >= ctx.today ? (
                            <button onClick={() => setFill({ town, date: d, storeId: st.id, shift: sh.code })} className="readout w-full rounded-md bg-critical-soft px-2 py-1 text-left text-[11.5px] font-semibold text-critical">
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
          <PanelHeader title="Shifts short" meta={uncovered.length ? 'From today on, in these dates. Fill each from the people free that day.' : 'Every shift from today on has its people.'} />
          <ul className="px-3 pb-3">
            {uncovered.map((i) => (
              <li key={i.text} className="flex items-center justify-between gap-3 rounded-[14px] px-3 py-2.5 text-[13px]">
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
          <ul className="px-3 pb-3">
            {others.length === 0 && <li className="px-3 pb-3 text-[13px] text-ink-3">Nothing unusual in these dates.</li>}
            {others.map((i) => (
              <li key={i.text + i.personId + i.date} className="rounded-[14px] px-3 py-2.5 text-[13px] text-ink">
                <span className="font-medium">{personOf(s, i.personId!)?.name}</span>: {i.text}
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <CellEditor target={edit} onClose={() => setEdit(null)} />
      <FillGap gap={fill} onClose={() => setFill(null)} />
      <StaffAction mode={mode} town={town} from={from} to={to} team={team} onClose={() => setMode(null)} />
    </div>
  )
}
