import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Avatar } from './ui/Avatar'
import { Badge } from './ui/Badge'
import { Button, buttonClasses } from './ui/Button'
import { Icon } from './ui/icons'
import { TextInput } from './ui/Field'
import { useToasts } from './ui/Toast'
import { useData, type Result } from '../store/useData'
import { balancesOf, cellOf, personOf, runLines, townDay, type Ctx } from '../store/selectors'
import { LEAVE_TYPES, shortNotice } from '../domain/leave'
import { eachDay, formatClock, formatDay, formatMonth, formatRange, formatStamp, yearOf } from '../domain/dates'
import { rm } from '../domain/money'
import { runTotals } from '../domain/payroll'
import { shiftOf, storeById } from '../data/stores'
import { CLAIM_LABEL } from '../lib/labels'
import type { AttendanceDay, Claim, HrState, LeaveRequest, PayRun } from '../domain/types'

/** Runs an action and says what happened in the action's own words. */
export function useAct() {
  const push = useToasts((s) => s.push)
  return (result: Result, done: string) => {
    if (result.ok) push(done, 'good')
    else push(result.error, 'critical')
    return result.ok
  }
}

/** The counters a leave request would leave short, if approved. */
export function leaveGaps(s: HrState, req: LeaveRequest): string[] {
  const person = personOf(s, req.personId)
  if (!person || person.pattern !== 'roster' || !person.town) return []
  const gaps: string[] = []
  for (const date of eachDay(req.from, req.to)) {
    const cell = cellOf(s, req.personId, date)
    const slot = cell.kind === 'shift' ? cell : cell.kind === 'leave' && cell.pending ? cell.underlying : undefined
    if (!slot) continue
    const cov = townDay(s, person.town, date).coverage.find((c) => c.storeId === slot.storeId && c.shift === slot.shift)
    const others = cov ? cov.people.filter((id) => id !== req.personId).length : 0
    if (cov && others < cov.need) {
      gaps.push(`${storeById(slot.storeId)?.shortName} ${shiftOf(slot.storeId, slot.shift)?.label} on ${formatDay(date)}`)
    }
  }
  return gaps
}

function Who({ personId, line }: { personId: string; line: string }) {
  const s = useData()
  const p = personOf(s, personId)
  if (!p) return null
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <Avatar person={p} size="sm" />
      <div className="min-w-0">
        <Link to={`/people/${p.id}`} className="block truncate text-[13px] font-medium text-ink hover:text-primary">
          {p.name}
        </Link>
        <p className="truncate text-[11.5px] text-ink-3">{line}</p>
      </div>
    </div>
  )
}

/** Approve, or turn down with a reason. */
function DecideButtons({
  onApprove,
  onReject,
  needReason,
  approveLabel = 'Approve',
}: {
  onApprove: () => void
  onReject: (note: string) => void
  needReason?: boolean
  approveLabel?: string
}) {
  const [rejecting, setRejecting] = useState(false)
  const [note, setNote] = useState('')
  if (rejecting) {
    return (
      <div className="flex w-full flex-wrap items-center gap-2">
        <TextInput
          autoFocus
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder={needReason ? 'Say why, so they know what to do next' : 'A reason, if you like'}
          className="h-8 min-w-[200px] flex-1 text-[12.5px]"
        />
        <Button size="sm" variant="danger" onClick={() => onReject(note)}>
          Turn down
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setRejecting(false)}>
          Back
        </Button>
      </div>
    )
  }
  return (
    <div className="flex shrink-0 items-center gap-2">
      <Button size="sm" variant="ghost" onClick={() => setRejecting(true)}>
        Turn down
      </Button>
      <Button size="sm" variant="primary" icon="check" onClick={onApprove}>
        {approveLabel}
      </Button>
    </div>
  )
}

export function LeaveDecision({ req, ctx, readOnly = false }: { req: LeaveRequest; ctx: Ctx; readOnly?: boolean }) {
  const s = useData()
  const act = useAct()
  const info = LEAVE_TYPES[req.type]
  const bal = info.balance ? balancesOf(s, req.personId, yearOf(req.from), ctx.today).find((b) => b.type === req.type) : undefined
  const gaps = leaveGaps(s, req)
  return (
    <li className="space-y-2 border-b border-line/70 py-3 last:border-0">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <Who personId={req.personId} line={`${info.label} · ${formatRange(req.from, req.to)} · ${req.days} ${req.days === 1 ? 'day' : 'days'}`} />
        {!readOnly && (
          <DecideButtons
            onApprove={() => act(s.decideLeave(req.id, true, ''), `Approved ${personOf(s, req.personId)?.name}'s ${info.label.toLowerCase()}.`)}
            onReject={(note) => act(s.decideLeave(req.id, false, note), `Turned down ${personOf(s, req.personId)?.name}'s ${info.label.toLowerCase()}.`)}
          />
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2 pl-[38px] text-[12px] text-ink-2">
        {req.reason && <span>"{req.reason}"</span>}
        {shortNotice(req, req.appliedAt.slice(0, 10)) && (
          <Badge tone="warn" icon="clock">
            Short notice
          </Badge>
        )}
        {req.attachment && (
          <Badge tone="neutral" icon="paperclip">
            {req.attachment}
          </Badge>
        )}
        {bal && (
          <span className="text-ink-3">
            {Math.max(0, bal.left)} {Math.max(0, bal.left) === 1 ? 'day' : 'days'} of {info.label.toLowerCase()} left after this.
          </span>
        )}
      </div>
      {gaps.length > 0 && (
        <p className="ml-[38px] flex items-start gap-1.5 rounded-lg bg-warn/8 px-2.5 py-1.5 text-[11.5px] text-warn">
          <Icon name="alert" className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>
            {req.type === 'sick' || req.type === 'hospital'
              ? `${personOf(s, req.personId)?.name} is off, so ${gaps.slice(0, 2).join(' and ')}${gaps.length > 2 ? ` and ${gaps.length - 2} more` : ''} ${gaps.length === 1 ? 'has' : 'have'} too few people. Fill it on the roster.`
              : `Approving leaves ${gaps.slice(0, 2).join(' and ')}${gaps.length > 2 ? ` and ${gaps.length - 2} more` : ''} with too few people. Fill it on the roster.`}
          </span>
        </p>
      )}
    </li>
  )
}

export function ClaimDecision({ claim, readOnly = false }: { claim: Claim; readOnly?: boolean }) {
  const s = useData()
  const act = useAct()
  const name = personOf(s, claim.personId)?.name
  return (
    <li className="space-y-2 border-b border-line/70 py-3 last:border-0">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <Who personId={claim.personId} line={`${CLAIM_LABEL[claim.type]} · ${formatDay(claim.date)}`} />
        <span className="readout ml-auto text-[14px] font-semibold text-ink">{rm(claim.amount)}</span>
        {!readOnly && (
          <DecideButtons
            needReason
            onApprove={() => act(s.decideClaim(claim.id, true, ''), `Approved ${name}'s claim.`)}
            onReject={(note) => act(s.decideClaim(claim.id, false, note), `Turned down ${name}'s claim.`)}
          />
        )}
      </div>
      <p className="pl-[38px] text-[12px] text-ink-2">
        {claim.description}
        {claim.km ? ` · ${claim.km} km at RM 0.60` : ''}
        {claim.receipt ? ` · receipt attached` : ''}
      </p>
    </li>
  )
}

export function OvertimeDecision({ day, readOnly = false }: { day: AttendanceDay; readOnly?: boolean }) {
  const s = useData()
  const act = useAct()
  const name = personOf(s, day.personId)?.name
  const where = day.place === 'hq' ? 'Head office' : storeById(day.place)?.shortName
  const kind = day.holiday ? `public holiday (${day.holiday})` : day.restDay ? 'rest day' : 'working day'
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 border-b border-line/70 py-3 last:border-0">
      <Who
        personId={day.personId}
        line={`${day.otMin / 60} h after ${formatClock(day.end)} on ${formatDay(day.date)} · ${where} · ${kind}`}
      />
      {!readOnly && (
        <DecideButtons
          onApprove={() => act(s.decideOvertime(day.personId, day.date, true), `Approved ${name}'s overtime.`)}
          onReject={() => act(s.decideOvertime(day.personId, day.date, false), `Turned down ${name}'s overtime.`)}
        />
      )}
    </li>
  )
}

export function FixDecision({ day, readOnly = false }: { day: AttendanceDay; readOnly?: boolean }) {
  const s = useData()
  const act = useAct()
  const [out, setOut] = useState(day.end)
  const name = personOf(s, day.personId)?.name
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 border-b border-line/70 py-3 last:border-0">
      <Who
        personId={day.personId}
        line={`No clock out on ${formatDay(day.date)} · in at ${day.in ? formatClock(day.in) : 'unknown'}, shift ended ${formatClock(day.end)}`}
      />
      {!readOnly && (
        <div className="flex items-center gap-2">
          <label className="sr-only" htmlFor={`out-${day.personId}-${day.date}`}>
            Clock out time
          </label>
          <TextInput
            id={`out-${day.personId}-${day.date}`}
            type="time"
            value={out}
            onChange={(e) => setOut(e.target.value)}
            className="h-8 w-[110px] text-[12.5px]"
          />
          <Button
            size="sm"
            variant="primary"
            onClick={() => act(s.fixDay(day.personId, day.date, undefined, out, 'Forgot to clock out'), `Corrected ${name}'s clock out.`)}
          >
            Save
          </Button>
        </div>
      )}
    </li>
  )
}

export function RunDecision({ run, ctx }: { run: PayRun; ctx: Ctx }) {
  const s = useData()
  const totals = runTotals(runLines(s, run.month, ctx))
  const who = run.submittedBy ? personOf(s, run.submittedBy)?.name : undefined
  const line =
    run.status === 'submitted'
      ? `Sent by ${who} on ${formatStamp(run.submittedAt!)}`
      : run.status === 'approved'
        ? 'Approved. Ready to pay.'
        : 'The month is over. Ready to send to Daniel.'
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 border-b border-line/70 py-3 last:border-0">
      <div className="flex min-w-0 items-center gap-2.5">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-grad-command text-white">
          <Icon name="coins" className="h-3.5 w-3.5" />
        </span>
        <div className="min-w-0">
          <p className="text-[13px] font-medium text-ink">{formatMonth(run.month)} pay run</p>
          <p className="text-[11.5px] text-ink-3">
            {totals.people} people · {rm(totals.net)} to pay · {line}
          </p>
        </div>
      </div>
      <Link to={`/payroll/${run.month}`} className={buttonClasses('primary', 'sm')}>
        {run.status === 'submitted' ? 'Review and approve' : run.status === 'approved' ? 'Pay it' : 'Open it'}
      </Link>
    </li>
  )
}
