import { useState } from 'react'
import { PageHeader } from '../../components/ui/PageHeader'
import { Panel } from '../../components/ui/Panel'
import { Avatar } from '../../components/ui/Avatar'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Select, TextInput } from '../../components/ui/Field'
import { useData } from '../../store/useData'
import { personOf } from '../../store/selectors'
import { formatStamp } from '../../domain/dates'
import { downloadCsv } from '../../lib/csv'
import type { ActivityCategory } from '../../domain/types'

const CATEGORY: Record<ActivityCategory, string> = {
  people: 'People',
  roster: 'Roster',
  attendance: 'Attendance',
  leave: 'Leave',
  claims: 'Claims',
  payroll: 'Payroll',
  onboarding: 'Joining and leaving',
  announcements: 'Notices',
  settings: 'Settings',
  'sign-in': 'Sign in',
}

/** Every change, who made it and when. Nobody can tidy it, and no line carries an amount of pay. */
export function ActivityPage() {
  const s = useData()
  const [category, setCategory] = useState<ActivityCategory | ''>('')
  const [who, setWho] = useState('')
  const [q, setQ] = useState('')
  const [shown, setShown] = useState(60)
  const rows = s.activity.filter(
    (a) => (!category || a.category === category) && (!who || a.actorId === who) && (!q || a.text.toLowerCase().includes(q.toLowerCase())),
  )
  const actors = [...new Set(s.activity.map((a) => a.actorId))].map((id) => personOf(s, id)).filter(Boolean)

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <PageHeader
        title="Activity"
        meta="Every change, newest first, with who made it and when. The log keeps no amounts of pay."
        actions={
          <Button
            variant="ghost"
            icon="download"
            onClick={() => downloadCsv('Activity.csv', ['When', 'Who', 'Kind', 'What'], rows.map((a) => [a.at, personOf(s, a.actorId)?.name ?? a.actorId, CATEGORY[a.category], a.text]))}
          >
            CSV
          </Button>
        }
      />
      <Panel>
        <div className="flex flex-wrap gap-2 border-b border-line px-4 py-3 sm:px-5">
          <TextInput value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find words in the log" className="min-w-[200px] flex-1" />
          <Select value={category} onChange={(e) => setCategory(e.target.value as ActivityCategory | '')} className="w-[180px]">
            <option value="">Every kind</option>
            {Object.entries(CATEGORY).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </Select>
          <Select value={who} onChange={(e) => setWho(e.target.value)} className="w-[180px]">
            <option value="">Everyone</option>
            {actors.map((p) => (
              <option key={p!.id} value={p!.id}>
                {p!.name}
              </option>
            ))}
          </Select>
        </div>
        <ul className="divide-y divide-line/70 px-5 sm:px-6">
          {rows.slice(0, shown).map((a) => {
            const p = personOf(s, a.actorId)
            return (
              <li key={a.id} className="flex items-start gap-3 py-3">
                {p ? <Avatar person={p} size="sm" /> : <span className="h-7 w-7" />}
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] text-ink">
                    <span className="font-medium">{p?.name ?? a.actorId}</span>: {a.text}
                  </p>
                  <p className="text-[11px] text-ink-3">{formatStamp(a.at)}</p>
                </div>
                <Badge tone="neutral">{CATEGORY[a.category]}</Badge>
              </li>
            )
          })}
          {rows.length === 0 && <li className="py-6 text-[12.5px] text-ink-3">Nothing matches.</li>}
        </ul>
        {rows.length > shown && (
          <div className="border-t border-line px-4 py-3 text-center sm:px-5">
            <Button size="sm" variant="ghost" onClick={() => setShown((n) => n + 60)}>
              Show {Math.min(60, rows.length - shown)} more of {rows.length - shown}
            </Button>
          </div>
        )}
      </Panel>
    </div>
  )
}
