import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Panel, PanelHeader } from '../../components/ui/Panel'
import { Button, buttonClasses } from '../../components/ui/Button'
import { Avatar } from '../../components/ui/Avatar'
import { Icon } from '../../components/ui/icons'
import { Tabs } from '../../components/ui/Tabs'
import { CountersBoard } from '../../components/StoreBoard'
import { ClaimDecision, FixDecision, LeaveDecision, OvertimeDecision } from '../../components/Decisions'
import { FillGap, type Gap } from '../../components/FillGap'
import { Hello } from '../../components/bento/Hello'
import { Bento, Cell } from '../../components/bento/Bento'
import { HourBars } from '../../components/bento/HourBars'
import { Dial, DialCard, RoundAction } from '../../components/bento/Dial'
import { WeekCalendar } from '../../components/bento/WeekCalendar'
import { useData } from '../../store/useData'
import { useMe } from '../../store/useAuth'
import { useCtx } from '../../lib/hooks'
import { boardOf, pendingFor, personOf, townDay } from '../../store/selectors'
import { awayToday } from '../../store/insights'
import { teamToday } from '../../store/today'
import { hoursByDay, hm } from '../../store/hours'
import { weekEvents } from '../../store/week'
import { addDays, DAYS, DAYS_LONG, formatDate, formatDay, weekday, weekStart } from '../../domain/dates'
import { shiftOf, storeById, storesInTown, TOWNS } from '../../data/stores'
import { firstName, greeting } from '../../lib/labels'

/** Kelly's screen: what is uncovered, who is not in, and what waits for Kelly. */
export function OpsHome() {
  const me = useMe()!
  const ctx = useCtx()
  const s = useData()
  const [fill, setFill] = useState<Gap | null>(null)
  const [tab, setTab] = useState<'leave' | 'claims' | 'overtime' | 'fixes'>('leave')
  const [monday, setMonday] = useState(() => weekStart(ctx.today))

  const pending = pendingFor(s, me.id, ctx)
  const team = teamToday(s, ctx, (p) => p.role === 'promoter' || p.role === 'warehouse')
  const boards = boardOf(s, ctx)
  const onShiftNow = boards.flatMap((b) => b.people).filter((p) => p.state !== 'upcoming' && p.state !== 'done')
  const inNow = onShiftNow.filter((p) => p.state === 'in' || p.state === 'late').length
  const away = awayToday(s, ctx)

  // Every uncovered shift from today to a week out, in date order.
  const gaps: (Gap & { short: number; need: number })[] = []
  for (let i = 0; i < 8; i++) {
    const date = addDays(ctx.today, i)
    for (const town of TOWNS) {
      if (storesInTown(town, date).length === 0) continue
      for (const c of townDay(s, town, date).coverage) {
        if (c.short > 0) gaps.push({ town, date, storeId: c.storeId, shift: c.shift, short: c.short, need: c.need })
      }
    }
  }
  const todayGaps = gaps.filter((g) => g.date === ctx.today)
  const first = gaps[0]
  const whoIsAway = (g: Gap) =>
    [...townDay(s, g.town, g.date).cells]
      .filter(([, c]) => c.kind === 'leave' && c.underlying?.storeId === g.storeId && c.underlying.shift === g.shift)
      .map(([id]) => personOf(s, id)?.name)
      .filter(Boolean) as string[]

  const promoters = s.people.filter((p) => p.role === 'promoter' && p.status !== 'left' && p.joinedOn <= ctx.today).map((p) => p.id)
  const dates = Array.from({ length: 7 }, (_, i) => addDays(ctx.today, i - 6))
  const hours = hoursByDay(s, ctx, promoters, dates)
  const past = hours.slice(0, 6).filter((h) => h.people > 0)
  const avg = past.length ? past.reduce((a, h) => a + h.minutes, 0) / past.length : 0
  const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })

  return (
    <div>
      <Hello
        kicker={`${DAYS_LONG[weekday(ctx.today)]}, ${formatDate(ctx.today)}`}
        title={`${greeting(ctx.nowMin)}, ${firstName(me.name)}`}
        aside={
          <Link to="/roster" className={buttonClasses('primary')}>
            <Icon name="calendar" className="h-4 w-4" />
            Open the roster
          </Link>
        }
        splitLabel="The counters and the warehouse, right now"
        split={[
          { label: 'At work now', value: team.atWork.length, look: 'ink', unit: 'people' },
          { label: 'Not in yet', value: team.notIn.length, look: 'hatch', unit: 'people' },
          { label: 'On leave', value: team.onLeave.length, look: 'honey', unit: 'people' },
          { label: 'Not on shift now', value: team.notNow.length, look: 'outline', unit: 'people' },
        ]}
        figures={[
          { value: gaps.length, label: 'Shifts short', icon: 'alert', onClick: () => scrollTo('gaps') },
          { value: pending.leave.length + pending.claims.length, label: 'Requests', icon: 'checkCircle', onClick: () => scrollTo('waiting') },
          {
            value: pending.overtime.length + pending.fixes.length,
            label: 'Clock checks',
            icon: 'clock',
            onClick: () => {
              setTab('overtime')
              scrollTo('waiting')
            },
          },
        ]}
      />

      <Bento className="grid-flow-dense md:grid-cols-2 xl:grid-cols-4">
        <Cell>
          {first ? (
            <article className="relative flex h-full min-h-[290px] flex-col justify-between overflow-hidden rounded-card bg-honey p-5 text-[#1E1B16] shadow-glass">
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full bg-white/55 px-3 py-1 text-[12px] font-medium">{first.date === ctx.today ? 'Needs someone today' : `Needs someone ${formatDay(first.date)}`}</span>
                <span className="readout text-[12.5px] opacity-70">{gaps.length} this week</span>
              </div>
              <div>
                <p className="font-display text-[34px] font-light leading-[1.05] tracking-[-0.03em]">{storeById(first.storeId)?.shortName}</p>
                <p className="mt-1 text-[15px]">
                  {shiftOf(first.storeId, first.shift)?.label} shift · {first.short === first.need ? 'nobody on it' : `${first.short} short`}
                </p>
                <p className="mt-1 text-[12.5px] opacity-70">
                  {whoIsAway(first).length ? `${whoIsAway(first).join(', ')} away.` : first.town === 'Genting Highlands' || first.town === 'Kota Kinabalu' ? 'Too few people in the town for every shift.' : 'Nobody rostered.'}
                </p>
                {gaps.length > 1 && (
                  <ul className="mt-4 space-y-1.5 border-t border-[#1E1B16]/15 pt-3 text-[12.5px]">
                    <li className="opacity-60">After this one</li>
                    {gaps.slice(1, 4).map((g) => (
                      <li key={`${g.date}${g.storeId}${g.shift}`}>
                        <button onClick={() => setFill(g)} className="flex w-full items-center justify-between gap-2 text-left hover:underline">
                          <span className="truncate">
                            {storeById(g.storeId)?.shortName} {shiftOf(g.storeId, g.shift)?.label.toLowerCase()}
                          </span>
                          <span className="shrink-0 opacity-70">{g.date === ctx.today ? 'Today' : formatDay(g.date)}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div className="flex items-center justify-between gap-3 rounded-[20px] bg-white/45 p-2 pl-4 backdrop-blur-md">
                <span className="text-[13px]">From whoever is free that day</span>
                <button onClick={() => setFill(first)} className="rounded-full bg-[#1E1B16] px-4 py-2 text-[13px] font-medium text-white transition-transform hover:scale-[1.03]">
                  Fill it
                </button>
              </div>
            </article>
          ) : (
            <article className="flex h-full min-h-[290px] flex-col justify-end rounded-card bg-honey p-6 text-[#1E1B16] shadow-glass">
              <p className="font-display text-[30px] font-light leading-tight tracking-[-0.03em]">Every shift this week has its people.</p>
              <p className="mt-2 text-[13px] opacity-70">New gaps land here when someone is away.</p>
            </article>
          )}
        </Cell>

        <Cell>
          <HourBars
            title="Hours at the counters"
            to="/attendance"
            toLabel="Attendance"
            figure={`${(avg / 60).toFixed(1)} h`}
            figureNote={
              <>
                A promoter's average day,
                <br />
                the last seven days
              </>
            }
            bars={hours.map((h, i) => ({
              key: h.date,
              label: DAYS[weekday(h.date)].charAt(0),
              value: h.minutes,
              muted: h.people === 0,
              detail: h.people ? `${formatDay(h.date)} · ${hm(h.minutes)} on average · ${h.people} clocked in${i === 6 ? ' so far' : ''}` : `${formatDay(h.date)} · nobody clocked in`,
            }))}
            highlight={6}
            format={hm}
            scaleTo={9 * 60}
          />
        </Cell>

        <Cell>
          <DialCard
            title="At the counters now"
            to="/attendance"
            toLabel="Attendance"
            dial={
              <Dial
                fraction={onShiftNow.length ? inNow / onShiftNow.length : 0}
                centre={onShiftNow.length ? `${inNow}/${onShiftNow.length}` : inNow}
                caption={onShiftNow.length ? 'on shift and clocked in' : 'nobody is on shift right now'}
                label={`${inNow} of ${onShiftNow.length} people on shift are clocked in`}
              />
            }
            foot={
              team.notIn.length
                ? `${team.notIn.length} not in yet: ${team.notIn.slice(0, 2).map((p) => p.name).join(', ')}${team.notIn.length > 2 ? '…' : '.'}`
                : `Everyone on shift is in. ${team.late.length} came in late.`
            }
            action={<RoundAction onClick={() => scrollTo('counters')} label="See every counter" icon="store" />}
          />
        </Cell>

        <Cell className="md:col-span-2 xl:relative xl:col-span-1 xl:row-span-2">
          <Panel dark id="waiting" className="flex h-full flex-col xl:absolute xl:inset-0">
            <PanelHeader
              title="Waiting for you"
              action={<span className="readout font-display text-[30px] font-light leading-none text-ink">{pending.total}</span>}
            />
            <div className="px-5 sm:px-6">
              <Tabs
                id="ops-waiting"
                value={tab}
                onChange={setTab}
                items={[
                  { value: 'leave', label: 'Leave', count: pending.leave.length },
                  { value: 'claims', label: 'Claims', count: pending.claims.length },
                  { value: 'overtime', label: 'Overtime', count: pending.overtime.length },
                  { value: 'fixes', label: 'Clock outs', count: pending.fixes.length },
                ]}
              />
            </div>
            <div className="max-h-[640px] min-h-0 flex-1 overflow-y-auto px-5 pb-3 sm:px-6 xl:max-h-none">
              <ul className="mt-1">
                {tab === 'leave' && pending.leave.map((l) => <LeaveDecision key={l.id} req={l} ctx={ctx} />)}
                {tab === 'claims' && pending.claims.map((c) => <ClaimDecision key={c.id} claim={c} />)}
                {tab === 'overtime' && pending.overtime.map((d) => <OvertimeDecision key={`${d.personId}${d.date}`} day={d} />)}
                {tab === 'fixes' && pending.fixes.map((d) => <FixDecision key={`${d.personId}${d.date}`} day={d} />)}
                {((tab === 'leave' && !pending.leave.length) ||
                  (tab === 'claims' && !pending.claims.length) ||
                  (tab === 'overtime' && !pending.overtime.length) ||
                  (tab === 'fixes' && !pending.fixes.length)) && <li className="py-6 text-[13px] text-ink-3">Nothing waiting here.</li>}
              </ul>
            </div>
          </Panel>
        </Cell>

        <Cell>
          <Panel className="h-full">
            <PanelHeader title="Away today" meta={away.length ? `${away.length} off work.` : 'Nobody is off today.'} to="/leave" toLabel="Leave" />
            <ul className="px-3 pb-3">
              {away.map((a) => (
                <li key={a.person.id}>
                  <Link to={`/people/${a.person.id}`} className="flex items-center gap-3 rounded-[16px] px-2 py-2 transition-colors hover:bg-sunken/60">
                    <Avatar person={a.person} size="sm" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13.5px] text-ink">{a.person.name}</span>
                      <span className="block truncate text-[11.5px] text-ink-3">
                        {a.pending ? 'Reported sick this morning; the MC waits for you' : `${a.leave.type === 'sick' ? 'Sick leave' : 'On leave'}${a.leave.to === ctx.today ? ', back tomorrow' : ` until ${formatDay(a.leave.to)}`}`}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </Panel>
        </Cell>

        <Cell className="md:col-span-2">
          <Panel className="h-full">
            <PanelHeader title="This week at the counters" meta="Shifts still short, leave, holidays and first days." to="/roster" toLabel="Roster" />
            <WeekCalendar
              monday={monday}
              today={ctx.today}
              onWeek={(d) => setMonday(addDays(monday, 7 * d))}
              events={weekEvents(s, ctx, monday, ['gaps', 'holidays', 'joiners', 'leave', 'training'])}
            />
          </Panel>
        </Cell>
      </Bento>

      <div className="mt-4 space-y-4">
        <Panel id="gaps">
          <PanelHeader title="Shifts with too few people" meta="Today and the week ahead. Fill each one from the people free that day." />
          {gaps.length === 0 ? (
            <p className="px-6 pb-6 text-[13px] text-ink-3">Every shift this week has the people it needs.</p>
          ) : (
            <ul className="px-3 pb-3">
              {gaps.map((g) => {
                const sh = shiftOf(g.storeId, g.shift)
                const onLeave = whoIsAway(g)
                return (
                  <li key={`${g.date}${g.storeId}${g.shift}`} className="flex flex-wrap items-center gap-3 rounded-[16px] px-3 py-2.5 transition-colors hover:bg-sunken/60">
                    <span className={`readout w-[96px] shrink-0 text-[12.5px] ${g.date === ctx.today ? 'font-medium text-critical' : 'text-ink-2'}`}>
                      {g.date === ctx.today ? 'Today' : formatDay(g.date)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[13.5px] text-ink">
                        {storeById(g.storeId)?.shortName} {sh?.label.toLowerCase()}
                        <span className="text-ink-3"> · {g.short === g.need ? 'nobody' : `${g.short} short`}</span>
                      </p>
                      <p className="text-[12px] text-ink-3">
                        {onLeave.length ? `${onLeave.join(', ')} on leave.` : g.town === 'Genting Highlands' || g.town === 'Kota Kinabalu' ? 'Too few people in this town for every shift.' : 'Nobody rostered.'}
                      </p>
                    </div>
                    <Button size="sm" variant="secondary" onClick={() => setFill(g)}>
                      Fill
                    </Button>
                  </li>
                )
              })}
            </ul>
          )}
        </Panel>
        <CountersBoard ctx={ctx} />
      </div>
      <FillGap gap={fill} onClose={() => setFill(null)} />
      {todayGaps.length > 0 && <span className="sr-only">{todayGaps.length} shifts short today.</span>}
    </div>
  )
}
