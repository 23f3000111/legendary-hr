import { useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Panel } from '../../components/ui/Panel'
import { Button, buttonClasses } from '../../components/ui/Button'
import { Avatar } from '../../components/ui/Avatar'
import { Badge } from '../../components/ui/Badge'
import { DataTable } from '../../components/ui/DataTable'
import { ChipToggle, SegmentedControl, TextInput } from '../../components/ui/Field'
import { FilterChips } from '../../components/ui/Tabs'
import { Icon } from '../../components/ui/icons'
import { Modal } from '../../components/ui/Modal'
import { PersonForm } from './PersonForm'
import { PersonCard } from './PersonCard'
import { useData } from '../../store/useData'
import { useCan } from '../../store/useAuth'
import { useCtx } from '../../lib/hooks'
import { cellOf } from '../../store/selectors'
import { cellWords } from '../me/MyRoster'
import { TOWNS } from '../../data/stores'
import { daysBetween, formatDate, formatShort, monthOf, monthShort, yearOf } from '../../domain/dates'
import type { Department, Person } from '../../domain/types'

const GROUPS: (Department | 'Everyone')[] = ['Everyone', 'Leadership', 'Finance', 'Warehouse', 'Stores']

export function statusBadges(p: Person, today: string) {
  const out: { text: string; tone: 'active' | 'warn' | 'neutral' | 'info' | 'critical' }[] = []
  if (p.joinedOn > today) out.push({ text: `Joins ${formatDate(p.joinedOn)}`, tone: 'active' })
  else if (p.leftOn && p.leftOn < today) out.push({ text: `Left ${formatDate(p.leftOn)}`, tone: 'neutral' })
  else if (p.leftOn) out.push({ text: `Leaving ${formatDate(p.leftOn)}`, tone: 'warn' })
  else if (!p.confirmedOn && p.probationEndsOn) out.push({ text: p.probationEndsOn < today ? 'Probation overdue' : 'On probation', tone: p.probationEndsOn < today ? 'critical' : 'info' })
  if (p.invented) out.push({ text: 'Invented for the demo', tone: 'neutral' })
  return out
}

/** The hierarchy chart the client drew for the CRM, with the people on it. */
function OrgChart({ people, onOpen }: { people: Person[]; onOpen: (p: Person) => void }) {
  const by = (role: string) => people.filter((p) => p.role === role && p.status !== 'left')
  const Card = ({ p, note }: { p: Person; note?: string }) => (
    <button onClick={() => onOpen(p)} className="flex w-full items-center gap-2.5 rounded-[16px] border border-line bg-surface px-3 py-2 text-left shadow-glass transition-colors hover:border-ink/30">
      <Avatar person={p} size="sm" />
      <span className="min-w-0">
        <span className="block truncate text-[12.5px] font-medium text-ink">{p.name}</span>
        <span className="block truncate text-[10.5px] text-ink-3">{note ?? p.title}</span>
      </span>
    </button>
  )
  const Box = ({ title, list }: { title: string; list: Person[] }) => (
    <div className="rounded-2xl border border-line bg-surface-2 p-3">
      <p className="mb-2 text-[11.5px] font-semibold text-ink-2">
        {title} <span className="font-normal text-ink-3">· {list.length}</span>
      </p>
      <div className="space-y-1.5">
        {list.map((p) => (
          <Card key={p.id} p={p} />
        ))}
      </div>
    </div>
  )
  const line = <div className="mx-auto h-5 w-px bg-line-strong" />
  const vins = by('director')[0]
  const davy = by('md')[0]
  const chloe = by('pa')[0]
  const kelly = by('ops')[0]
  const promoters = by('promoter')
  return (
    <div className="scroll-x">
      <div className="mx-auto min-w-[720px] max-w-4xl py-2">
        <div className="mx-auto w-64">{vins && <Card p={vins} note="Director (Founder) · sees all, edits nothing" />}</div>
        {line}
        <div className="relative mx-auto grid w-full grid-cols-[1fr_256px_1fr] items-center gap-4">
          <div className="justify-self-end">{chloe && <Card p={chloe} note="PA to the Managing Director" />}</div>
          <div>{davy && <Card p={davy} note="Managing Director · approves" />}</div>
          <div />
        </div>
        {line}
        <div className="mx-auto w-64">{kelly && <Card p={kelly} note="Operational Manager · approves" />}</div>
        {line}
        <div className="grid grid-cols-2 gap-4">
          <Box title="Finance" list={by('finance')} />
          <Box title="Warehouse" list={by('warehouse')} />
        </div>
        {line}
        <div className="rounded-2xl border border-line bg-surface-2 p-3">
          <p className="mb-2 text-[11.5px] font-semibold text-ink-2">
            Store promoters <span className="font-normal text-ink-3">· {promoters.length} in six towns</span>
          </p>
          <div className="grid grid-cols-3 gap-3">
            {TOWNS.map((t) => (
              <div key={t}>
                <p className="mb-1.5 text-[11px] text-ink-3">{t}</p>
                <div className="flex flex-wrap gap-1.5">
                  {promoters
                    .filter((p) => p.town === t)
                    .map((p) => (
                      <button key={p.id} onClick={() => onOpen(p)} title={p.name} className="rounded-full">
                        <Avatar person={p} size="sm" />
                      </button>
                    ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

/** One word for where a person stands today, as the list shows it: Active, New, Away, Leaving. */
export function personStatus(p: Person, onLeave: boolean, today: string): { text: string; tone: 'active' | 'good' | 'warn' | 'neutral' | 'info' | 'critical' } {
  if (p.joinedOn > today) return { text: `Joins ${formatShort(p.joinedOn)}`, tone: 'active' }
  if (p.leftOn && p.leftOn < today) return { text: 'Left', tone: 'neutral' }
  if (p.leftOn) return { text: `Leaving ${formatShort(p.leftOn)}`, tone: 'warn' }
  if (onLeave) return { text: 'Away', tone: 'warn' }
  if (daysBetween(p.joinedOn, today) <= 30) return { text: 'New', tone: 'active' }
  if (!p.confirmedOn && p.probationEndsOn) return p.probationEndsOn < today ? { text: 'Probation overdue', tone: 'critical' } : { text: 'Probation', tone: 'info' }
  return { text: 'Active', tone: 'good' }
}

export function PeoplePage() {
  const s = useData()
  const can = useCan()
  const ctx = useCtx()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const [view, setView] = useState<'list' | 'chart'>('list')
  const [group, setGroup] = useState<(typeof GROUPS)[number]>('Everyone')
  const [town, setTown] = useState<string>('')
  const [q, setQ] = useState('')
  const [showLeft, setShowLeft] = useState(false)
  const [card, setCard] = useState<Person | null>(null)
  const adding = params.get('add') === '1'

  const visible = s.people.filter((p) => !p.hidden && p.employee)
  const pool = visible.filter((p) => (showLeft ? true : p.status !== 'left'))
  const rows = useMemo(() => {
    const term = q.trim().toLowerCase()
    return pool
      .filter((p) => group === 'Everyone' || p.department === group)
      .filter((p) => !town || p.town === town)
      .filter((p) => !term || p.name.toLowerCase().includes(term) || p.username.includes(term) || p.title.toLowerCase().includes(term) || (p.town ?? '').toLowerCase().includes(term))
      .sort((a, b) => GROUPS.indexOf(a.department) - GROUPS.indexOf(b.department) || (a.town ?? '').localeCompare(b.town ?? '') || a.name.localeCompare(b.name))
  }, [pool, q, group, town])

  const current = visible.filter((p) => p.status !== 'left' && p.joinedOn <= ctx.today)
  const counters = current.filter((p) => p.role === 'promoter').length

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div className="min-w-0">
          <h1 className="page-title text-ink">People</h1>
          <p className="mt-2 text-[14px] text-ink-2">
            {current.length} on the team: {current.length - counters} at head office and the warehouse, {counters} at the counters in six towns.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {view === 'list' && (
            <div className="relative w-full sm:w-[290px]">
              <Icon name="search" className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-3" />
              <TextInput value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name, role or town" className="bg-surface/80 pl-10 pr-9" aria-label="Search people" />
              {q && (
                <button onClick={() => setQ('')} aria-label="Clear the search" className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-ink-3 hover:text-ink">
                  <Icon name="x" className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          )}
          <SegmentedControl
            value={view}
            onChange={setView}
            options={[
              { value: 'list', label: 'List' },
              { value: 'chart', label: 'Chart' },
            ]}
          />
          {can.managePeople && (
            <Button variant="primary" icon="plus" onClick={() => setParams({ add: '1' })}>
              Add a person
            </Button>
          )}
        </div>
      </div>

      {view === 'chart' ? (
        <Panel className="p-4 sm:p-6">
          <OrgChart people={visible} onOpen={setCard} />
        </Panel>
      ) : (
        <>
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <FilterChips
                id="people-groups"
                value={group}
                onChange={(g) => {
                  setGroup(g)
                  setTown('')
                }}
                items={GROUPS.map((g) => ({ value: g, label: g, count: g === 'Everyone' ? pool.length : pool.filter((p) => p.department === g).length }))}
              />
              <ChipToggle label="People who left" active={showLeft} onClick={() => setShowLeft((v) => !v)} />
            </div>
            {group === 'Stores' && (
              <FilterChips
                id="people-towns"
                value={town}
                onChange={setTown}
                items={[{ value: '', label: 'Every town', count: pool.filter((p) => p.department === 'Stores').length }, ...TOWNS.map((t) => ({ value: t, label: t, count: pool.filter((p) => p.town === t).length }))]}
              />
            )}
          </div>
          <Panel>
            <div className="px-3 pb-3 pt-4 sm:px-4">
              <DataTable
                rows={rows}
                rowKey={(p) => p.id}
                onRowClick={(p) => setCard(p)}
                empty={<p className="px-3 py-8 text-[13px] text-ink-3">Nobody matches. Clear the search or pick Everyone.</p>}
                columns={[
                  {
                    key: 'name',
                    header: 'Name',
                    render: (p) => (
                      <span className="flex items-center gap-3">
                        <Avatar person={p} size="sm" />
                        <span>
                          <span className="block text-ink">{p.name}</span>
                          <span className="block text-[11.5px] text-ink-3">{p.invented ? `${p.username} · invented for the demo` : p.username}</span>
                        </span>
                      </span>
                    ),
                  },
                  { key: 'role', header: 'Role', render: (p) => <span className="text-ink-2">{p.title}</span> },
                  { key: 'team', header: 'Team', render: (p) => <span className="text-ink-2">{p.department}</span> },
                  { key: 'where', header: 'Location', render: (p) => <span className="text-ink-2">{p.town ?? (p.role === 'warehouse' ? 'Warehouse' : 'Head office')}</span> },
                  { key: 'started', header: 'Started', render: (p) => <span className="text-ink-2">{monthShort(monthOf(p.joinedOn))} {yearOf(p.joinedOn)}</span> },
                  {
                    key: 'today',
                    header: 'Today',
                    render: (p) => {
                      const cell = cellOf(s, p.id, ctx.today)
                      return <span className="text-ink-2">{cellWords(cell).title || 'n/a'}</span>
                    },
                  },
                  {
                    key: 'status',
                    header: 'Status',
                    render: (p) => {
                      const st = personStatus(p, cellOf(s, p.id, ctx.today).kind === 'leave', ctx.today)
                      return <Badge tone={st.tone}>{st.text}</Badge>
                    },
                  },
                ]}
              />
            </div>
          </Panel>
        </>
      )}

      <PersonCard person={card} onClose={() => setCard(null)} />
      <Modal open={adding} onClose={() => setParams({})} title="Add a person" subtitle="They get a joining checklist, and Imran sets up their logins." width="max-w-xl">
        {adding && <PersonForm onDone={(id) => { setParams({}); if (id) navigate(`/people/${id}`) }} />}
      </Modal>
    </div>
  )
}

export function PeopleLink({ id }: { id: string }) {
  return (
    <Link to={`/people/${id}`} className={buttonClasses('ghost', 'sm')}>
      Open
    </Link>
  )
}
