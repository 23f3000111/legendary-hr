import { useEffect, useState } from 'react'
import { Modal } from './ui/Modal'
import { Button } from './ui/Button'
import { Field, Select, TextArea, TextInput, SegmentedControl } from './ui/Field'
import { Notice } from './ui/Notice'
import { useAct, leaveGaps } from './Decisions'
import { useData } from '../store/useData'
import { balancesOf, holidaysIn, personOf, type Ctx } from '../store/selectors'
import { approverFor } from '../domain/access'
import { countDays, LEAVE_ORDER, LEAVE_TYPES, shortNotice } from '../domain/leave'
import { addDays, formatRange, yearOf } from '../domain/dates'
import type { LeaveType, Person } from '../domain/types'
import { isAway } from '../store/selectors'
import { firstName } from '../lib/labels'

/** Apply for leave, seeing the days it takes and what is left before sending it. */
export function ApplyLeave({ person, ctx, open, onClose, startOn }: { person: Person; ctx: Ctx; open: boolean; onClose: () => void; /** A day picked on a calendar to start from. */ startOn?: string }) {
  const s = useData()
  const act = useAct()
  const [type, setType] = useState<LeaveType>('annual')
  const [from, setFrom] = useState(addDays(ctx.today, 7))
  const [to, setTo] = useState(addDays(ctx.today, 7))
  const [half, setHalf] = useState<'full' | 'am' | 'pm'>('full')
  const [reason, setReason] = useState('')
  const [attachment, setAttachment] = useState('')
  useEffect(() => {
    if (open && startOn) {
      setFrom(startOn)
      setTo(startOn)
    }
  }, [open, startOn])
  const info = LEAVE_TYPES[type]
  const single = from === to
  const halfValue = info.half && single && half !== 'full' ? half : undefined
  const days = to >= from ? countDays(person, type, from, to, halfValue, holidaysIn(s, person.state, from, to)) : 0
  const bal = info.balance ? balancesOf(s, person.id, yearOf(from), ctx.today).find((b) => b.type === type) : undefined
  const approver = approverFor(person, s.people, (id, d) => isAway(s, id, d), ctx.today)
  const preview = { id: 'preview', personId: person.id, type, from, to, days, reason, status: 'pending' as const, appliedAt: `${ctx.today}T00:00:00+08:00` }
  const gaps = person.pattern === 'roster' && days > 0 ? leaveGaps(s, preview) : []
  const self = person.id === ctx.viewerId

  const submit = () => {
    const ok = act(
      s.applyLeave({ personId: self ? undefined : person.id, type, from, to, half: halfValue, reason, attachment: attachment || undefined }),
      approver ? `Sent to ${firstName(approver.name)} to approve.` : 'Leave recorded.',
    )
    if (ok) {
      onClose()
      setReason('')
      setAttachment('')
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={self ? 'Apply for leave' : `Leave for ${person.name}`}
      subtitle={approver ? `${personOf(s, approver.id)?.name} decides it.` : 'Recorded straight away.'}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" icon="send" onClick={submit} disabled={days <= 0}>
            {approver ? 'Send for approval' : 'Record the leave'}
          </Button>
        </>
      }
    >
      <div className="space-y-3.5">
        <Field label="Kind of leave" hint={info.note}>
          <Select value={type} onChange={(e) => setType(e.target.value as LeaveType)}>
            {LEAVE_ORDER.map((t) => (
              <option key={t} value={t}>
                {LEAVE_TYPES[t].label}
              </option>
            ))}
          </Select>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="First day">
            <TextInput
              type="date"
              value={from}
              onChange={(e) => {
                setFrom(e.target.value)
                if (e.target.value > to) setTo(e.target.value)
              }}
            />
          </Field>
          <Field label="Last day">
            <TextInput type="date" value={to} min={from} onChange={(e) => setTo(e.target.value)} />
          </Field>
        </div>
        {info.half && single && (
          <SegmentedControl
            size="sm"
            value={half}
            onChange={setHalf}
            options={[
              { value: 'full', label: 'Whole day' },
              { value: 'am', label: 'Morning' },
              { value: 'pm', label: 'Afternoon' },
            ]}
          />
        )}
        <Field label="Reason" hint="A few words for the person deciding.">
          <TextArea value={reason} onChange={(e) => setReason(e.target.value)} className="min-h-[64px]" />
        </Field>
        {info.attachment && (
          <Field label={type === 'sick' ? 'Medical certificate' : 'Letter from the hospital'} hint="A photo is fine.">
            <TextInput type="file" accept="image/*,.pdf" className="py-1.5 text-[12.5px]" onChange={(e) => setAttachment(e.target.files?.[0]?.name ?? '')} />
          </Field>
        )}

        <Notice tone={days > 0 ? 'neutral' : 'warn'} icon={days > 0 ? 'calendar' : 'alert'}>
          {days > 0 ? (
            <>
              {formatRange(from, to)} takes <b>{days} {info.counting === 'calendar' ? 'calendar' : 'working'} {days === 1 ? 'day' : 'days'}</b>.
              {bal && ` ${Math.max(0, bal.left - days)} ${info.short} days would be left this year.`}
              {info.counting === 'working' && ' Rest days and public holidays are not counted.'}
            </>
          ) : (
            'Those dates hold no working days: they are rest days or public holidays.'
          )}
        </Notice>
        {bal && days > bal.left && (
          <Notice tone="warn" icon="alert">
            That is more than the {bal.left} days left. Unpaid leave can cover the rest.
          </Notice>
        )}
        {shortNotice({ type, from }, ctx.today) && (
          <Notice tone="warn" icon="clock">
            Less than three days' notice. It can still be sent; the approver will see it is short notice.
          </Notice>
        )}
        {gaps.length > 0 && (
          <Notice tone="warn" icon="store">
            {gaps.slice(0, 2).join(' and ')} would be short. Kelly arranges cover when approving.
          </Notice>
        )}
      </div>
    </Modal>
  )
}
