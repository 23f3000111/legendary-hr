import { useState } from 'react'
import { PageHeader } from '../../components/ui/PageHeader'
import { Panel } from '../../components/ui/Panel'
import { DataTable } from '../../components/ui/DataTable'
import { Avatar } from '../../components/ui/Avatar'
import { Badge } from '../../components/ui/Badge'
import { Notice } from '../../components/ui/Notice'
import { TextInput } from '../../components/ui/Field'
import { useData } from '../../store/useData'
import { useMe } from '../../store/useAuth'
import { useCtx } from '../../lib/hooks'
import { ROLE_LABEL } from '../../data/people'
import { formatDate, formatStamp } from '../../domain/dates'

/** Who can sign in. Real passwords arrive with the shared server; the demo follows the CRM's rule. */
export function LoginsPage() {
  const s = useData()
  const me = useMe()!
  const ctx = useCtx()
  const [q, setQ] = useState('')
  const lastSignIn = (id: string) => s.activity.find((a) => a.actorId === id && a.category === 'sign-in')?.at
  const rows = s.people
    .filter((p) => (!p.hidden || p.id === me.id) && (!q || p.name.toLowerCase().includes(q.toLowerCase()) || p.username.includes(q.toLowerCase())))
    .sort((a, b) => a.name.localeCompare(b.name))

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <PageHeader title="Logins" meta="Usernames match the CRM. A login opens on the person's first day and closes the day after they leave." />
      <Notice icon="info">
        This demo has no server, so nobody's password is stored. Every demo login uses the CRM's demo rule: Start-, the first five letters of the username, and -26.
      </Notice>
      <Panel>
        <div className="border-b border-line px-4 py-3 sm:px-5">
          <TextInput value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a name or username" />
        </div>
        <div className="px-4 py-1 sm:px-5">
          <DataTable
            rows={rows}
            rowKey={(p) => p.id}
            dense
            columns={[
              {
                key: 'n',
                header: 'Name',
                render: (p) => (
                  <span className="flex items-center gap-2">
                    <Avatar person={p} size="xs" />
                    {p.name}
                  </span>
                ),
              },
              { key: 'u', header: 'Username', render: (p) => <span className="readout text-ink-2">{p.username}</span> },
              { key: 'r', header: 'Role', render: (p) => <span className="text-ink-2">{ROLE_LABEL[p.role]}</span> },
              {
                key: 's',
                header: 'Login',
                render: (p) =>
                  p.status === 'left' || (p.leftOn && p.leftOn < ctx.today) ? (
                    <Badge tone="neutral">Closed {p.leftOn ? formatDate(p.leftOn) : ''}</Badge>
                  ) : p.joinedOn > ctx.today ? (
                    <Badge tone="active">Opens {formatDate(p.joinedOn)}</Badge>
                  ) : (
                    <Badge tone="good">Open</Badge>
                  ),
              },
              { key: 'l', header: 'Last signed in', render: (p) => <span className="text-ink-3">{lastSignIn(p.id) ? formatStamp(lastSignIn(p.id)!) : 'Not in this browser'}</span> },
            ]}
          />
        </div>
      </Panel>
    </div>
  )
}
