import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { PageHeader } from '../../components/ui/PageHeader'
import { Panel, PanelHeader, Rule } from '../../components/ui/Panel'
import { Button } from '../../components/ui/Button'
import { Badge } from '../../components/ui/Badge'
import { Notice } from '../../components/ui/Notice'
import { DataTable } from '../../components/ui/DataTable'
import { Modal } from '../../components/ui/Modal'
import { Field, NumberInput, TextArea, TextInput } from '../../components/ui/Field'
import { Avatar } from '../../components/ui/Avatar'
import { Icon } from '../../components/ui/icons'
import { StatTile } from '../../components/ui/StatTile'
import { useAct } from '../../components/Decisions'
import { useData, pendingOvertimeFor } from '../../store/useData'
import { useCan } from '../../store/useAuth'
import { useCtx } from '../../lib/hooks'
import { payInputOf, personOf, runLines, runOf } from '../../store/selectors'
import { runTotals } from '../../domain/payroll'
import { addDays, formatDate, formatMonth, formatStamp, lastDayOf } from '../../domain/dates'
import { figure, rm, rmWhole } from '../../domain/money'
import { RUN_WORD } from '../../lib/labels'
import { downloadCsv } from '../../lib/csv'
import type { PayLine } from '../../domain/types'

function InputsDialog({ month, line, onClose }: { month: string; line: PayLine | null; onClose: () => void }) {
  const s = useData()
  const act = useAct()
  const current = line ? payInputOf(s, month, line.personId) : null
  const [incentive, setIncentive] = useState(String(current?.incentive ?? 0))
  const [other, setOther] = useState(String(current?.otherDeduction ?? 0))
  const [note, setNote] = useState(current?.otherNote ?? '')
  if (!line) return null
  const name = personOf(s, line.personId)?.name
  return (
    <Modal
      open
      onClose={onClose}
      title={`${name}, ${formatMonth(month)}`}
      subtitle="The sales incentive and any other deduction. Everything else comes from the records."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={() => {
              if (act(s.setPayInput(month, line.personId, { incentive: Number(incentive), otherDeduction: Number(other), otherNote: note }), `${name}'s pay updated.`)) onClose()
            }}
          >
            Save
          </Button>
        </>
      }
    >
      <div className="space-y-3.5">
        <Field label="Sales incentive" hint="Counts for EPF, SOCSO, EIS and tax.">
          <NumberInput prefix="RM" value={incentive} onChange={(e) => setIncentive(e.target.value)} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Other deduction">
            <NumberInput prefix="RM" value={other} onChange={(e) => setOther(e.target.value)} />
          </Field>
          <Field label="What for">
            <TextInput value={note} onChange={(e) => setNote(e.target.value)} placeholder="Salary advance" />
          </Field>
        </div>
      </div>
    </Modal>
  )
}

export function RunPage() {
  const { month = '' } = useParams()
  const s = useData()
  const can = useCan()
  const ctx = useCtx()
  const act = useAct()
  const navigate = useNavigate()
  const [editing, setEditing] = useState<PayLine | null>(null)
  const [returning, setReturning] = useState(false)
  const [note, setNote] = useState('')
  const run = runOf(s, month)
  if (!run) return <Notice icon="alert">There is no pay run for that month.</Notice>
  const lines = [...runLines(s, month, ctx)].sort((a, b) => (personOf(s, a.personId)?.name ?? '').localeCompare(personOf(s, b.personId)?.name ?? ''))
  const t = runTotals(lines)
  const status = RUN_WORD[run.status]
  const over = lastDayOf(month) < ctx.today
  const waitingOt = run.status === 'open' ? pendingOvertimeFor(month) : []
  const part = lines.filter((l) => {
    const p = personOf(s, l.personId)!
    return p.joinedOn > `${month}-01` || (!!p.leftOn && p.leftOn < lastDayOf(month))
  })
  const name = (id?: string) => (id ? personOf(s, id)?.name : '')

  const sqlCsv = () =>
    downloadCsv(
      `Payroll ${formatMonth(month)} for SQL.csv`,
      ['Employee', 'Username', 'Basic', 'Meal allowance', 'Travel allowance', 'Overtime hours', 'Overtime pay', 'Rest day pay', 'Incentive', 'Unpaid leave days', 'Unpaid leave', 'Gross', 'EPF employee', 'EPF employer', 'SOCSO employee', 'SOCSO employer', 'EIS employee', 'EIS employer', 'PCB', 'HRDF', 'Other deduction', 'Claims', 'Net pay'],
      lines.map((l) => {
        const p = personOf(s, l.personId)!
        return [p.name, p.username, l.basic, l.fixedAllowance, l.travelAllowance, l.ot.normal + l.ot.rest + l.ot.holiday, l.otPay, l.restDayPay, l.incentive, l.unpaidDays, l.unpaidDeduction, l.gross, l.epfEe, l.epfEr, l.socsoEe, l.socsoEr, l.eisEe, l.eisEr, l.pcb, l.hrdf, l.otherDeduction, l.claims, l.net]
      }),
    )
  const bankCsv = () =>
    downloadCsv(
      `Bank payments ${formatMonth(month)}.csv`,
      ['Name', 'Bank', 'Account (last 4)', 'Amount', 'Reference'],
      lines.map((l) => {
        const p = personOf(s, l.personId)!
        return [p.name, p.bankName, p.bankLast4, l.net, `Salary ${formatMonth(month)}`]
      }),
    )

  return (
    <div className="space-y-5">
      <Link to="/payroll" className="inline-flex items-center gap-1 text-[12.5px] text-ink-2 hover:text-ink">
        <Icon name="chevronLeft" className="h-3.5 w-3.5" />
        Payroll
      </Link>
      <PageHeader
        title={`${formatMonth(month)} pay run`}
        meta={`Pay day ${formatDate(run.payDate)}. ${run.status === 'open' ? 'Worked out live from the roster, attendance, leave and claims.' : 'Frozen as it was sent; later changes go into the next run.'}`}
        actions={
          <>
            <Badge tone={status.tone}>{status.text}</Badge>
            <Button size="sm" variant="ghost" icon="download" onClick={sqlCsv}>
              For SQL (CSV)
            </Button>
            {(run.status === 'approved' || run.status === 'paid') && (
              <Button size="sm" variant="ghost" icon="download" onClick={bankCsv}>
                Bank file
              </Button>
            )}
            {run.status === 'open' && can.runPayroll && can.canEdit && (
              <Button variant="primary" icon="send" disabled={!over} onClick={() => act(s.submitRun(month), `${formatMonth(month)} sent to Davy.`)}>
                Send to Davy
              </Button>
            )}
            {run.status === 'submitted' && can.approvePayroll && can.canEdit && (
              <>
                <Button variant="secondary" onClick={() => setReturning(true)}>
                  Send back
                </Button>
                <Button variant="primary" icon="check" onClick={() => act(s.approveRun(month), `${formatMonth(month)} approved. Finance can pay it.`)}>
                  Approve the pay run
                </Button>
              </>
            )}
            {run.status === 'approved' && can.runPayroll && can.canEdit && (
              <Button variant="primary" icon="checkCircle" onClick={() => act(s.markPaid(month), `${formatMonth(month)} marked paid. Payslips are out.`)}>
                Mark paid
              </Button>
            )}
          </>
        }
      />

      {run.returned && run.status === 'open' && (
        <Notice tone="warn" icon="alert">
          {name(run.returned.by)} sent this back on {formatStamp(run.returned.at)}: "{run.returned.note}"
        </Notice>
      )}
      {run.status === 'open' && !over && (
        <Notice icon="info">
          The month is not over yet. It can be sent from {formatDate(addDays(lastDayOf(month), 1))}; until then the figures move as the month goes on.
        </Notice>
      )}
      {waitingOt.length > 0 && (
        <Notice tone="warn" icon="clock">
          {waitingOt.length} {waitingOt.length === 1 ? 'person has' : 'people have'} overtime from last month still waiting for Kelly. Only approved overtime is paid.
        </Notice>
      )}
      {run.submittedBy && (
        <p className="text-[12px] text-ink-3">
          Sent by {name(run.submittedBy)}, {formatStamp(run.submittedAt!)}.
          {run.approvedBy && ` Approved by ${name(run.approvedBy)}, ${formatStamp(run.approvedAt!)}.`}
          {run.paidBy && ` Paid by ${name(run.paidBy)}, ${formatStamp(run.paidAt!)}.`}
        </p>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile tone="emerald" label="People" value={t.people} footnote={part.length ? `${part.length} for part of the month` : 'all for the whole month'} />
        <StatTile tone="teal" label="Gross pay" value={t.gross} format={rmWhole} footnote={`${rmWhole(t.otPay)} overtime, ${rmWhole(t.incentive)} incentives`} />
        <StatTile tone="sky" label="Net to pay" value={t.net} format={rmWhole} footnote={`${rmWhole(t.claims)} of it claims`} />
        <StatTile tone="violet" label="Cost to the company" value={t.employerCost} format={rmWhole} footnote={`${rmWhole(t.epfEr + t.socsoEr + t.eisEr + t.hrdf)} employer statutory`} />
      </div>

      <Panel>
        <PanelHeader title="Every line" meta={run.status === 'open' && can.runPayroll ? 'Tap a line to enter the incentive or a deduction. Open the payslip from the last column.' : 'Open any payslip from the last column.'} />
        <Rule />
        <div className="px-4 py-1 sm:px-5">
          <DataTable
            rows={lines}
            rowKey={(l) => l.personId}
            dense
            onRowClick={run.status === 'open' && can.runPayroll && can.canEdit ? (l) => setEditing(l) : undefined}
            columns={[
              {
                key: 'n',
                header: 'Name',
                width: '190px',
                render: (l) => {
                  const p = personOf(s, l.personId)!
                  return (
                    <span className="flex items-center gap-2">
                      <Avatar person={p} size="xs" />
                      <span className="truncate">{p.name}</span>
                    </span>
                  )
                },
                total: <span>{t.people} people</span>,
              },
              { key: 'b', header: 'Basic', align: 'right', render: (l) => <span className="readout">{figure(l.basic)}</span>, total: figure(t.basic) },
              { key: 'a', header: 'Allowances', align: 'right', render: (l) => <span className="readout">{figure(l.fixedAllowance + l.travelAllowance)}</span> },
              { key: 'o', header: 'Overtime', align: 'right', render: (l) => <span className="readout">{l.otPay || l.restDayPay ? figure(l.otPay + l.restDayPay) : ''}</span>, total: figure(t.otPay + t.restDayPay) },
              { key: 'i', header: 'Incentive', align: 'right', render: (l) => <span className="readout">{l.incentive ? figure(l.incentive) : ''}</span>, total: figure(t.incentive) },
              { key: 'u', header: 'Unpaid', align: 'right', render: (l) => <span className="readout text-critical">{l.unpaidDeduction ? `−${figure(l.unpaidDeduction)}` : ''}</span> },
              { key: 'g', header: 'Gross', align: 'right', render: (l) => <span className="readout font-medium">{figure(l.gross)}</span>, total: figure(t.gross) },
              { key: 'e', header: 'EPF', align: 'right', render: (l) => <span className="readout">{figure(l.epfEe)}</span>, total: figure(t.epfEe) },
              { key: 's', header: 'SOCSO, EIS', align: 'right', render: (l) => <span className="readout">{figure(l.socsoEe + l.eisEe)}</span> },
              { key: 'p', header: 'PCB', align: 'right', render: (l) => <span className="readout">{l.pcb ? figure(l.pcb) : ''}</span>, total: figure(t.pcb) },
              { key: 'x', header: 'Other', align: 'right', render: (l) => <span className="readout" title={l.otherNote}>{l.otherDeduction ? figure(l.otherDeduction) : ''}</span> },
              { key: 'c', header: 'Claims', align: 'right', render: (l) => <span className="readout">{l.claims ? figure(l.claims) : ''}</span>, total: figure(t.claims) },
              { key: 'net', header: 'Net', align: 'right', render: (l) => <span className="readout font-semibold text-ink">{figure(l.net)}</span>, total: <span>{rm(t.net)}</span> },
              {
                key: 'slip',
                header: '',
                align: 'right',
                render: (l) => (
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      navigate(`/payroll/${month}/${l.personId}`)
                    }}
                    className="text-[11.5px] font-medium text-honey-ink hover:text-honey-ink-deep"
                  >
                    Payslip
                  </button>
                ),
              },
            ]}
          />
        </div>
      </Panel>

      <InputsDialog month={month} line={editing} onClose={() => setEditing(null)} />
      <Modal
        open={returning}
        onClose={() => setReturning(false)}
        title={`Send ${formatMonth(month)} back to Finance`}
        subtitle="Say what needs looking at. Finance sends it again once it is right."
        footer={
          <>
            <Button variant="ghost" onClick={() => setReturning(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                if (act(s.returnRun(month, note), `${formatMonth(month)} sent back to Finance.`)) setReturning(false)
              }}
            >
              Send back
            </Button>
          </>
        }
      >
        <TextArea value={note} onChange={(e) => setNote(e.target.value)} placeholder="Check the overtime at KLIA T2 before it goes." />
      </Modal>
    </div>
  )
}
