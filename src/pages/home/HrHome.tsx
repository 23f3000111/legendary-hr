import { Link } from 'react-router-dom'
import { PageHeader } from '../../components/ui/PageHeader'
import { StatTile } from '../../components/ui/StatTile'
import { Panel, PanelHeader, Rule } from '../../components/ui/Panel'
import { Button, buttonClasses } from '../../components/ui/Button'
import { Avatar } from '../../components/ui/Avatar'
import { Badge } from '../../components/ui/Badge'
import { Progress } from '../../components/ui/Progress'
import { Icon } from '../../components/ui/icons'
import { UpcomingPanel } from './Upcoming'
import { useAct } from '../../components/Decisions'
import { useData } from '../../store/useData'
import { useMe } from '../../store/useAuth'
import { useCtx } from '../../lib/hooks'
import { activePeople, personOf } from '../../store/selectors'
import { upcoming } from '../../store/insights'
import { DAYS_LONG, formatDate, formatDay, formatRange, formatShort, weekday } from '../../domain/dates'
import { OWNER_LABEL } from '../../data/journeys'
import { LEAVE_TYPES } from '../../domain/leave'
import { firstName, greeting } from '../../lib/labels'

/** Clara's screen: people joining and leaving, probation, papers, notices. */
export function HrHome() {
  const me = useMe()!
  const ctx = useCtx()
  const s = useData()
  const act = useAct()
  const u = upcoming(s, ctx)
  const staff = activePeople(s).filter((p) => p.employee && p.joinedOn <= ctx.today)
  const open = s.journeys.filter((j) => !j.closedAt)
  const mine = open.flatMap((j) => j.tasks.filter((t) => t.owner === 'clara' && !t.doneAt))
  const myLeave = s.leave.filter((l) => l.personId === me.id && l.status === 'pending')
  const latest = [...s.announcements].sort((a, b) => b.postedAt.localeCompare(a.postedAt)).slice(0, 3)
  const nextSession = [...s.training].filter((t) => t.date >= ctx.today).sort((a, b) => a.date.localeCompare(b.date))[0]

  return (
    <div className="space-y-5">
      <PageHeader
        kicker={DAYS_LONG[weekday(ctx.today)]}
        title={`${greeting(ctx.nowMin)}, ${firstName(me.name)}`}
        meta={`${u.joiners.length} ${u.joiners.length === 1 ? 'person joins' : 'people join'} soon, ${u.probation.length} ${u.probation.length === 1 ? 'probation needs' : 'probations need'} a decision, and ${mine.length} checklist ${mine.length === 1 ? 'task is' : 'tasks are'} yours.`}
        actions={
          <Link to="/people?add=1" className={buttonClasses('primary')}>
            <Icon name="userPlus" className="h-4 w-4" />
            Add a person
          </Link>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile tone="emerald" icon="users" label="On the team" value={staff.length} footnote={`${staff.filter((p) => p.role === 'promoter').length} at the counters`} to="/people" />
        <StatTile tone="teal" icon="userPlus" label="Joining soon" value={u.joiners.length} footnote={u.joiners[0] ? `first on ${formatShort(u.joiners[0].joinedOn)}` : 'nobody yet'} to="/onboarding" />
        <StatTile tone="sky" icon="shield" label="Probation to decide" value={u.probation.length} footnote={u.probation.some((p) => p.overdue) ? 'one is overdue' : 'in the next month'} onClick={() => document.getElementById('probation')?.scrollIntoView({ behavior: 'smooth' })} />
        <StatTile tone="violet" icon="plane" label="Papers running out" value={u.papers.length} footnote="airport passes, 45 days" onClick={() => document.getElementById('coming')?.scrollIntoView({ behavior: 'smooth' })} />
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0 space-y-5">
          <Panel>
            <PanelHeader
              title="Joining and leaving"
              meta="Each checklist names who does what. Yours are marked."
              action={
                <Link to="/onboarding" className={buttonClasses('secondary', 'sm')}>
                  All checklists
                </Link>
              }
            />
            <Rule />
            <div className="space-y-3 px-4 py-4 sm:px-5">
              {open.length === 0 && <p className="text-[12.5px] text-ink-3">No one is joining or leaving right now.</p>}
              {open.map((j) => {
                const p = personOf(s, j.personId)!
                const done = j.tasks.filter((t) => t.doneAt).length
                const next = j.tasks.filter((t) => !t.doneAt).slice(0, 3)
                return (
                  <div key={j.id} className="rounded-xl border border-line p-3.5">
                    <div className="flex flex-wrap items-center gap-3">
                      <Avatar person={p} />
                      <div className="min-w-0 flex-1">
                        <p className="text-[13.5px] font-medium text-ink">{p.name}</p>
                        <p className="text-[11.5px] text-ink-3">
                          {j.kind === 'joining' ? `Joins ${formatDate(j.dueOn)}` : `Last day ${formatDate(j.dueOn)}`} · {p.title}
                          {p.town ? `, ${p.town}` : ''}
                          {p.invented ? ' · invented for the demo' : ''}
                        </p>
                      </div>
                      <span className="readout text-[12px] text-ink-2">
                        {done} of {j.tasks.length}
                      </span>
                    </div>
                    <Progress value={done} max={j.tasks.length} className="mt-3" />
                    <ul className="mt-3 space-y-1.5">
                      {next.map((t) => (
                        <li key={t.id} className="flex items-center justify-between gap-3 text-[12.5px]">
                          <span className="flex items-center gap-2 text-ink-2">
                            <span className="h-3.5 w-3.5 rounded border border-line-strong" />
                            {t.label}
                          </span>
                          {t.owner === 'clara' ? (
                            <Button size="sm" variant="secondary" onClick={() => act(s.tickTask(j.id, t.id), `Ticked "${t.label}".`)}>
                              Done
                            </Button>
                          ) : (
                            <Badge tone="neutral">{OWNER_LABEL[t.owner]}</Badge>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                )
              })}
            </div>
          </Panel>

          <Panel id="probation">
            <PanelHeader title="Probation" meta="Three months from the first day. Confirm the job, or open the person to extend." />
            <Rule />
            <ul className="divide-y divide-line/70 px-4 sm:px-5">
              {u.probation.length === 0 && <li className="py-5 text-[12.5px] text-ink-3">No probation ends in the next month.</li>}
              {u.probation.map((x) => (
                <li key={x.person.id} className="flex flex-wrap items-center gap-3 py-3">
                  <Avatar person={x.person} size="sm" />
                  <div className="min-w-0 flex-1">
                    <Link to={`/people/${x.person.id}`} className="text-[13px] font-medium text-ink hover:text-primary">
                      {x.person.name}
                    </Link>
                    <p className={`text-[11.5px] ${x.overdue ? 'text-critical' : 'text-ink-3'}`}>
                      {x.overdue ? `Ended ${formatDay(x.endsOn)} and not confirmed yet` : `Ends ${formatDay(x.endsOn)}`} · joined {formatDate(x.person.joinedOn)}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="primary"
                    icon="check"
                    onClick={() => act(s.savePerson({ ...x.person, confirmedOn: ctx.today }), `Confirmed ${x.person.name}'s job.`)}
                  >
                    Confirm the job
                  </Button>
                </li>
              ))}
            </ul>
          </Panel>
        </div>

        <div className="min-w-0 space-y-5">
          {myLeave.length > 0 && (
            <Panel>
              <PanelHeader title="Your requests" />
              <Rule />
              <ul className="px-4 py-3 text-[12.5px] text-ink-2 sm:px-5">
                {myLeave.map((l) => (
                  <li key={l.id}>
                    Your {LEAVE_TYPES[l.type].label.toLowerCase()} for {formatRange(l.from, l.to)} is waiting for Daniel.
                  </li>
                ))}
              </ul>
            </Panel>
          )}
          <Panel>
            <PanelHeader
              title="Notices"
              action={
                <Link to="/notices" className={buttonClasses('secondary', 'sm')}>
                  Post a notice
                </Link>
              }
            />
            <Rule />
            <ul className="divide-y divide-line/70 px-4 sm:px-5">
              {latest.map((a) => (
                <li key={a.id} className="py-2.5">
                  <p className="text-[12.5px] font-medium text-ink">{a.title}</p>
                  <p className="text-[11.5px] text-ink-3">
                    {personOf(s, a.authorId)?.name}, {formatShort(a.postedAt.slice(0, 10))} · read by {(s.reads[a.id] ?? []).length}
                  </p>
                </li>
              ))}
            </ul>
          </Panel>
          {nextSession && (
            <Panel>
              <PanelHeader title="Next training" />
              <Rule />
              <div className="px-4 py-3 sm:px-5">
                <p className="text-[13px] font-medium text-ink">{nextSession.title}</p>
                <p className="text-[11.5px] text-ink-3">
                  {formatDay(nextSession.date)}, {nextSession.place} · {nextSession.invited.length} invited
                </p>
              </div>
            </Panel>
          )}
          <div id="coming">
            <UpcomingPanel ctx={ctx} show={['papers', 'birthdays', 'holidays']} />
          </div>
        </div>
      </div>
    </div>
  )
}
