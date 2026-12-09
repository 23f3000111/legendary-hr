import { useState } from 'react'
import { Link } from 'react-router-dom'
import { PageHeader } from '../../components/ui/PageHeader'
import { Panel, PanelHeader, Rule } from '../../components/ui/Panel'
import { Tabs } from '../../components/ui/Tabs'
import { Avatar } from '../../components/ui/Avatar'
import { Badge } from '../../components/ui/Badge'
import { Progress } from '../../components/ui/Progress'
import { Icon } from '../../components/ui/icons'
import { buttonClasses } from '../../components/ui/Button'
import { useAct } from '../../components/Decisions'
import { useData } from '../../store/useData'
import { useCan, useMe } from '../../store/useAuth'
import { useCtx } from '../../lib/hooks'
import { personOf } from '../../store/selectors'
import { OWNER_LABEL } from '../../data/journeys'
import { daysBetween, formatClock, formatDate, formatDay, formatStamp } from '../../domain/dates'
import type { Journey, Role, TaskOwner } from '../../domain/types'

type Tab = 'joining' | 'leaving' | 'training'

const OWNER_ROLES: Record<TaskOwner, Role[]> = {
  chloe: ['pa', 'md'],
  kelly: ['ops', 'md'],
  finance: ['finance', 'md'],
  imran: ['it', 'pa', 'md'],
}

function Checklist({ j }: { j: Journey }) {
  const s = useData()
  const me = useMe()!
  const ctx = useCtx()
  const act = useAct()
  const p = personOf(s, j.personId)!
  const done = j.tasks.filter((t) => t.doneAt).length
  const days = daysBetween(ctx.today, j.dueOn)
  return (
    <Panel>
      <div className="flex flex-wrap items-center gap-3 px-4 pt-4 sm:px-5">
        <Avatar person={p} size="lg" />
        <div className="min-w-0 flex-1">
          <Link to={`/people/${p.id}`} className="font-display text-[16px] font-semibold text-ink hover:text-honey-ink">
            {p.name}
          </Link>
          <p className="text-[12px] text-ink-3">
            {p.title}
            {p.town ? `, ${p.town}` : ''} · {j.kind === 'joining' ? 'first day' : 'last day'} {formatDate(j.dueOn)}
            {!j.closedAt && days >= 0 ? `, in ${days} ${days === 1 ? 'day' : 'days'}` : ''}
          </p>
        </div>
        {p.invented && <Badge tone="neutral">Invented for the demo</Badge>}
        {j.closedAt ? <Badge tone="good" icon="check">All done</Badge> : <span className="readout text-[12.5px] text-ink-2">{done} of {j.tasks.length}</span>}
      </div>
      <Progress value={done} max={j.tasks.length} className="mx-4 mt-3 w-auto sm:mx-5" />
      <ul className="mt-2 divide-y divide-line/70 px-4 pb-2 sm:px-5">
        {j.tasks.map((t) => {
          const mine = OWNER_ROLES[t.owner].includes(me.role)
          return (
            <li key={t.id} className="flex items-center gap-3 py-2">
              <button
                disabled={!mine || !!j.closedAt}
                onClick={() => act(s.tickTask(j.id, t.id), t.doneAt ? `"${t.label}" is open again.` : `Ticked "${t.label}".`)}
                aria-label={t.doneAt ? `Untick ${t.label}` : `Tick ${t.label}`}
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                  t.doneAt ? 'border-good bg-good text-white' : mine ? 'border-line-strong hover:border-primary' : 'border-line'
                } disabled:cursor-default`}
              >
                {t.doneAt && <Icon name="check" className="h-3.5 w-3.5" strokeWidth={2.4} />}
              </button>
              <span className={`min-w-0 flex-1 text-[12.5px] ${t.doneAt ? 'text-ink-3 line-through decoration-ink-3/40' : 'text-ink'}`}>{t.label}</span>
              <span className="shrink-0 text-right text-[11px] text-ink-3">
                {t.doneAt ? `${personOf(s, t.doneBy!)?.name.split(' ')[0]}, ${formatStamp(t.doneAt).split(', ')[0]}` : <Badge tone={mine ? 'active' : 'neutral'}>{mine ? 'Yours' : OWNER_LABEL[t.owner]}</Badge>}
              </span>
            </li>
          )
        })}
      </ul>
    </Panel>
  )
}

export function OnboardingPage() {
  const s = useData()
  const can = useCan()
  const ctx = useCtx()
  const act = useAct()
  const [tab, setTab] = useState<Tab>('joining')
  const joining = s.journeys.filter((j) => j.kind === 'joining').sort((a, b) => Number(!!a.closedAt) - Number(!!b.closedAt) || a.dueOn.localeCompare(b.dueOn))
  const leaving = s.journeys.filter((j) => j.kind === 'leaving').sort((a, b) => Number(!!a.closedAt) - Number(!!b.closedAt) || b.dueOn.localeCompare(a.dueOn))
  const sessions = [...s.training].sort((a, b) => b.date.localeCompare(a.date))

  return (
    <div className="space-y-5">
      <PageHeader
        title="Joining and leaving"
        meta="Every joiner and leaver gets a checklist that names who does what: Chloe the documents and training, Kelly the counter, Finance the statutory and final pay, Imran the logins."
        actions={
          can.managePeople && (
            <Link to="/people?add=1" className={buttonClasses('primary')}>
              <Icon name="userPlus" className="h-4 w-4" />
              Add a person
            </Link>
          )
        }
      />
      <Tabs
        id="onboarding"
        value={tab}
        onChange={setTab}
        items={[
          { value: 'joining', label: 'Joining', count: joining.filter((j) => !j.closedAt).length },
          { value: 'leaving', label: 'Leaving', count: leaving.filter((j) => !j.closedAt).length },
          { value: 'training', label: 'Training' },
        ]}
      />
      {tab === 'joining' && (
        <div className="grid gap-5 lg:grid-cols-2">
          {joining.map((j) => (
            <Checklist key={j.id} j={j} />
          ))}
          {joining.length === 0 && <p className="text-[12.5px] text-ink-3">Nobody is joining. Add a person to start a checklist.</p>}
        </div>
      )}
      {tab === 'leaving' && (
        <div className="grid gap-5 lg:grid-cols-2">
          {leaving.map((j) => (
            <Checklist key={j.id} j={j} />
          ))}
          {leaving.length === 0 && <p className="text-[12.5px] text-ink-3">Nobody is leaving. Start a leaving checklist from the person's page.</p>}
        </div>
      )}
      {tab === 'training' && (
        <div className="space-y-5">
          {sessions.map((t) => (
            <Panel key={t.id}>
              <PanelHeader
                title={t.title}
                meta={`${formatDay(t.date)}, ${formatClock(t.start)} at ${t.place} · run by ${personOf(s, t.trainerId)?.name} · ${t.attended.length} of ${t.invited.length} attended`}
                action={t.date >= ctx.today ? <Badge tone="active">Coming up</Badge> : <Badge tone="neutral">Done</Badge>}
              />
              <Rule />
              <div className="flex flex-wrap gap-2 px-4 py-4 sm:px-5">
                {t.invited.map((id) => {
                  const p = personOf(s, id)
                  if (!p) return null
                  const there = t.attended.includes(id)
                  return (
                    <button
                      key={id}
                      disabled={!can.managePeople || t.date > ctx.today}
                      onClick={() => act(s.markAttended(t.id, id, !there), there ? `${p.name} marked as not attended.` : `${p.name} marked as attended.`)}
                      className={`flex items-center gap-2 rounded-full border py-1 pl-1 pr-3 text-[12px] transition-colors ${
                        there ? 'border-good/30 bg-good-soft text-ink' : 'border-line text-ink-3'
                      } disabled:cursor-default`}
                    >
                      <Avatar person={p} size="xs" />
                      {p.name}
                      {there && <Icon name="check" className="h-3 w-3 text-good" strokeWidth={2.4} />}
                    </button>
                  )
                })}
              </div>
            </Panel>
          ))}
        </div>
      )}
    </div>
  )
}
