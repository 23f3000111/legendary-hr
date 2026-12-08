import { useState } from 'react'
import { Link } from 'react-router-dom'
import { PageHeader } from '../../components/ui/PageHeader'
import { Panel, PanelHeader, Rule } from '../../components/ui/Panel'
import { Tabs } from '../../components/ui/Tabs'
import { DataTable } from '../../components/ui/DataTable'
import { Badge } from '../../components/ui/Badge'
import { Avatar } from '../../components/ui/Avatar'
import { Button } from '../../components/ui/Button'
import { ClaimDecision } from '../../components/Decisions'
import { NewClaim } from '../../components/NewClaim'
import { useData } from '../../store/useData'
import { useMe } from '../../store/useAuth'
import { useCtx } from '../../lib/hooks'
import { isAway, personOf } from '../../store/selectors'
import { canApprove } from '../../domain/access'
import { formatDay, formatMonth, yearOf } from '../../domain/dates'
import { rm, sum } from '../../domain/money'
import { CLAIM_LABEL, CLAIM_ORDER, CLAIM_WORD } from '../../lib/labels'
import { downloadCsv } from '../../lib/csv'

type Tab = 'waiting' | 'to-pay' | 'all'

export function ClaimsPage() {
  const s = useData()
  const me = useMe()!
  const ctx = useCtx()
  const [tab, setTab] = useState<Tab>('waiting')
  const [open, setOpen] = useState(false)
  const waiting = s.claims.filter((c) => c.status === 'submitted')
  const toPay = s.claims.filter((c) => c.status === 'approved')
  const all = [...s.claims].sort((a, b) => b.date.localeCompare(a.date))
  const thisYear = s.claims.filter((c) => c.status === 'paid' && yearOf(c.date) === yearOf(ctx.today))
  const decidable = (personId: string) => canApprove(me, personOf(s, personId)!, s.people, (id, d) => isAway(s, id, d), ctx.today)

  return (
    <div className="space-y-5">
      <PageHeader
        title="Claims"
        meta={`Repaid with the next pay, never taxed. ${rm(sum(thisYear.map((c) => c.amount)))} repaid so far this year.`}
        actions={
          me.employee && (
            <Button variant="secondary" icon="plus" onClick={() => setOpen(true)}>
              Claim my own
            </Button>
          )
        }
      />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {CLAIM_ORDER.filter((t) => thisYear.some((c) => c.type === t)).slice(0, 4).map((t) => (
          <div key={t} className="panel px-4 py-3">
            <p className="text-[12px] text-ink-3">{CLAIM_LABEL[t]} this year</p>
            <p className="readout mt-1 text-[17px] font-semibold text-ink">{rm(sum(thisYear.filter((c) => c.type === t).map((c) => c.amount)))}</p>
          </div>
        ))}
      </div>
      <Tabs
        id="claims"
        value={tab}
        onChange={setTab}
        items={[
          { value: 'waiting', label: 'Waiting', count: waiting.length },
          { value: 'to-pay', label: 'Approved, to repay', count: toPay.length },
          { value: 'all', label: 'Every claim' },
        ]}
      />
      {tab === 'waiting' && (
        <Panel>
          <PanelHeader title="Waiting for a decision" />
          <Rule />
          <ul className="px-5 sm:px-6">
            {waiting.length === 0 && <li className="py-5 text-[12.5px] text-ink-3">Nothing waiting.</li>}
            {waiting.map((c) => (
              <ClaimDecision key={c.id} claim={c} readOnly={!decidable(c.personId)} />
            ))}
          </ul>
        </Panel>
      )}
      {(tab === 'to-pay' || tab === 'all') && (
        <Panel>
          <PanelHeader
            title={tab === 'to-pay' ? 'Approved, repaid with the pay run named' : 'Every claim'}
            action={
              <Button
                size="sm"
                variant="ghost"
                icon="download"
                onClick={() =>
                  downloadCsv(
                    'Claims.csv',
                    ['Date', 'Name', 'Kind', 'Description', 'Amount', 'Status', 'Pay run'],
                    (tab === 'to-pay' ? toPay : all).map((c) => [c.date, personOf(s, c.personId)?.name, CLAIM_LABEL[c.type], c.description, c.amount, CLAIM_WORD[c.status].text, c.paidMonth ?? '']),
                  )
                }
              >
                CSV
              </Button>
            }
          />
          <Rule />
          <div className="px-4 py-1 sm:px-5">
            <DataTable
              rows={tab === 'to-pay' ? toPay : all}
              rowKey={(c) => c.id}
              dense
              empty={<p className="py-5 text-[12.5px] text-ink-3">None.</p>}
              columns={[
                { key: 'd', header: 'Date', render: (c) => formatDay(c.date) },
                {
                  key: 'p',
                  header: 'Name',
                  render: (c) => {
                    const p = personOf(s, c.personId)!
                    return (
                      <Link to={`/people/${p.id}`} className="flex items-center gap-2 hover:text-honey-ink">
                        <Avatar person={p} size="xs" /> {p.name}
                      </Link>
                    )
                  },
                },
                { key: 'w', header: 'What for', render: (c) => <span className="text-ink-2">{c.description}</span> },
                { key: 'a', header: 'Amount', align: 'right', render: (c) => <span className="readout">{rm(c.amount)}</span>, total: tab === 'to-pay' ? <span>{rm(sum(toPay.map((c) => c.amount)))}</span> : undefined },
                {
                  key: 's',
                  header: 'Status',
                  render: (c) => (
                    <span className="flex items-center gap-2">
                      <Badge tone={CLAIM_WORD[c.status].tone}>{CLAIM_WORD[c.status].text}</Badge>
                      {c.paidMonth && <span className="text-[11px] text-ink-3">{formatMonth(c.paidMonth)}</span>}
                    </span>
                  ),
                },
              ]}
            />
          </div>
        </Panel>
      )}
      <NewClaim person={me} ctx={ctx} open={open} onClose={() => setOpen(false)} />
    </div>
  )
}
