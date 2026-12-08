import { Link } from 'react-router-dom'
import { Panel, PanelHeader, Rule } from '../../components/ui/Panel'
import { Avatar } from '../../components/ui/Avatar'
import { Badge } from '../../components/ui/Badge'
import { Icon } from '../../components/ui/icons'
import { useData } from '../../store/useData'
import { personOf, type Ctx } from '../../store/selectors'
import { upcoming } from '../../store/insights'
import { daysBetween, formatDay, formatShort } from '../../domain/dates'
import { STATE_NAME } from '../../data/stores'

/** What is coming in the next few weeks: the things that go wrong when nobody looks ahead. */
export function UpcomingPanel({ ctx, show = ['joiners', 'probation', 'papers', 'holidays', 'birthdays'] }: {
  ctx: Ctx
  show?: ('joiners' | 'probation' | 'papers' | 'holidays' | 'birthdays')[]
}) {
  const s = useData()
  const u = upcoming(s, ctx)
  const rows: { key: string; node: React.ReactNode }[] = []

  if (show.includes('joiners')) {
    for (const p of u.joiners) {
      rows.push({
        key: `j-${p.id}`,
        node: (
          <Row icon="userPlus" tone="active" title={`${p.name} starts ${formatDay(p.joinedOn)}`} body={`${p.title}, ${p.town ?? 'head office'}. Checklist on Joining & leaving.`} to="/onboarding" />
        ),
      })
    }
  }
  if (show.includes('probation')) {
    for (const x of u.probation) {
      rows.push({
        key: `p-${x.person.id}`,
        node: (
          <Row
            icon="shield"
            tone={x.overdue ? 'critical' : 'warn'}
            title={x.overdue ? `${x.person.name}'s probation ended ${formatShort(x.endsOn)}` : `${x.person.name}'s probation ends ${formatShort(x.endsOn)}`}
            body={x.overdue ? 'Not confirmed yet. Confirm the job or extend the probation.' : 'Book the review before then.'}
            to={`/people/${x.person.id}`}
          />
        ),
      })
    }
  }
  if (show.includes('papers')) {
    for (const d of u.papers) {
      const p = personOf(s, d.personId)
      const days = daysBetween(ctx.today, d.expiresOn!)
      rows.push({
        key: `d-${d.id}`,
        node: (
          <Row
            icon="plane"
            tone={days <= 14 ? 'critical' : 'warn'}
            title={`${d.name} for ${p?.name} runs out ${formatShort(d.expiresOn!)}`}
            body={days <= 14 ? `In ${days} days. Without it there is no work airside.` : `In ${days} days. Renew it with MAHB.`}
            to={`/people/${d.personId}`}
          />
        ),
      })
    }
  }
  if (show.includes('holidays')) {
    for (const h of u.holidays) {
      rows.push({
        key: `h-${h.date}-${h.name}`,
        node: (
          <Row
            icon="sun"
            tone="neutral"
            title={`${h.name}, ${formatDay(h.date)}`}
            body={h.states.length === 6 ? 'Every state.' : h.states.map((st) => STATE_NAME[st]).join(', ') + '.'}
          />
        ),
      })
    }
  }
  if (show.includes('birthdays')) {
    for (const p of u.birthdays) {
      rows.push({
        key: `b-${p.id}`,
        node: <Row icon="heart" tone="neutral" title={`${p.name}'s birthday, ${formatShort(`2026${p.dateOfBirth.slice(4)}`)}`} body="Sample birthday." to={`/people/${p.id}`} person={p.id} />,
      })
    }
  }

  return (
    <Panel>
      <PanelHeader title="Coming up" meta="The next four to six weeks." />
      <Rule />
      {rows.length === 0 ? (
        <p className="px-5 py-6 text-[12.5px] text-ink-3">Nothing coming up that needs a hand.</p>
      ) : (
        <ul className="divide-y divide-line/70 px-5 sm:px-6">{rows.map((r) => <li key={r.key}>{r.node}</li>)}</ul>
      )}
    </Panel>
  )
}

function Row({
  icon,
  tone,
  title,
  body,
  to,
  person,
}: {
  icon: Parameters<typeof Icon>[0]['name']
  tone: 'active' | 'warn' | 'critical' | 'neutral'
  title: string
  body: string
  to?: string
  person?: string
}) {
  const s = useData()
  const p = person ? personOf(s, person) : undefined
  const ring = { active: 'bg-honey-soft/50 text-honey-ink', warn: 'bg-warn-soft text-warn', critical: 'bg-critical-soft text-critical', neutral: 'bg-sunken text-ink-3' }[tone]
  const inner = (
    <div className="flex items-start gap-3 py-2.5">
      {p ? (
        <Avatar person={p} size="sm" />
      ) : (
        <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${ring}`}>
          <Icon name={icon} className="h-3.5 w-3.5" />
        </span>
      )}
      <span className="min-w-0">
        <span className="block text-[12.5px] font-medium leading-snug text-ink">{title}</span>
        <span className="block text-[11.5px] leading-snug text-ink-3">{body}</span>
      </span>
      {tone === 'critical' && (
        <span className="ml-auto shrink-0">
          <Badge tone="critical">Soon</Badge>
        </span>
      )}
    </div>
  )
  return to ? (
    <Link to={to} className="block rounded-lg transition-colors hover:bg-sunken/60">
      {inner}
    </Link>
  ) : (
    inner
  )
}
