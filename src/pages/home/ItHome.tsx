import { Link } from 'react-router-dom'
import { Panel, PanelHeader } from '../../components/ui/Panel'
import { Avatar } from '../../components/ui/Avatar'
import { useAct } from '../../components/Decisions'
import { Hello } from '../../components/bento/Hello'
import { Bento, Cell } from '../../components/bento/Bento'
import { Messages } from '../../components/bento/Messages'
import { HourBars } from '../../components/bento/HourBars'
import { Dial, DialCard, RoundAction } from '../../components/bento/Dial'
import { Checklist } from '../../components/bento/Checklist'
import { useData } from '../../store/useData'
import { useMe } from '../../store/useAuth'
import { useCtx } from '../../lib/hooks'
import { personOf } from '../../store/selectors'
import { addDays, DAYS, DAYS_LONG, formatDate, formatDay, formatShort, formatStamp, weekday } from '../../domain/dates'
import { firstName, greeting } from '../../lib/labels'

/** Imran's screen: logins to open or close, and what changed. */
export function ItHome() {
  const me = useMe()!
  const ctx = useCtx()
  const s = useData()
  const act = useAct()
  const open = s.journeys.filter((j) => !j.closedAt).sort((a, b) => a.dueOn.localeCompare(b.dueOn))
  const tasks = open.flatMap((j) => j.tasks.filter((t) => t.owner === 'imran').map((t) => ({ j, t })))
  const logins = s.people.filter((p) => p.status !== 'left')
  const signIns = s.activity.filter((a) => a.category === 'sign-in')
  const on = (date: string) => new Set(signIns.filter((a) => a.at.startsWith(date)).map((a) => a.actorId))
  const today = on(ctx.today)
  const weekAgo = addDays(ctx.today, -6)
  const thisWeek = new Set(signIns.filter((a) => a.at.slice(0, 10) >= weekAgo).map((a) => a.actorId))
  const joining = logins.filter((p) => p.joinedOn > ctx.today)
  const week = s.activity.filter((a) => a.at >= `${addDays(ctx.today, -7)}T00:00` && a.category !== 'sign-in')
  const dates = Array.from({ length: 7 }, (_, i) => addDays(ctx.today, i - 6))
  const daily = dates.map((d) => on(d).size)
  joining.sort((a, b) => a.joinedOn.localeCompare(b.joinedOn))

  const inToday = logins.filter((p) => today.has(p.id) && !joining.includes(p)).length
  const inWeek = logins.filter((p) => !today.has(p.id) && thisWeek.has(p.id) && !joining.includes(p)).length
  const notInWeek = logins.length - inToday - inWeek - joining.length

  return (
    <div>
      <Hello
        kicker={`${DAYS_LONG[weekday(ctx.today)]}, ${formatDate(ctx.today)}`}
        title={`${greeting(ctx.nowMin)}, ${firstName(me.name)}`}
        splitLabel="Everyone with a login, by when they last signed in"
        split={[
          { label: 'Signed in today', value: inToday, look: 'ink', unit: 'people' },
          { label: 'Earlier this week', value: inWeek, look: 'honey', unit: 'people' },
          { label: 'Not this week', value: notInWeek, look: 'outline', unit: 'people' },
          { label: 'Starting soon', value: joining.length, look: 'hatch', unit: 'people' },
        ]}
        figures={[
          { value: logins.length, label: 'Logins', icon: 'lock', to: '/logins' },
          { value: week.length, label: 'Changes this week', icon: 'list', to: '/activity' },
          { value: tasks.filter(({ t }) => !t.doneAt).length, label: 'Login tasks', icon: 'userPlus' },
        ]}
      />

      <Bento className="grid-flow-dense md:grid-cols-2 xl:grid-cols-3">

        <Cell>
          <HourBars
            title="Sign-ins"
            to="/activity"
            toLabel="Activity"
            figure={thisWeek.size}
            figureNote={
              <>
                different people
                <br />
                in the last seven days
              </>
            }
            bars={dates.map((d, i) => ({ key: d, label: DAYS[weekday(d)].charAt(0), value: daily[i], muted: daily[i] === 0, detail: `${formatDay(d)} · ${daily[i]} signed in` }))}
            highlight={6}
            format={(n) => `${n} in`}
          />
        </Cell>

        <Cell>
          <DialCard
            title="Signed in today"
            to="/logins"
            toLabel="Logins"
            dial={<Dial fraction={logins.length ? today.size / logins.length : 0} centre={`${today.size}/${logins.length}`} caption="people with a login" label={`${today.size} of ${logins.length} people signed in today`} />}
            foot={joining.length ? `${joining.length} starting soon will need a login before their first day.` : 'Nobody is waiting for a login.'}
            action={<RoundAction to="/logins" label="Logins" icon="lock" />}
          />
        </Cell>

        <Cell className="md:col-span-2 xl:relative xl:col-span-1 xl:row-span-2">
          <Panel className="flex h-full flex-col xl:absolute xl:inset-0">
            <PanelHeader title="Logins to set up or close" meta="From the joining and leaving checklists." to="/onboarding" toLabel="Checklists" />
            <div className="max-h-[640px] min-h-0 flex-1 overflow-y-auto px-4 pb-4 sm:px-5 xl:max-h-none">
              <Checklist
                title="Your tasks"
                empty="Nothing to set up or close."
                items={tasks.map(({ j, t }) => {
                  const p = personOf(s, j.personId)
                  return {
                    id: `${j.id}${t.id}`,
                    label: t.label,
                    sub: `${p?.name} · ${j.kind === 'joining' ? 'joins' : 'leaves'} ${formatShort(j.dueOn)}`,
                    icon: j.kind === 'joining' ? 'userPlus' : 'userMinus',
                    done: !!t.doneAt,
                    onTick: () => act(s.tickTask(j.id, t.id), `Ticked "${t.label}".`),
                  }
                })}
              />
            </div>
          </Panel>
        </Cell>

        <Cell className="md:col-span-2 xl:col-span-2">
          <Panel className="h-full">
            <PanelHeader title="Latest changes" to="/activity" toLabel="The whole log" />
            <ul className="grid gap-x-6 px-3 pb-3 md:grid-cols-2">
              {s.activity.slice(0, 10).map((a) => {
                const actor = personOf(s, a.actorId)
                return (
                  <li key={a.id} className="flex items-start gap-3 rounded-[16px] px-2 py-2">
                    {actor ? <Avatar person={actor} size="sm" /> : <span className="h-7 w-7" />}
                    <span className="min-w-0">
                      <span className="block text-[13px] leading-snug text-ink">
                        <Link to={`/people/${a.actorId}`} className="font-medium hover:text-honey-ink">
                          {actor?.name ?? a.actorId}
                        </Link>{' '}
                        {a.text.charAt(0).toLowerCase() + a.text.slice(1)}
                      </span>
                      <span className="block text-[11.5px] text-ink-3">{formatStamp(a.at)}</span>
                    </span>
                  </li>
                )
              })}
            </ul>
          </Panel>
        </Cell>
      </Bento>

      <div className="mt-4">
        <Messages
          items={joining.map((p) => ({
            key: p.id,
            icon: 'userPlus' as const,
            person: p,
            title: `${p.name} starts ${formatShort(p.joinedOn)}: a login to open`,
            body: `${p.title}${p.town ? `, ${p.town}` : ''}. Username ${p.username}.`,
            to: `/people/${p.id}`,
          }))}
          meta="Who joins next and needs a login."
        />
      </div>
    </div>
  )
}
