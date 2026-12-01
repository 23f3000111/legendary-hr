import { useState } from 'react'
import { Modal } from './ui/Modal'
import { Button } from './ui/Button'
import { Field, NumberInput, Select, TextInput } from './ui/Field'
import { Notice } from './ui/Notice'
import { useAct } from './Decisions'
import { useData } from '../store/useData'
import { isAway, type Ctx } from '../store/selectors'
import { approverFor } from '../domain/access'
import { rm, round2 } from '../domain/money'
import { CLAIM_LABEL, CLAIM_ORDER, CLAIM_RULE } from '../lib/labels'
import { MILEAGE_RATE } from '../data/seed'
import type { ClaimType, Person } from '../domain/types'

/** Claim an expense with its receipt. Mileage works out its own amount. */
export function NewClaim({ person, ctx, open, onClose }: { person: Person; ctx: Ctx; open: boolean; onClose: () => void }) {
  const s = useData()
  const act = useAct()
  const [type, setType] = useState<ClaimType>('parking')
  const [date, setDate] = useState(ctx.today)
  const [amount, setAmount] = useState('')
  const [km, setKm] = useState('')
  const [description, setDescription] = useState('')
  const [receipt, setReceipt] = useState('')
  const approver = approverFor(person, s.people, (id, d) => isAway(s, id, d), ctx.today)
  const mileage = type === 'mileage'
  const total = mileage ? round2(Number(km || 0) * MILEAGE_RATE) : Number(amount || 0)

  const submit = () => {
    const ok = act(
      s.submitClaim({ type, date, amount: Number(amount), km: mileage ? Number(km) : undefined, description, receipt: receipt || undefined }),
      approver ? `Claim sent to ${approver.name}.` : 'Claim recorded.',
    )
    if (ok) {
      onClose()
      setAmount('')
      setKm('')
      setDescription('')
      setReceipt('')
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Claim an expense"
      subtitle={approver ? `${approver.name} approves it, and Finance repays it with your next pay.` : 'Recorded straight away.'}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" icon="send" onClick={submit}>
            Send the claim
          </Button>
        </>
      }
    >
      <div className="space-y-3.5">
        <div className="grid grid-cols-2 gap-3">
          <Field label="What for">
            <Select value={type} onChange={(e) => setType(e.target.value as ClaimType)}>
              {CLAIM_ORDER.map((t) => (
                <option key={t} value={t}>
                  {CLAIM_LABEL[t]}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Date">
            <TextInput type="date" value={date} max={ctx.today} onChange={(e) => setDate(e.target.value)} />
          </Field>
        </div>
        <Notice icon="info">{CLAIM_RULE[type]}</Notice>
        {mileage ? (
          <Field label="Distance" hint={`At RM 0.60 a kilometre: ${rm(total)}.`}>
            <NumberInput prefix="km" value={km} onChange={(e) => setKm(e.target.value)} min={0} />
          </Field>
        ) : (
          <Field label="Amount">
            <NumberInput prefix="RM" value={amount} onChange={(e) => setAmount(e.target.value)} min={0} step="0.01" />
          </Field>
        )}
        <Field label="Description" hint="Where and why, in a few words.">
          <TextInput value={description} onChange={(e) => setDescription(e.target.value)} placeholder={mileage ? 'Store visit to Genting Sky Avenue' : 'Staff car park at KLIA T2'} />
        </Field>
        {!mileage && (
          <Field label="Receipt" hint="A photo of it is enough.">
            <TextInput type="file" accept="image/*,.pdf" className="py-1.5 text-[12.5px]" onChange={(e) => setReceipt(e.target.files?.[0]?.name ?? '')} />
          </Field>
        )}
      </div>
    </Modal>
  )
}
