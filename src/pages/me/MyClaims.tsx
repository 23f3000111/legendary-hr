import { useState } from 'react'
import { PageHeader } from '../../components/ui/PageHeader'
import { Panel, PanelHeader, Rule } from '../../components/ui/Panel'
import { Button } from '../../components/ui/Button'
import { Badge } from '../../components/ui/Badge'
import { DataTable } from '../../components/ui/DataTable'
import { NewClaim } from '../../components/NewClaim'
import { useData } from '../../store/useData'
import { useMe } from '../../store/useAuth'
import { useCtx } from '../../lib/hooks'
import { formatDay, formatMonth, yearOf } from '../../domain/dates'
import { rm, sum } from '../../domain/money'
import { CLAIM_LABEL, CLAIM_WORD } from '../../lib/labels'

export function MyClaims() {
  const me = useMe()!
  const ctx = useCtx()
  const s = useData()
  const [open, setOpen] = useState(false)
  const mine = s.claims.filter((c) => c.personId === me.id).sort((a, b) => b.date.localeCompare(a.date))
  const paidThisYear = sum(mine.filter((c) => c.status === 'paid' && yearOf(c.date) === yearOf(ctx.today)).map((c) => c.amount))

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <PageHeader
        title="My claims"
        meta={`Repaid with your pay, never taxed. ${rm(paidThisYear)} repaid so far this year.`}
        actions={
          <Button variant="primary" icon="plus" onClick={() => setOpen(true)}>
            Claim an expense
          </Button>
        }
      />
      <Panel>
        <PanelHeader title="Every claim" />
        <Rule />
        <div className="px-4 py-2 sm:px-5">
          <DataTable
            rows={mine}
            rowKey={(c) => c.id}
            empty={<p className="py-5 text-[12.5px] text-ink-3">No claims yet.</p>}
            columns={[
              { key: 'date', header: 'Date', render: (c) => formatDay(c.date) },
              { key: 'what', header: 'What for', render: (c) => <span><span className="text-ink">{c.description}</span> <span className="text-ink-3">· {CLAIM_LABEL[c.type]}</span></span> },
              { key: 'amount', header: 'Amount', align: 'right', render: (c) => <span className="readout">{rm(c.amount)}</span> },
              {
                key: 'status',
                header: 'Status',
                render: (c) => (
                  <span className="flex flex-wrap items-center gap-2">
                    <Badge tone={CLAIM_WORD[c.status].tone}>{CLAIM_WORD[c.status].text}</Badge>
                    {c.paidMonth && (c.status === 'approved' || c.status === 'paid') && <span className="text-[11px] text-ink-3">with {formatMonth(c.paidMonth)} pay</span>}
                    {c.status === 'rejected' && c.note && <span className="text-[11px] text-ink-3">"{c.note}"</span>}
                  </span>
                ),
              },
            ]}
          />
        </div>
      </Panel>
      <NewClaim person={me} ctx={ctx} open={open} onClose={() => setOpen(false)} />
    </div>
  )
}
