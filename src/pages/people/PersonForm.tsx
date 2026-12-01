import { useState } from 'react'
import { Button } from '../../components/ui/Button'
import { Field, NumberInput, Select, TextInput } from '../../components/ui/Field'
import { Notice } from '../../components/ui/Notice'
import { useAct } from '../../components/Decisions'
import { useData } from '../../store/useData'
import { initialsOf } from '../../data/people'
import { TOWN_STATE, TOWNS } from '../../data/stores'
import { addDays, addMonthsTo, DAYS_LONG, todayMY } from '../../domain/dates'
import type { Person, Role, Town } from '../../domain/types'

const ROLES: { value: Role; label: string }[] = [
  { value: 'promoter', label: 'Store Promoter' },
  { value: 'warehouse', label: 'Warehouse Assistant' },
  { value: 'finance', label: 'Finance Executive' },
]

/** A new person: the essentials to pay them, roster them and give them logins. */
export function PersonForm({ onDone }: { onDone: (id: string | null) => void }) {
  const s = useData()
  const act = useAct()
  const [name, setName] = useState('')
  const [role, setRole] = useState<Role>('promoter')
  const [town, setTown] = useState<Town>('Kuala Lumpur')
  const [joinedOn, setJoinedOn] = useState(addDays(todayMY(), 14))
  const [restDay, setRestDay] = useState(3)
  const [basic, setBasic] = useState('1800')
  const [married, setMarried] = useState<'single' | 'married'>('single')
  const base = name.toLowerCase().replace(/[^a-z0-9]/g, '')
  const username = base && s.people.some((p) => p.username === base) ? `${base}2` : base

  const submit = () => {
    const id = username || `new${Date.now()}`
    const promoter = role === 'promoter'
    const person: Person = {
      id,
      username,
      name: name.trim(),
      initials: initialsOf(name),
      role,
      title: ROLES.find((r) => r.value === role)!.label,
      department: promoter ? 'Stores' : role === 'warehouse' ? 'Warehouse' : 'Finance',
      email: `${username}@legendary.com.my`,
      phone: '',
      ...(promoter ? { town, restDay } : {}),
      state: promoter ? TOWN_STATE[town] : 'SGR',
      pattern: promoter ? 'roster' : role === 'warehouse' ? 'warehouse' : 'office',
      clocks: true,
      payroll: true,
      employee: true,
      status: 'joining',
      joinedOn,
      probationEndsOn: addMonthsTo(joinedOn, 3),
      dateOfBirth: '2000-01-01',
      icLast4: '',
      marital: married,
      spouseWorking: false,
      children: 0,
      bankName: '',
      bankLast4: '',
      epfNo: '',
      socsoNo: '',
      taxNo: '',
      emergencyName: '',
      emergencyRelation: '',
      emergencyPhone: '',
      accent: promoter ? 'emerald' : role === 'warehouse' ? 'teal' : 'sky',
    }
    const ok = act(
      s.savePerson(person, { from: joinedOn, basic: Number(basic), fixedAllowance: 150, travelAllowance: promoter ? 100 : 150, note: 'Starting pay' }),
      `${person.name} added. The joining checklist has started.`,
    )
    if (ok) onDone(id)
  }

  return (
    <div className="space-y-3.5">
      <Field label="Full name" hint="As written on the IC.">
        <TextInput value={name} onChange={(e) => setName(e.target.value)} autoFocus />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Role">
          <Select value={role} onChange={(e) => setRole(e.target.value as Role)}>
            {ROLES.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="First day">
          <TextInput type="date" value={joinedOn} onChange={(e) => setJoinedOn(e.target.value)} />
        </Field>
      </div>
      {role === 'promoter' && (
        <div className="grid grid-cols-2 gap-3">
          <Field label="Town" hint="They rotate between this town's counters.">
            <Select value={town} onChange={(e) => setTown(e.target.value as Town)}>
              {TOWNS.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </Select>
          </Field>
          <Field label="Rest day">
            <Select value={restDay} onChange={(e) => setRestDay(Number(e.target.value))}>
              {DAYS_LONG.map((d, i) => (
                <option key={d} value={i}>
                  {d}
                </option>
              ))}
            </Select>
          </Field>
        </div>
      )}
      <div className="grid grid-cols-2 gap-3">
        <Field label="Basic pay" hint="At least RM 1,700, the minimum wage.">
          <NumberInput prefix="RM" value={basic} onChange={(e) => setBasic(e.target.value)} />
        </Field>
        <Field label="For tax (PCB)">
          <Select value={married} onChange={(e) => setMarried(e.target.value as 'single' | 'married')}>
            <option value="single">Single</option>
            <option value="married">Married</option>
          </Select>
        </Field>
      </div>
      {username && (
        <Notice icon="lock">
          Username <b>{username}</b> for the HR app and the CRM. Imran sets up both from the joining checklist.
        </Notice>
      )}
      <div className="flex justify-end gap-2 pt-1">
        <Button variant="ghost" onClick={() => onDone(null)}>
          Cancel
        </Button>
        <Button variant="primary" icon="userPlus" onClick={submit} disabled={!name.trim()}>
          Add {name.trim().split(' ')[0] || 'them'}
        </Button>
      </div>
    </div>
  )
}
