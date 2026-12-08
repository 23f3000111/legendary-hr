import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Panel, PanelHeader, Rule } from '../../components/ui/Panel'
import { Avatar } from '../../components/ui/Avatar'
import { Badge } from '../../components/ui/Badge'
import { Button, buttonClasses } from '../../components/ui/Button'
import { Tabs } from '../../components/ui/Tabs'
import { DataTable, EmptyState } from '../../components/ui/DataTable'
import { Field, NumberInput, Select, TextInput } from '../../components/ui/Field'
import { Modal } from '../../components/ui/Modal'
import { Icon } from '../../components/ui/icons'
import { ApplyLeave } from '../../components/ApplyLeave'
import { useAct } from '../../components/Decisions'
import { statusBadges } from './PeoplePage'
import { WeekStrip, cellWords } from '../me/MyRoster'
import { useData } from '../../store/useData'
import { useCan, useMe } from '../../store/useAuth'
import { useCtx } from '../../lib/hooks'
import { attendanceMonth, balancesOf, cellOf, compHistory, compOn, daysOf, leaveOf, payslipsOf, personOf, storeName } from '../../store/selectors'
import { serviceWords } from '../../store/insights'
import { canSeePayOf } from '../../domain/access'
import { pcbCategory } from '../../domain/pcb'
import { LEAVE_TYPES } from '../../domain/leave'
import { addDays, addMonths, DAYS_LONG, daysBetween, formatClock, formatDate, formatDay, formatMonth, formatRange, formatStamp, monthOf, weekStart, yearOf } from '../../domain/dates'
import { rm } from '../../domain/money'
import { DOCUMENT_LABEL, REQUEST_WORD } from '../../lib/labels'
import { STATE_NAME } from '../../data/stores'
import { noticeWeeks } from '../../data/journeys'
import type { DocumentKind, Person } from '../../domain/types'

type Tab = 'overview' | 'pay' | 'leave' | 'attendance' | 'papers' | 'activity'

function Facts({ rows }: { rows: [string, React.ReactNode][] }) {
  return (
    <dl className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
      {rows.map(([k, v]) => (
        <div key={k}>
          <dt className="text-[11.5px] text-ink-3">{k}</dt>
          <dd className="mt-0.5 text-[13px] text-ink">{v || <span className="text-ink-3">Not recorded yet</span>}</dd>
        </div>
      ))}
    </dl>
  )
}

/** What the company holds about a person. Shared with My details. */
export function PersonDetails({ person, self = false }: { person: Person; self?: boolean }) {
  const ctx = useCtx()
  const p = person
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Panel>
        <PanelHeader title="Work" />
        <Rule />
        <div className="px-4 py-4 sm:px-5">
          <Facts
            rows={[
              ['Role', p.title],
              ['Where', p.town ? `${p.town} counters${STATE_NAME[p.state] === p.town ? '' : `, ${STATE_NAME[p.state]}`}` : p.role === 'warehouse' ? 'Warehouse, Kota Damansara' : 'Head office, Kota Damansara'],
              ['Joined', `${formatDate(p.joinedOn)} (${serviceWords(p.joinedOn, ctx.today)})`],
              ['Probation', p.confirmedOn ? `Confirmed ${formatDate(p.confirmedOn)}` : p.probationEndsOn ? `Until ${formatDate(p.probationEndsOn)}` : ''],
              ['Working week', p.pattern === 'roster' ? `Six shifts, rest day ${DAYS_LONG[p.restDay ?? 0]}` : 'Monday to Friday'],
              ['Notice to leave', `${noticeWeeks(Math.floor(daysBetween(p.joinedOn, ctx.today) / 365))} weeks, by the Employment Act`],
              ['Username', p.username],
              ['Work email', p.email],
            ]}
          />
        </div>
      </Panel>
      <Panel>
        <PanelHeader title="Personal" meta={self ? 'Every value here is sample data in this demo.' : 'Sample data in this demo: every value is invented.'} />
        <Rule />
        <div className="px-4 py-4 sm:px-5">
          <Facts
            rows={[
              ['Date of birth', formatDate(p.dateOfBirth)],
              ['IC number', p.icLast4 ? `•••••• •• ${p.icLast4}` : ''],
              ['Phone', p.phone],
              ['For tax', `${p.marital === 'married' ? 'Married' : 'Single'}${p.marital === 'married' ? (p.spouseWorking ? ', spouse working' : ', spouse not working') : ''}${p.children ? `, ${p.children} ${p.children === 1 ? 'child' : 'children'}` : ''} (PCB category ${pcbCategory(p)})`],
              ['Bank', p.bankName ? `${p.bankName} •••• ${p.bankLast4}` : ''],
              ['EPF number', p.epfNo],
              ['SOCSO number', p.socsoNo],
              ['Income tax number', p.taxNo],
              ['Next of kin', p.emergencyName ? `${p.emergencyName} (${p.emergencyRelation}), ${p.emergencyPhone}` : ''],
            ]}
          />
        </div>
      </Panel>
    </div>
  )
}

function PayTab({ person }: { person: Person }) {
  const s = useData()
  const ctx = useCtx()
  const can = useCan()
  const act = useAct()
  const [open, setOpen] = useState(false)
  const now = compOn(s, person.id, ctx.today) ?? compHistory(s, person.id)[0]
  const [basic, setBasic] = useState(String(now?.basic ?? 1800))
  const [from, setFrom] = useState(`${addMonths(monthOf(ctx.today), 1)}-01`)
  const [note, setNote] = useState('Yearly increment')
  const slips = payslipsOf(s, person.id)
  if (!person.payroll) return <EmptyState icon="coins" title="Not in the monthly pay run" body="Directors are paid fees outside the pay run." />
  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <Panel>
        <PanelHeader
          title="Pay now"
          meta="Sample pay, invented for the demo."
          action={
            can.managePeople && can.seePay ? (
              <Button size="sm" variant="secondary" icon="pencil" onClick={() => setOpen(true)}>
                Change pay
              </Button>
            ) : undefined
          }
        />
        <Rule />
        {now && (
          <div className="px-4 py-4 sm:px-5">
            <Facts
              rows={[
                ['Basic', <span className="readout">{rm(now.basic)}</span>],
                ['Meal allowance', <span className="readout">{rm(now.fixedAllowance)}</span>],
                ['Travel allowance', <span className="readout">{rm(now.travelAllowance)} (not taxed)</span>],
                ['Overtime', now.basic <= 4000 ? 'Paid, by the Employment Act' : 'Not paid above RM 4,000'],
              ]}
            />
            <p className="eyebrow mb-2 mt-5">History</p>
            <ul className="space-y-1.5 text-[12.5px]">
              {compHistory(s, person.id).map((c) => (
                <li key={c.from} className="flex justify-between gap-3">
                  <span className="text-ink-2">
                    From {formatDate(c.from)} · {c.note}
                  </span>
                  <span className="readout text-ink">{rm(c.basic)}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </Panel>
      <Panel>
        <PanelHeader title="Payslips" />
        <Rule />
        <ul className="divide-y divide-line/70 px-5 sm:px-6">
          {slips.length === 0 && <li className="py-5 text-[12.5px] text-ink-3">No payslips yet.</li>}
          {slips.map((l) => (
            <li key={l.month}>
              <Link to={`/payroll/${l.month}/${person.id}`} className="flex justify-between py-2.5 text-[12.5px] hover:text-honey-ink">
                <span>{formatMonth(l.month)}</span>
                <span className="readout">{rm(l.net)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Panel>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={`Change ${person.name}'s pay`}
        subtitle="The new pay applies from the date given. The history keeps the old."
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                if (act(s.setPay(person.id, { from, basic: Number(basic), fixedAllowance: now?.fixedAllowance ?? 150, travelAllowance: now?.travelAllowance ?? 100, note }), `${person.name}'s pay changes from ${formatDate(from)}.`)) setOpen(false)
              }}
            >
              Save the new pay
            </Button>
          </>
        }
      >
        <div className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Basic pay">
              <NumberInput prefix="RM" value={basic} onChange={(e) => setBasic(e.target.value)} />
            </Field>
            <Field label="From">
              <TextInput type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
            </Field>
          </div>
          <Field label="Why">
            <TextInput value={note} onChange={(e) => setNote(e.target.value)} />
          </Field>
        </div>
      </Modal>
    </div>
  )
}

function AttendanceTab({ person }: { person: Person }) {
  const s = useData()
  const ctx = useCtx()
  const [month, setMonth] = useState(monthOf(ctx.today))
  if (!person.clocks) return <EmptyState icon="clock" title="Does not clock in" body="Leadership is not on the clock." />
  const days = daysOf(s, person.id, month, ctx).sort((a, b) => b.date.localeCompare(a.date))
  const sum = attendanceMonth(s, person.id, month, ctx)
  const months = [monthOf(ctx.today), addMonths(monthOf(ctx.today), -1), addMonths(monthOf(ctx.today), -2)]
  return (
    <Panel>
      <PanelHeader
        title="Timesheet"
        meta={`${sum.worked} days worked, ${sum.late} late, ${sum.ot.normal + sum.ot.rest + sum.ot.holiday} h approved overtime${sum.otPendingMin ? `, ${sum.otPendingMin / 60} h waiting` : ''}.`}
        action={
          <Select value={month} onChange={(e) => setMonth(e.target.value)} className="w-[170px]">
            {months.map((m) => (
              <option key={m} value={m}>
                {formatMonth(m)}
              </option>
            ))}
          </Select>
        }
      />
      <Rule />
      <div className="px-4 py-1 sm:px-5">
        <DataTable
          rows={days}
          rowKey={(d) => d.date}
          dense
          empty={<p className="py-5 text-[12.5px] text-ink-3">No days worked in this month yet.</p>}
          columns={[
            { key: 'date', header: 'Day', render: (d) => formatDay(d.date) },
            { key: 'where', header: 'Where', render: (d) => <span className="text-ink-2">{storeName(d.place)}, {formatClock(d.start)} to {formatClock(d.end)}</span> },
            { key: 'in', header: 'In', align: 'right', render: (d) => <span className={`readout ${d.lateMin ? 'text-warn' : ''}`}>{d.in ? formatClock(d.in) : 'none'}</span> },
            { key: 'out', header: 'Out', align: 'right', render: (d) => <span className={`readout ${d.missingOut ? 'text-critical' : ''}`}>{d.out ? formatClock(d.out) : d.missingOut ? 'missing' : 'on shift'}</span> },
            {
              key: 'note',
              header: '',
              render: (d) => (
                <span className="flex flex-wrap gap-1">
                  {d.lateMin > 0 && <Badge tone="warn">{d.lateMin} min late</Badge>}
                  {d.otMin > 0 && <Badge tone={d.otStatus === 'approved' ? 'good' : d.otStatus === 'rejected' ? 'neutral' : 'warn'}>{d.otMin / 60} h overtime, {d.otStatus === 'approved' ? 'approved' : d.otStatus === 'rejected' ? 'turned down' : 'waiting'}</Badge>}
                  {d.holiday && <Badge tone="info">{d.holiday}</Badge>}
                  {d.restDay && <Badge tone="warn">Rest day worked</Badge>}
                  {d.source === 'fixed' && <Badge tone="neutral">Corrected</Badge>}
                  {d.photo && <Badge tone="neutral" icon="camera">Photo</Badge>}
                </span>
              ),
            },
          ]}
        />
      </div>
    </Panel>
  )
}

function PapersTab({ person }: { person: Person }) {
  const s = useData()
  const ctx = useCtx()
  const can = useCan()
  const act = useAct()
  const [open, setOpen] = useState(false)
  const [kind, setKind] = useState<DocumentKind>('certificate')
  const [name, setName] = useState('')
  const [expires, setExpires] = useState('')
  const docs = s.documents.filter((d) => d.personId === person.id).sort((a, b) => b.addedAt.localeCompare(a.addedAt))
  return (
    <Panel>
      <PanelHeader
        title="Papers"
        meta="Copies held on file. In this demo they are names only, with no files behind them."
        action={
          can.managePeople ? (
            <Button size="sm" variant="secondary" icon="plus" onClick={() => setOpen(true)}>
              Add a paper
            </Button>
          ) : undefined
        }
      />
      <Rule />
      <ul className="divide-y divide-line/70 px-5 sm:px-6">
        {docs.length === 0 && <li className="py-5 text-[12.5px] text-ink-3">No papers on file.</li>}
        {docs.map((d) => {
          const left = d.expiresOn ? daysBetween(ctx.today, d.expiresOn) : null
          return (
            <li key={d.id} className="flex flex-wrap items-center gap-3 py-2.5">
              <Icon name="file" className="h-4 w-4 text-ink-3" />
              <div className="min-w-0 flex-1">
                <p className="text-[12.5px] font-medium text-ink">{d.name}</p>
                <p className="text-[11px] text-ink-3">
                  {DOCUMENT_LABEL[d.kind]} · added {formatDate(d.addedAt.slice(0, 10))}
                </p>
              </div>
              {d.expiresOn && (
                <Badge tone={left! < 0 ? 'critical' : left! <= 30 ? 'warn' : 'neutral'}>
                  {left! < 0 ? `Ran out ${formatDate(d.expiresOn)}` : `Runs out ${formatDate(d.expiresOn)}`}
                </Badge>
              )}
            </li>
          )
        })}
      </ul>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={`Add a paper for ${person.name}`}
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                if (act(s.addDocument({ personId: person.id, kind, name, ...(expires ? { expiresOn: expires } : {}) }), `Added "${name}".`)) setOpen(false)
              }}
            >
              Add it
            </Button>
          </>
        }
      >
        <div className="space-y-3.5">
          <Field label="Kind">
            <Select value={kind} onChange={(e) => setKind(e.target.value as DocumentKind)}>
              {(Object.keys(DOCUMENT_LABEL) as DocumentKind[]).map((k) => (
                <option key={k} value={k}>
                  {DOCUMENT_LABEL[k]}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Name">
            <TextInput value={name} onChange={(e) => setName(e.target.value)} placeholder="Airport pass (MAHB), renewed" />
          </Field>
          <Field label="Runs out on" hint="Only for papers with an end date.">
            <TextInput type="date" value={expires} onChange={(e) => setExpires(e.target.value)} />
          </Field>
        </div>
      </Modal>
    </Panel>
  )
}

export function PersonPage() {
  const { id = '' } = useParams()
  const s = useData()
  const me = useMe()!
  const can = useCan()
  const ctx = useCtx()
  const act = useAct()
  const [tab, setTab] = useState<Tab>('overview')
  const [leaveOpen, setLeaveOpen] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const [lastDay, setLastDay] = useState(addDays(ctx.today, 28))
  const person = personOf(s, id)
  if (!person || person.hidden) {
    return <EmptyState icon="search" title="Nobody here" body="That person is not on record." />
  }
  const seePay = canSeePayOf(me, person)
  const year = yearOf(ctx.today)
  const balances = balancesOf(s, person.id, year, ctx.today)
  const cell = cellOf(s, person.id, ctx.today)
  const requests = [...leaveOf(s, person.id)].sort((a, b) => b.from.localeCompare(a.from))
  const lines = s.activity.filter((a) => a.subjectId === person.id).slice(0, 40)
  const journey = s.journeys.find((j) => j.personId === person.id && !j.closedAt)
  const sessions = s.training.filter((t) => t.invited.includes(person.id))

  const tabs: { value: Tab; label: string }[] = [
    { value: 'overview', label: 'Overview' },
    ...(seePay ? [{ value: 'pay' as const, label: 'Pay' }] : []),
    { value: 'leave', label: 'Leave' },
    { value: 'attendance', label: 'Attendance' },
    { value: 'papers', label: 'Papers' },
    ...(can.viewActivity ? [{ value: 'activity' as const, label: 'Activity' }] : []),
  ]

  return (
    <div className="space-y-5">
      <Link to="/people" className="inline-flex items-center gap-1 text-[12.5px] text-ink-2 hover:text-ink">
        <Icon name="chevronLeft" className="h-3.5 w-3.5" />
        People
      </Link>
      <div className="panel flex flex-wrap items-center gap-4 p-4 sm:p-5">
        <Avatar person={person} size="xl" />
        <div className="min-w-0 flex-1">
          <h1 className="page-title text-ink">{person.name}</h1>
          <p className="mt-1 text-[13px] text-ink-2">
            {person.title}
            {person.town ? ` · ${person.town}` : ''} · with us {serviceWords(person.joinedOn, ctx.today)}
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {statusBadges(person, ctx.today).map((b) => (
              <Badge key={b.text} tone={b.tone}>
                {b.text}
              </Badge>
            ))}
            <Badge tone={cell.kind === 'leave' ? 'info' : 'neutral'}>Today: {cellWords(cell).title || 'n/a'}</Badge>
          </div>
        </div>
        {can.managePeople && can.canEdit && (
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="secondary" icon="sun" onClick={() => setLeaveOpen(true)}>
              Record leave
            </Button>
            {!person.leftOn && person.joinedOn <= ctx.today && (
              <Button size="sm" variant="ghost" icon="userMinus" onClick={() => setLeaving(true)}>
                Start leaving
              </Button>
            )}
          </div>
        )}
      </div>

      <Tabs id="person" items={tabs} value={tab} onChange={setTab} />

      {tab === 'overview' && (
        <div className="space-y-5">
          {person.pattern === 'roster' && (
            <Panel>
              <PanelHeader title="This week" />
              <Rule />
              <div className="px-4 py-4 sm:px-5">
                <WeekStrip person={person} monday={weekStart(ctx.today)} ctx={ctx} />
              </div>
            </Panel>
          )}
          {journey && (
            <Panel>
              <PanelHeader
                title={journey.kind === 'joining' ? 'Joining checklist' : 'Leaving checklist'}
                meta={`${journey.tasks.filter((t) => t.doneAt).length} of ${journey.tasks.length} done.`}
                action={
                  <Link to="/onboarding" className={buttonClasses('secondary', 'sm')}>
                    Open
                  </Link>
                }
              />
            </Panel>
          )}
          <PersonDetails person={person} />
          {sessions.length > 0 && (
            <Panel>
              <PanelHeader title="Training" />
              <Rule />
              <ul className="divide-y divide-line/70 px-5 sm:px-6">
                {sessions.map((t) => (
                  <li key={t.id} className="flex justify-between gap-3 py-2.5 text-[12.5px]">
                    <span className="text-ink">{t.title}</span>
                    <span className="text-ink-3">
                      {formatDate(t.date)} · {t.attended.includes(person.id) ? 'attended' : t.date >= ctx.today ? 'invited' : 'missed'}
                    </span>
                  </li>
                ))}
              </ul>
            </Panel>
          )}
        </div>
      )}

      {tab === 'pay' && seePay && <PayTab person={person} />}

      {tab === 'leave' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {balances.map((b) => (
              <div key={b.type} className="panel px-4 py-3.5">
                <p className="text-[12px] text-ink-3">{LEAVE_TYPES[b.type].label}</p>
                <p className="readout mt-1 font-display text-[24px] font-semibold text-ink">{b.left}</p>
                <p className="text-[11px] text-ink-3">
                  {b.taken} taken{b.pending ? `, ${b.pending} waiting` : ''}
                </p>
              </div>
            ))}
          </div>
          <Panel>
            <PanelHeader title={`Leave in ${year}`} />
            <Rule />
            <div className="px-4 py-1 sm:px-5">
              <DataTable
                rows={requests}
                rowKey={(l) => l.id}
                dense
                empty={<p className="py-5 text-[12.5px] text-ink-3">No leave on record.</p>}
                columns={[
                  { key: 't', header: 'Leave', render: (l) => LEAVE_TYPES[l.type].label },
                  { key: 'd', header: 'Dates', render: (l) => formatRange(l.from, l.to) },
                  { key: 'n', header: 'Days', align: 'right', render: (l) => <span className="readout">{l.days}</span> },
                  { key: 's', header: 'Status', render: (l) => <Badge tone={REQUEST_WORD[l.status].tone}>{REQUEST_WORD[l.status].text}</Badge> },
                  { key: 'r', header: 'Reason', render: (l) => <span className="text-ink-3">{l.reason}</span> },
                ]}
              />
            </div>
          </Panel>
        </div>
      )}

      {tab === 'attendance' && <AttendanceTab person={person} />}
      {tab === 'papers' && <PapersTab person={person} />}
      {tab === 'activity' && (
        <Panel>
          <PanelHeader title="What changed for this person" />
          <Rule />
          <ul className="divide-y divide-line/70 px-5 sm:px-6">
            {lines.length === 0 && <li className="py-5 text-[12.5px] text-ink-3">Nothing logged yet.</li>}
            {lines.map((a) => (
              <li key={a.id} className="py-2.5">
                <p className="text-[12.5px] text-ink">
                  <span className="font-medium">{personOf(s, a.actorId)?.name ?? a.actorId}</span>: {a.text}
                </p>
                <p className="text-[11px] text-ink-3">{formatStamp(a.at)}</p>
              </li>
            ))}
          </ul>
        </Panel>
      )}

      <ApplyLeave person={person} ctx={ctx} open={leaveOpen} onClose={() => setLeaveOpen(false)} />
      <Modal
        open={leaving}
        onClose={() => setLeaving(false)}
        title={`${person.name} is leaving`}
        subtitle={`The Employment Act's notice for ${serviceWords(person.joinedOn, ctx.today)} of service is ${noticeWeeks(Math.floor(daysBetween(person.joinedOn, ctx.today) / 365))} weeks.`}
        footer={
          <>
            <Button variant="ghost" onClick={() => setLeaving(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                if (act(s.startJourney(person.id, 'leaving', lastDay), `Leaving checklist started for ${person.name}.`)) setLeaving(false)
              }}
            >
              Start the leaving checklist
            </Button>
          </>
        }
      >
        <Field label="Last day at work" hint={`Off the roster after ${formatDay(lastDay)}. Final pay is worked out to that day.`}>
          <TextInput type="date" value={lastDay} onChange={(e) => setLastDay(e.target.value)} />
        </Field>
      </Modal>
    </div>
  )
}
