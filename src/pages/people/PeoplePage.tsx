import { useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { PageHeader } from '../../components/ui/PageHeader'
import { Panel } from '../../components/ui/Panel'
import { Button, buttonClasses } from '../../components/ui/Button'
import { Avatar } from '../../components/ui/Avatar'
import { Badge } from '../../components/ui/Badge'
import { DataTable } from '../../components/ui/DataTable'
import { SegmentedControl, TextInput, Select } from '../../components/ui/Field'
import { Icon } from '../../components/ui/icons'
import { Modal } from '../../components/ui/Modal'
import { PersonForm } from './PersonForm'
import { useData } from '../../store/useData'
import { useCan } from '../../store/useAuth'
import { useCtx } from '../../lib/hooks'
import { cellOf } from '../../store/selectors'
import { serviceWords } from '../../store/insights'
import { cellWords } from '../me/MyRoster'
import { TOWNS } from '../../data/stores'
import { formatDate } from '../../domain/dates'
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
function OrgChart({ people }: { people: Person[] }) {
  const by = (role: string) => people.filter((p) => p.role === role && p.status !== 'left')
  const Card = ({ p, note }: { p: Person; note?: string }) => (
    <Link to={`/people/${p.id}`} className="flex items-center gap-2.5 rounded-xl border border-line bg-surface px-3 py-2 shadow-glass transition-colors hover:border-primary/40">
      <Avatar person={p} size="sm" />
      <span className="min-w-0">
        <span className="block truncate text-[12.5px] font-medium text-ink">{p.name}</span>
        <span className="block truncate text-[10.5px] text-ink-3">{note ?? p.title}</span>
      </span>
    </Link>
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
                      <Link key={p.id} to={`/people/${p.id}`} title={p.name}>
                        <Avatar person={p} size="sm" />
                      </Link>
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
  const adding = params.get('add') === '1'

  const visible = s.people.filter((p) => !p.hidden && p.employee)
  const rows = useMemo(() => {
    const term = q.trim().toLowerCase()
    return visible
      .filter((p) => (showLeft ? true : p.status !== 'left'))
      .filter((p) => group === 'Everyone' || p.department === group)
      .filter((p) => !town || p.town === town)
      .filter((p) => !term || p.name.toLowerCase().includes(term) || p.username.includes(term) || (p.town ?? '').toLowerCase().includes(term))
      .sort((a, b) => GROUPS.indexOf(a.department) - GROUPS.indexOf(b.department) || (a.town ?? '').localeCompare(b.town ?? '') || a.name.localeCompare(b.name))
  }, [visible, q, group, town, showLeft])

  const current = visible.filter((p) => p.status !== 'left' && p.joinedOn <= ctx.today)
  const counters = current.filter((p) => p.role === 'promoter').length

  return (
    <div className="space-y-5">
      <PageHeader
        title="People"
        meta={`${current.length} on the team: ${current.length - counters} at head office and the warehouse, ${counters} at the counters in six towns.`}
        actions={
          <>
            <SegmentedControl
              value={view}
              onChange={setView}
              options={[
                { value: 'list', label: 'List' },
                { value: 'chart', label: 'Chart' },
              ]}
            />
            {can.managePeople && (
              <Button variant="primary" icon="userPlus" onClick={() => setParams({ add: '1' })}>
                Add a person
              </Button>
            )}
          </>
        }
      />

      {view === 'chart' ? (
        <Panel className="p-4 sm:p-6">
          <OrgChart people={visible} />
        </Panel>
      ) : (
        <Panel>
          <div className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-3 sm:px-5">
            <div className="relative min-w-[200px] flex-1">
              <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-3" />
              <TextInput value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find by name, username or town" className="pl-9" />
            </div>
            <SegmentedControl size="sm" value={group} onChange={(g) => setGroup(g)} options={GROUPS.map((g) => ({ value: g, label: g }))} />
            {group === 'Stores' && (
              <Select value={town} onChange={(e) => setTown(e.target.value)} className="w-[180px]">
                <option value="">Every town</option>
                {TOWNS.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </Select>
            )}
            <label className="flex items-center gap-1.5 text-[12px] text-ink-2">
              <input type="checkbox" checked={showLeft} onChange={(e) => setShowLeft(e.target.checked)} />
              Include people who left
            </label>
          </div>
          <div className="px-4 py-1 sm:px-5">
            <DataTable
              rows={rows}
              rowKey={(p) => p.id}
              onRowClick={(p) => navigate(`/people/${p.id}`)}
              empty={<p className="py-6 text-[12.5px] text-ink-3">Nobody matches. Clear the search or pick Everyone.</p>}
              columns={[
                {
                  key: 'name',
                  header: 'Name',
                  render: (p) => (
                    <span className="flex items-center gap-2.5">
                      <Avatar person={p} size="sm" />
                      <span>
                        <span className="block font-medium text-ink">{p.name}</span>
                        <span className="block text-[11px] text-ink-3">{p.username}</span>
                      </span>
                    </span>
                  ),
                },
                { key: 'role', header: 'Role', render: (p) => <span className="text-ink-2">{p.title}</span> },
                { key: 'where', header: 'Where', render: (p) => <span className="text-ink-2">{p.town ?? (p.role === 'warehouse' ? 'Warehouse' : 'Head office')}</span> },
                {
                  key: 'today',
                  header: 'Today',
                  render: (p) => {
                    const cell = cellOf(s, p.id, ctx.today)
                    const w = cellWords(cell)
                    return <span className={cell.kind === 'leave' ? 'text-s3' : 'text-ink-2'}>{w.title || 'n/a'}</span>
                  },
                },
                { key: 'service', header: 'With us', render: (p) => <span className="text-ink-2">{serviceWords(p.joinedOn, ctx.today)}</span> },
                {
                  key: 'status',
                  header: '',
                  render: (p) => (
                    <span className="flex flex-wrap gap-1">
                      {statusBadges(p, ctx.today).map((b) => (
                        <Badge key={b.text} tone={b.tone}>
                          {b.text}
                        </Badge>
                      ))}
                    </span>
                  ),
                },
              ]}
            />
          </div>
        </Panel>
      )}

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
