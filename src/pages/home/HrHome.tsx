import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Panel, PanelHeader } from '../../components/ui/Panel'
import { Button, buttonClasses } from '../../components/ui/Button'
import { Avatar } from '../../components/ui/Avatar'
import { Icon } from '../../components/ui/icons'
import { Notice } from '../../components/ui/Notice'
import { UpcomingPanel } from './Upcoming'
import { useAct } from '../../components/Decisions'
import { Hello } from '../../components/bento/Hello'
import { Bento, Cell } from '../../components/bento/Bento'
import { Spotlight } from '../../components/bento/Spotlight'
import { HourBars } from '../../components/bento/HourBars'
import { Dial, DialCard, RoundAction } from '../../components/bento/Dial'
import { Checklist, Phases } from '../../components/bento/Checklist'
import { WeekCalendar } from '../../components/bento/WeekCalendar'
import { useData } from '../../store/useData'
import { useMe } from '../../store/useAuth'
import { useCtx } from '../../lib/hooks'
import { isAway, personOf } from '../../store/selectors'
import { upcoming } from '../../store/insights'
import { weekEvents } from '../../store/week'
import { audienceIncludes } from '../notices/NoticesPage'
import { addDays, DAYS, DAYS_LONG, formatDate, formatDay, formatRange, formatShort, weekday, weekStart } from '../../domain/dates'
import { OWNER_LABEL } from '../../data/journeys'
import { LEAVE_TYPES } from '../../domain/leave'
import { firstName, greeting } from '../../lib/labels'

/** Chloe's screen: people joining and leaving, probation, papers, notices. */
export function HrHome() {
  const me = useMe()!
  const ctx = useCtx()
  const s = useData()
  const act = useAct()
  const [monday, setMonday] = useState(() => weekStart(ctx.today))
  const u = upcoming(s, ctx)

  const staff = s.people.filter((p) => p.employee && p.status !== 'left' && !p.hidden)
  const joining = staff.filter((p) => p.joinedOn > ctx.today)
  const current = staff.filter((p) => p.joinedOn <= ctx.today)
  const leaving = current.filter((p) => p.leftOn && p.leftOn >= ctx.today)
  const probation = current.filter((p) => !leaving.includes(p) && !p.confirmedOn && p.probationEndsOn)
  const confirmed = current.length - leaving.length - probation.length

  // The joining and leaving checklists, nearest first; one is open in the dark card.
  const open = s.journeys.filter((j) => !j.closedAt).sort((a, b) => a.dueOn.localeCompare(b.dueOn))
  const [chosen, setChosen] = useState<string | null>(null)
  const journey = open.find((j) => j.id === chosen) ?? open[0]
  const jp = journey ? personOf(s, journey.personId) : undefined

  // The latest notice, and how many it reached have read it.
  const latest = [...s.announcements].sort((a, b) => b.postedAt.localeCompare(a.postedAt))
  const notice = latest[0]
  const audience = notice ? current.filter((p) => audienceIncludes(notice.audience, p)) : []
  const readers = notice ? (s.reads[notice.id] ?? []).filter((id) => audience.some((p) => p.id === id)).length : 0

  // Who is away each day of the week ahead.
  const ahead = Array.from({ length: 7 }, (_, i) => addDays(ctx.today, i))
  const awayCounts = ahead.map((d) => current.filter((p) => isAway(s, p.id, d)).length)
  const awayPeople = new Set(ahead.flatMap((d) => current.filter((p) => isAway(s, p.id, d)).map((p) => p.id))).size

  const myLeave = s.leave.filter((l) => l.personId === me.id && l.status === 'pending')
  const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })

  return (
    <div>
      <Hello
        kicker={`${DAYS_LONG[weekday(ctx.today)]}, ${formatDate(ctx.today)}`}
        title={`${greeting(ctx.nowMin)}, ${firstName(me.name)}`}
        aside={
          <Link to="/people?add=1" className={buttonClasses('primary')}>
            <Icon name="userPlus" className="h-4 w-4" />
            Add a person
          </Link>
        }
        splitLabel="The team, by where each person stands"
        split={[
          { label: 'Confirmed', value: confirmed, look: 'ink', unit: 'people' },
          { label: 'On probation', value: probation.length, look: 'honey', unit: 'people' },
          { label: 'Joining', value: joining.length, look: 'hatch', unit: 'people' },
          { label: 'Leaving', value: leaving.length, look: 'outline', unit: 'people' },
        ]}
        figures={[
          { value: current.length, label: 'Team', icon: 'users', to: '/people' },
          { value: u.joiners.length, label: 'Joining soon', icon: 'userPlus', to: '/onboarding' },
          { value: u.probation.length, label: 'Probation to decide', icon: 'shield', onClick: () => scrollTo('probation') },
        ]}
      />

      <Bento className="grid-flow-dense md:grid-cols-2 xl:grid-cols-4">
        <Cell>
          {u.joiners[0] ? (
            <Spotlight
              person={u.joiners[0]}
              label="Joins next"
              caption={`${u.joiners[0].title}, ${u.joiners[0].town ?? 'head office'}`}
              chip={formatShort(u.joiners[0].joinedOn)}
              to={`/people/${u.joiners[0].id}`}
              className="h-full"
            />
          ) : (
            <Spotlight person={me} label="You" chip={me.title} className="h-full" />
          )}
        </Cell>

        <Cell>
          <HourBars
            title="Away, the week ahead"
            to="/leave"
            toLabel="Leave"
            figure={awayPeople}
            figureNote={
              <>
                {awayPeople === 1 ? 'person is' : 'people are'} off
                <br />
                at some point this week
              </>
            }
            bars={ahead.map((d, i) => ({
              key: d,
              label: DAYS[weekday(d)].charAt(0),
              value: awayCounts[i],
              muted: awayCounts[i] === 0,
              detail: `${formatDay(d)} · ${awayCounts[i]} away`,
            }))}
            highlight={0}
            format={(n) => `${n} away`}
            scaleTo={4}
          />
        </Cell>

        <Cell>
          <DialCard
            title="The latest notice"
            to="/notices"
            toLabel="Notices"
            dial={
              <Dial
                fraction={audience.length ? readers / audience.length : 0}
                centre={`${readers}/${audience.length}`}
                caption="have read it"
                label={`${readers} of ${audience.length} people have read the latest notice`}
              />
            }
            foot={notice ? <span className="line-clamp-2">{notice.title}</span> : 'No notices yet.'}
            action={<RoundAction to="/notices" label="Post a notice" icon="megaphone" />}
          />
        </Cell>

        <Cell className="md:col-span-2 xl:relative xl:col-span-1 xl:row-span-2">
          <Panel className="flex h-full flex-col xl:absolute xl:inset-0">
            <PanelHeader title="Joining & leaving" to="/onboarding" toLabel="All checklists" />
            <div className="max-h-[720px] min-h-0 flex-1 space-y-3 overflow-y-auto px-4 pb-4 sm:px-5 xl:max-h-none">
              {open.length === 0 ? (
                <p className="px-1 text-[13px] text-ink-3">No one is joining or leaving right now.</p>
              ) : (
                <>
                  <Phases
                    selected={Math.max(0, open.slice(0, 3).findIndex((j) => j.id === journey?.id))}
                    onSelect={(i) => setChosen(open[i].id)}
                    phases={open.slice(0, 3).map((j) => ({
                      label: `${personOf(s, j.personId)?.name.split(' ')[0]} · ${j.kind === 'joining' ? 'in' : 'out'} ${formatShort(j.dueOn)}`,
                      done: j.tasks.filter((t) => t.doneAt).length,
                      total: j.tasks.length,
                    }))}
                  />
                  {journey && jp && (
                    <Checklist
                      title={`${jp.name.split(' ')[0]}'s ${journey.kind === 'joining' ? 'joining' : 'leaving'} tasks`}
                      items={journey.tasks.map((t) => ({
                        id: t.id,
                        label: t.label,
                        sub: t.doneAt ? `Done ${formatShort(t.doneAt.slice(0, 10))}` : t.owner === 'chloe' ? 'Yours' : undefined,
                        icon: journey.kind === 'joining' ? 'userPlus' : 'userMinus',
                        done: !!t.doneAt,
                        owner: OWNER_LABEL[t.owner].split(' ')[0],
                        onTick: t.owner === 'chloe' ? () => act(s.tickTask(journey.id, t.id), `Ticked "${t.label}".`) : undefined,
                      }))}
                    />
                  )}
                </>
              )}
            </div>
          </Panel>
        </Cell>

        <Cell>
          <Panel id="probation" className="h-full">
            <PanelHeader title="Probation" meta="Three months from the first day." />
            <ul className="px-3 pb-3">
              {u.probation.length === 0 && <li className="px-3 pb-3 text-[13px] text-ink-3">No probation ends in the next month.</li>}
              {u.probation.map((x) => (
                <li key={x.person.id} className="flex items-center gap-3 rounded-[16px] px-2 py-2">
                  <Avatar person={x.person} size="sm" />
                  <div className="min-w-0 flex-1">
                    <Link to={`/people/${x.person.id}`} className="block truncate text-[13.5px] text-ink hover:text-honey-ink">
                      {x.person.name}
                    </Link>
                    <p className={`truncate text-[11.5px] ${x.overdue ? 'text-critical' : 'text-ink-3'}`}>
                      {x.overdue ? `Ended ${formatShort(x.endsOn)}, not confirmed` : `Ends ${formatShort(x.endsOn)}`}
                    </p>
                  </div>
                  <Button size="sm" variant="primary" onClick={() => act(s.savePerson({ ...x.person, confirmedOn: ctx.today }), `Confirmed ${x.person.name}'s job.`)}>
                    Confirm
                  </Button>
                </li>
              ))}
            </ul>
          </Panel>
        </Cell>

        <Cell className="md:col-span-2">
          <Panel className="h-full">
            <PanelHeader title="This week" meta="First days, leave, training, holidays and birthdays." />
            <WeekCalendar
              monday={monday}
              today={ctx.today}
              onWeek={(d) => setMonday(addDays(monday, 7 * d))}
              events={weekEvents(s, ctx, monday, ['joiners', 'training', 'holidays', 'leave', 'probation', 'birthdays'])}
            />
          </Panel>
        </Cell>
      </Bento>

      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <div className="space-y-4">
          {myLeave.length > 0 && (
            <Notice icon="sun">
              {myLeave.map((l) => `Your ${LEAVE_TYPES[l.type].label.toLowerCase()} for ${formatRange(l.from, l.to)} is waiting for Davy.`).join('\n')}
            </Notice>
          )}
          <UpcomingPanel ctx={ctx} show={['papers', 'birthdays', 'holidays']} />
        </div>
        <Panel>
          <PanelHeader title="Notices" to="/notices" toLabel="All notices" />
          <ul className="px-3 pb-3">
            {latest.slice(0, 4).map((a) => (
              <li key={a.id} className="rounded-[16px] px-3 py-2.5">
                <p className="text-[13.5px] text-ink">{a.title}</p>
                <p className="text-[12px] text-ink-3">
                  {personOf(s, a.authorId)?.name}, {formatShort(a.postedAt.slice(0, 10))} · read by {(s.reads[a.id] ?? []).length}
                </p>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </div>
  )
}
