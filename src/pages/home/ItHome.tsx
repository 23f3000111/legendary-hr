import { Link } from 'react-router-dom'
import { PageHeader } from '../../components/ui/PageHeader'
import { StatTile } from '../../components/ui/StatTile'
import { Panel, PanelHeader, Rule } from '../../components/ui/Panel'
import { Button, buttonClasses } from '../../components/ui/Button'
import { Avatar } from '../../components/ui/Avatar'
import { useAct } from '../../components/Decisions'
import { useData } from '../../store/useData'
import { useMe } from '../../store/useAuth'
import { useCtx } from '../../lib/hooks'
import { personOf } from '../../store/selectors'
import { addDays, DAYS_LONG, formatDate, formatStamp, weekday } from '../../domain/dates'
import { firstName, greeting } from '../../lib/labels'

/** Imran's screen: logins to open or close, and what changed. */
export function ItHome() {
  const me = useMe()!
  const ctx = useCtx()
  const s = useData()
  const act = useAct()
  const tasks = s.journeys
    .filter((j) => !j.closedAt)
    .flatMap((j) => j.tasks.filter((t) => t.owner === 'imran' && !t.doneAt).map((t) => ({ j, t })))
  const logins = s.people.filter((p) => p.status !== 'left')
  const today = s.activity.filter((a) => a.category === 'sign-in' && a.at.startsWith(ctx.today))
  const week = s.activity.filter((a) => a.at >= `${addDays(ctx.today, -7)}T00:00` && a.category !== 'sign-in')

  return (
    <div className="space-y-5">
      <PageHeader kicker={DAYS_LONG[weekday(ctx.today)]} title={`${greeting(ctx.nowMin)}, ${firstName(me.name)}`} meta="Logins to set up or close, and everything that changed." />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile tone="emerald" icon="lock" label="Logins" value={logins.length} footnote="people who can sign in" to="/logins" />
        <StatTile tone="teal" icon="fingerprint" label="Signed in today" value={new Set(today.map((a) => a.actorId)).size} footnote="different people" to="/activity" />
        <StatTile tone="sky" icon="list" label="Changes this week" value={week.length} footnote="in the activity log" to="/activity" />
        <StatTile tone="violet" icon="userPlus" label="Login tasks" value={tasks.length} footnote="for joiners and leavers" />
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <Panel>
          <PanelHeader title="Logins to set up or close" meta="From the joining and leaving checklists." />
          <Rule />
          <ul className="divide-y divide-line/70 px-4 sm:px-5">
            {tasks.length === 0 && <li className="py-5 text-[12.5px] text-ink-3">Nothing to do.</li>}
            {tasks.map(({ j, t }) => {
              const p = personOf(s, j.personId)!
              return (
                <li key={`${j.id}${t.id}`} className="flex flex-wrap items-center gap-3 py-3">
                  <Avatar person={p} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-medium text-ink">{t.label}</p>
                    <p className="text-[11.5px] text-ink-3">
                      {p.name} · {j.kind === 'joining' ? `joins ${formatDate(j.dueOn)}` : `leaves ${formatDate(j.dueOn)}`} · username {p.username}
                    </p>
                  </div>
                  <Button size="sm" variant="primary" onClick={() => act(s.tickTask(j.id, t.id), `Ticked "${t.label}".`)}>
                    Done
                  </Button>
                </li>
              )
            })}
          </ul>
        </Panel>
        <Panel>
          <PanelHeader
            title="Latest changes"
            action={
              <Link to="/activity" className={buttonClasses('secondary', 'sm')}>
                The whole log
              </Link>
            }
          />
          <Rule />
          <ul className="divide-y divide-line/70 px-4 sm:px-5">
            {s.activity.slice(0, 10).map((a) => (
              <li key={a.id} className="py-2.5">
                <p className="text-[12.5px] text-ink">
                  <span className="font-medium">{personOf(s, a.actorId)?.name ?? a.actorId}</span> {a.text.charAt(0).toLowerCase() + a.text.slice(1)}
                </p>
                <p className="text-[11px] text-ink-3">{formatStamp(a.at)}</p>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </div>
  )
}
