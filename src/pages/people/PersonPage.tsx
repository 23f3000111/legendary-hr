import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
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
import { DatePicker, RangePicker } from '../../components/MonthCalendar'
import { BrandLogo } from '../../components/ui/Brand'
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
import { rm, round2 } from '../../domain/money'

const sumOf = (lines: PayLine[], f: (l: PayLine) => number) => round2(lines.reduce((a, l) => a + f(l), 0))
import { DOCUMENT_LABEL, REQUEST_WORD } from '../../lib/labels'
import { STATE_NAME } from '../../data/stores'
import { noticeWeeks } from '../../data/journeys'
import type { DocumentKind, DocumentRecord, LeaveRequest, PayLine, Person } from '../../domain/types'

type Tab = 'overview' | 'pay' | 'leave' | 'attendance' | 'documents' | 'activity'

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
  const navigate = useNavigate()
  const slips = payslipsOf(s, person.id).filter((l) => l.month.startsWith(String(yearOf(ctx.today))))
  if (!person.payroll) return <EmptyState icon="coins" title="Not in the monthly pay run" body="Directors are paid fees outside the pay run." />
  return (
    <div className="grid gap-5">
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
        <PanelHeader title="Payslips" meta="What came off each month's pay: EPF, SOCSO and EIS, and income tax (PCB) where it applies. Open a month for the payslip." />
        <div className="px-3 pb-3 sm:px-4">
          <DataTable
            rows={slips}
            rowKey={(l) => l.month}
            onRowClick={(l) => navigate(`/payroll/${l.month}/${person.id}`)}
            empty={<p className="px-3 py-5 text-[13px] text-ink-3">No payslips yet.</p>}
            columns={[
              { key: 'm', header: 'Month', render: (l) => <span className="text-ink">{formatMonth(l.month)}</span>, total: 'This year' },
              { key: 'g', header: 'Gross', align: 'right', render: (l) => <span className="readout">{rm(l.gross)}</span>, total: rm(sumOf(slips, (l) => l.gross)) },
              { key: 'e', header: 'EPF', align: 'right', render: (l) => <span className="readout">{rm(l.epfEe)}</span>, total: rm(sumOf(slips, (l) => l.epfEe)) },
              { key: 's', header: 'SOCSO', align: 'right', render: (l) => <span className="readout">{rm(l.socsoEe)}</span>, total: rm(sumOf(slips, (l) => l.socsoEe)) },
              { key: 'i', header: 'EIS', align: 'right', render: (l) => <span className="readout">{rm(l.eisEe)}</span>, total: rm(sumOf(slips, (l) => l.eisEe)) },
              {
                key: 'p',
                header: 'PCB (tax)',
                align: 'right',
                render: (l) => (l.pcb > 0 ? <span className="readout">{rm(l.pcb)}</span> : <span className="text-ink-3">None</span>),
                total: rm(sumOf(slips, (l) => l.pcb)),
              },
              { key: 'n', header: 'Net pay', align: 'right', render: (l) => <span className="readout font-medium text-ink">{rm(l.net)}</span>, total: rm(sumOf(slips, (l) => l.net)) },
            ]}
          />
        </div>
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

/** A document, opened: a page as it would look, and what is on file about it. */
export function DocumentViewer({ doc, person, onClose }: { doc: DocumentRecord | null; person: Person; onClose: () => void }) {
  const s = useData()
  const ctx = useCtx()
  if (!doc) return null
  const left = doc.expiresOn ? daysBetween(ctx.today, doc.expiresOn) : null
  const facts: [string, string][] = [
    ['Kind', DOCUMENT_LABEL[doc.kind]],
    ['File', doc.name],
    ['Added', formatDate(doc.addedAt.slice(0, 10))],
    ['Added by', personOf(s, doc.addedBy)?.name ?? doc.addedBy],
    ...(doc.expiresOn ? [['Runs out', `${formatDate(doc.expiresOn)}${left! < 0 ? ', ran out' : left! <= 30 ? `, in ${left} days` : ''}`] as [string, string]] : []),
  ]
  return (
    <Modal open onClose={onClose} title={doc.name} subtitle={`${DOCUMENT_LABEL[doc.kind]} for ${person.name}`} width="max-w-3xl">
      <div className="grid gap-6 sm:grid-cols-[minmax(0,1fr)_220px]">
        <div className="relative mx-auto aspect-[1/1.3] w-full max-w-[420px] overflow-hidden rounded-[14px] bg-white p-7 shadow-tile ring-1 ring-line">
          <div className="flex items-center justify-between">
            <BrandLogo className="w-[96px]" />
            <span className="text-[10px] text-[#7A7262]">{formatDate(doc.addedAt.slice(0, 10))}</span>
          </div>
          <p className="mt-6 font-display text-[19px] font-light tracking-[-0.01em] text-[#1E1B16]">{DOCUMENT_LABEL[doc.kind]}</p>
          <p className="mt-1 text-[12px] text-[#5F584C]">
            {person.name} · {person.title}
          </p>
          <div className="mt-5 space-y-2" aria-hidden="true">
            {[92, 100, 86, 97, 74, 100, 90, 62].map((w, i) => (
              <span key={i} className="block h-[7px] rounded-full bg-[#EAE3D4]" style={{ width: `${w}%` }} />
            ))}
          </div>
          <div className="mt-6 space-y-2" aria-hidden="true">
            {[100, 88, 95, 70].map((w, i) => (
              <span key={i} className="block h-[7px] rounded-full bg-[#EAE3D4]" style={{ width: `${w}%` }} />
            ))}
          </div>
          <div className="absolute inset-x-7 bottom-7 flex items-end justify-between">
            <span className="block w-28 border-t border-[#D8CEBB] pt-1 text-[9.5px] text-[#7A7262]">Signed</span>
            <span className="rounded-full bg-[#F3EDE2] px-2.5 py-1 text-[9.5px] text-[#7A7262]">Sample: no file behind it</span>
          </div>
        </div>
        <dl className="space-y-3 text-[13px]">
          {facts.map(([k, v]) => (
            <div key={k}>
              <dt className="text-[12px] text-ink-3">{k}</dt>
              <dd className="mt-0.5 break-words text-ink">{v}</dd>
            </div>
          ))}
          <p className="pt-2 text-[12px] leading-relaxed text-ink-3">In this demo a document is its name and dates only; the page shows how a scanned copy will appear.</p>
        </dl>
      </div>
    </Modal>
  )
}

function DocumentsTab({ person }: { person: Person }) {
  const s = useData()
  const ctx = useCtx()
  const can = useCan()
  const act = useAct()
  const [open, setOpen] = useState(false)
  const [viewing, setViewing] = useState<DocumentRecord | null>(null)
  const [kind, setKind] = useState<DocumentKind>('certificate')
  const [name, setName] = useState('')
  const [expires, setExpires] = useState('')
  const docs = s.documents.filter((d) => d.personId === person.id).sort((a, b) => b.addedAt.localeCompare(a.addedAt))
  return (
    <Panel>
      <PanelHeader
        title="Documents"
        meta="Copies held on file. Open one to see it."
        action={
          can.managePeople ? (
            <Button size="sm" variant="secondary" icon="plus" onClick={() => setOpen(true)}>
              Add a document
            </Button>
          ) : undefined
        }
      />
      <ul className="px-3 pb-3">
        {docs.length === 0 && <li className="px-3 pb-3 text-[13px] text-ink-3">No documents on file.</li>}
        {docs.map((d) => {
          const left = d.expiresOn ? daysBetween(ctx.today, d.expiresOn) : null
          return (
            <li key={d.id}>
              <button onClick={() => setViewing(d)} className="flex w-full flex-wrap items-center gap-3 rounded-[16px] px-3 py-2.5 text-left transition-colors hover:bg-honey-soft/45">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sunken text-ink-2">
                  <Icon name="file" className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[13.5px] text-ink">{d.name}</p>
                  <p className="text-[11.5px] text-ink-3">
                    {DOCUMENT_LABEL[d.kind]} · added {formatDate(d.addedAt.slice(0, 10))}
                  </p>
                </div>
                {d.expiresOn && (
                  <Badge tone={left! < 0 ? 'critical' : left! <= 30 ? 'warn' : 'neutral'}>
                    {left! < 0 ? `Ran out ${formatDate(d.expiresOn)}` : `Runs out ${formatDate(d.expiresOn)}`}
                  </Badge>
                )}
                <span className="text-[12.5px] text-honey-ink">Open</span>
              </button>
            </li>
          )
        })}
      </ul>
      <DocumentViewer doc={viewing} person={person} onClose={() => setViewing(null)} />
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={`Add a document for ${person.name}`}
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
          <Field label="Runs out on" hint="Only for documents with an end date.">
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
  const [lastDay, setLastDay] = useState<string | null>(null)
  const [moving, setMoving] = useState<LeaveRequest | null>(null)
  const [cancelling, setCancelling] = useState<LeaveRequest | null>(null)
  const [callOff, setCallOff] = useState(false)
  const [range, setRange] = useState<{ from: string; to: string } | null>(null)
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
  // The next leave still to come or under way, and whether it can still be moved.
  const nextLeave = [...leaveOf(s, person.id)]
    .filter((l) => (l.status === 'pending' || l.status === 'approved') && l.to >= ctx.today)
    .sort((a, b) => a.from.localeCompare(b.from))[0]
  const movable = !!nextLeave && !(nextLeave.status === 'approved' && nextLeave.from <= ctx.today)
  const leavingOn = person.leftOn && person.leftOn >= ctx.today ? person.leftOn : null
  const pickedLastDay = lastDay ?? leavingOn ?? addDays(ctx.today, 28)
  const notice = noticeWeeks(Math.floor(daysBetween(person.joinedOn, ctx.today) / 365))

  const tabs: { value: Tab; label: string }[] = [
    { value: 'overview', label: 'Overview' },
    ...(seePay ? [{ value: 'pay' as const, label: 'Pay' }] : []),
    { value: 'leave', label: 'Leave' },
    { value: 'attendance', label: 'Attendance' },
    { value: 'documents', label: 'Documents' },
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
        {can.managePeople && can.canEdit && person.employee && (
          <div className="flex max-w-full flex-col gap-2 sm:items-end">
            <div className="flex flex-wrap gap-2 sm:justify-end">
              <Button size="sm" variant="primary" icon="sun" onClick={() => setLeaveOpen(true)}>
                Start leave
              </Button>
              {nextLeave && movable && (
                <>
                  <Button size="sm" variant="secondary" icon="calendar" onClick={() => setMoving(nextLeave)}>
                    Change date · {formatRange(nextLeave.from, nextLeave.to)}
                  </Button>
                  <Button size="sm" variant="secondary" icon="x" onClick={() => setCancelling(nextLeave)}>
                    Cancel leave · {formatRange(nextLeave.from, nextLeave.to)}
                  </Button>
                </>
              )}
              {nextLeave && !movable && <Badge tone="info">On {LEAVE_TYPES[nextLeave.type].label.toLowerCase()} until {formatDate(nextLeave.to)}</Badge>}
            </div>
            {person.joinedOn <= ctx.today && (
              <div className="flex flex-wrap gap-2 sm:justify-end">
                {!leavingOn ? (
                  <Button size="sm" variant="ghost" icon="userMinus" onClick={() => setLeaving(true)}>
                    Start leaving
                  </Button>
                ) : (
                  <>
                    <Button size="sm" variant="secondary" icon="calendar" onClick={() => setLeaving(true)}>
                      Change last day · {formatDate(leavingOn)}
                    </Button>
                    <Button size="sm" variant="ghost" icon="x" onClick={() => setCallOff(true)}>
                      Cancel leaving
                    </Button>
                  </>
                )}
              </div>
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
      {tab === 'documents' && <DocumentsTab person={person} />}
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
        onClose={() => {
          setLeaving(false)
          setLastDay(null)
        }}
        title={leavingOn ? `Change ${person.name}'s last day` : `${person.name} is leaving`}
        subtitle={`The Employment Act's notice for ${serviceWords(person.joinedOn, ctx.today)} of service is ${notice} weeks.`}
        footer={
          <>
            <Button
              variant="ghost"
              onClick={() => {
                setLeaving(false)
                setLastDay(null)
              }}
            >
              Back
            </Button>
            <Button
              variant={leavingOn ? 'primary' : 'danger'}
              onClick={() => {
                const done = leavingOn
                  ? act(s.changeLastDay(person.id, pickedLastDay), `${person.name}'s last day is now ${formatDate(pickedLastDay)}.`)
                  : act(s.startJourney(person.id, 'leaving', pickedLastDay), `Leaving checklist started for ${person.name}.`)
                if (done) {
                  setLeaving(false)
                  setLastDay(null)
                }
              }}
            >
              {leavingOn ? `Change to ${formatDate(pickedLastDay)}` : `Start leaving · last day ${formatDate(pickedLastDay)}`}
            </Button>
          </>
        }
      >
        <p className="mb-3 text-[13px] text-ink-2">
          Last day at work: <span className="font-medium text-ink">{formatDay(pickedLastDay)}</span>. Off the roster after it; final pay is worked out to that day.
        </p>
        <DatePicker value={pickedLastDay} onChange={setLastDay} min={ctx.today} today={ctx.today} />
      </Modal>

      <Modal
        open={callOff}
        onClose={() => setCallOff(false)}
        title={`Cancel ${person.name}'s leaving?`}
        subtitle={leavingOn ? `The last day was to be ${formatDate(leavingOn)}.` : undefined}
        footer={
          <>
            <Button variant="ghost" onClick={() => setCallOff(false)}>
              Keep the leaving
            </Button>
            <Button variant="danger" onClick={() => act(s.cancelLeaving(person.id), `${person.name} stays; the leaving is cancelled.`) && setCallOff(false)}>
              Cancel leaving
            </Button>
          </>
        }
      >
        <p className="text-[13.5px] leading-relaxed text-ink-2">{person.name} stays on the team and on the roster, and the leaving checklist is removed.</p>
      </Modal>

      <Modal
        open={!!moving}
        onClose={() => {
          setMoving(null)
          setRange(null)
        }}
        title={moving ? `Change the dates of ${person.name}'s ${LEAVE_TYPES[moving.type].label.toLowerCase()}` : ''}
        subtitle={moving ? `Now ${formatRange(moving.from, moving.to)}, ${moving.days} ${moving.days === 1 ? 'day' : 'days'}.` : undefined}
        footer={
          moving ? (
            <>
              <Button
                variant="ghost"
                onClick={() => {
                  setMoving(null)
                  setRange(null)
                }}
              >
                Back
              </Button>
              <Button
                variant="primary"
                onClick={() => {
                  const r = range ?? { from: moving.from, to: moving.to }
                  if (act(s.changeLeaveDates(moving.id, r.from, r.to), `${person.name}'s leave is now ${formatRange(r.from, r.to)}.`)) {
                    setMoving(null)
                    setRange(null)
                  }
                }}
              >
                Change to {formatRange((range ?? moving).from, (range ?? moving).to)}
              </Button>
            </>
          ) : undefined
        }
      >
        {moving && (
          <RangePicker
            from={(range ?? moving).from}
            to={(range ?? moving).to}
            onChange={(f, t) => setRange({ from: f, to: t })}
            min={ctx.today}
            today={ctx.today}
          />
        )}
      </Modal>

      <Modal
        open={!!cancelling}
        onClose={() => setCancelling(null)}
        title={cancelling ? `Cancel ${person.name}'s ${LEAVE_TYPES[cancelling.type].label.toLowerCase()}?` : ''}
        subtitle={cancelling ? `${formatRange(cancelling.from, cancelling.to)}, ${cancelling.days} ${cancelling.days === 1 ? 'day' : 'days'}.` : undefined}
        footer={
          cancelling ? (
            <>
              <Button variant="ghost" onClick={() => setCancelling(null)}>
                Keep the leave
              </Button>
              <Button variant="danger" onClick={() => act(s.cancelLeave(cancelling.id), `${person.name}'s leave for ${formatRange(cancelling.from, cancelling.to)} is cancelled.`) && setCancelling(null)}>
                Cancel leave
              </Button>
            </>
          ) : undefined
        }
      >
        <p className="text-[13.5px] leading-relaxed text-ink-2">The days go back to the balance, and {person.name} is back on the roster for them.</p>
      </Modal>
    </div>
  )
}
