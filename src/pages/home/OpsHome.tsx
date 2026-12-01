import { useState } from 'react'
import { Link } from 'react-router-dom'
import { PageHeader } from '../../components/ui/PageHeader'
import { StatTile } from '../../components/ui/StatTile'
import { Panel, PanelHeader, Rule } from '../../components/ui/Panel'
import { Button, buttonClasses } from '../../components/ui/Button'
import { Icon } from '../../components/ui/icons'
import { Tabs } from '../../components/ui/Tabs'
import { CountersBoard } from '../../components/StoreBoard'
import { ClaimDecision, FixDecision, LeaveDecision, OvertimeDecision } from '../../components/Decisions'
import { FillGap, type Gap } from '../../components/FillGap'
import { UpcomingPanel } from './Upcoming'
import { useData } from '../../store/useData'
import { useMe } from '../../store/useAuth'
import { useCtx } from '../../lib/hooks'
import { boardOf, pendingFor, personOf, townDay } from '../../store/selectors'
import { awayToday } from '../../store/insights'
import { addDays, DAYS_LONG, formatDay, weekday } from '../../domain/dates'
import { shiftOf, storeById, storesInTown, TOWNS } from '../../data/stores'
import { firstName, greeting } from '../../lib/labels'

/** Kelly's screen: what is uncovered, who is not in, and what waits for Kelly. */
export function OpsHome() {
  const me = useMe()!
  const ctx = useCtx()
  const s = useData()
  const [fill, setFill] = useState<Gap | null>(null)
  const [tab, setTab] = useState<'leave' | 'claims' | 'overtime' | 'fixes'>('leave')

  const pending = pendingFor(s, me.id, ctx)
  const boards = boardOf(s, ctx)
  const shiftNow = boards.flatMap((b) => b.people).filter((p) => p.state !== 'upcoming' && p.state !== 'done')
  const inNow = shiftNow.filter((p) => p.state === 'in' || p.state === 'late').length
  const notIn = shiftNow.filter((p) => p.state === 'not-in')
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

  return (
    <div className="space-y-5">
      <PageHeader
        kicker={DAYS_LONG[weekday(ctx.today)]}
        title={`${greeting(ctx.nowMin)}, ${firstName(me.name)}`}
        meta={`${todayGaps.length === 0 ? 'Every counter is covered today.' : `${todayGaps.length} ${todayGaps.length === 1 ? 'shift needs' : 'shifts need'} someone today.`} ${pending.total} ${pending.total === 1 ? 'request is' : 'requests are'} waiting for you.`}
        actions={
          <Link to="/roster" className={buttonClasses('primary')}>
            <Icon name="calendar" className="h-4 w-4" />
            Open the roster
          </Link>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile tone="emerald" icon="users" label="At work now" value={inNow} suffix={`of ${shiftNow.length}`} footnote={notIn.length ? `${notIn.length} not clocked in` : 'everyone on shift is in'} onClick={() => document.getElementById('counters')?.scrollIntoView({ behavior: 'smooth' })} />
        <StatTile tone="teal" icon="alert" label="Shifts short" value={gaps.length} footnote={`${todayGaps.length} today, the rest this week`} onClick={() => document.getElementById('gaps')?.scrollIntoView({ behavior: 'smooth' })} />
        <StatTile tone="sky" icon="checkCircle" label="Waiting for you" value={pending.leave.length + pending.claims.length} footnote="leave and claims" onClick={() => document.getElementById('waiting')?.scrollIntoView({ behavior: 'smooth' })} />
        <StatTile tone="violet" icon="clock" label="Overtime to decide" value={pending.overtime.length} footnote={`${pending.fixes.length} missing clock outs too`} onClick={() => { setTab('overtime'); document.getElementById('waiting')?.scrollIntoView({ behavior: 'smooth' }) }} />
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_400px]">
        <div className="min-w-0 space-y-5">
          <Panel id="gaps">
            <PanelHeader title="Shifts with too few people" meta="Today and the week ahead. Fill each one from the people free that day." />
            <Rule />
            {gaps.length === 0 ? (
              <p className="px-5 py-6 text-[12.5px] text-ink-3">Every shift this week has the people it needs.</p>
            ) : (
              <ul className="divide-y divide-line/70 px-4 sm:px-5">
                {gaps.map((g) => {
                  const sh = shiftOf(g.storeId, g.shift)
                  const onLeave = [...townDay(s, g.town, g.date).cells]
                    .filter(([, c]) => c.kind === 'leave' && c.underlying?.storeId === g.storeId && c.underlying.shift === g.shift)
                    .map(([id]) => personOf(s, id)?.name)
                  return (
                    <li key={`${g.date}${g.storeId}${g.shift}`} className="flex flex-wrap items-center gap-3 py-2.5">
                      <span className={`readout w-[92px] shrink-0 text-[12px] ${g.date === ctx.today ? 'font-semibold text-critical' : 'text-ink-2'}`}>
                        {g.date === ctx.today ? 'Today' : formatDay(g.date)}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-[13px] font-medium text-ink">
                          {storeById(g.storeId)?.shortName} {sh?.label}
                          <span className="font-normal text-ink-3"> · {g.short === g.need ? 'nobody' : `${g.short} short`}</span>
                        </p>
                        <p className="text-[11.5px] text-ink-3">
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

        <div className="min-w-0 space-y-5">
          <Panel id="waiting">
            <PanelHeader title="Waiting for you" />
            <div className="px-4 sm:px-5">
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
              <ul>
                {tab === 'leave' && pending.leave.map((l) => <LeaveDecision key={l.id} req={l} ctx={ctx} />)}
                {tab === 'claims' && pending.claims.map((c) => <ClaimDecision key={c.id} claim={c} />)}
                {tab === 'overtime' && pending.overtime.map((d) => <OvertimeDecision key={`${d.personId}${d.date}`} day={d} />)}
                {tab === 'fixes' && pending.fixes.map((d) => <FixDecision key={`${d.personId}${d.date}`} day={d} />)}
                {((tab === 'leave' && !pending.leave.length) ||
                  (tab === 'claims' && !pending.claims.length) ||
                  (tab === 'overtime' && !pending.overtime.length) ||
                  (tab === 'fixes' && !pending.fixes.length)) && <li className="py-5 text-[12.5px] text-ink-3">Nothing waiting here.</li>}
              </ul>
            </div>
          </Panel>

          <Panel>
            <PanelHeader title="Away today" meta={away.length ? `${away.length} off work.` : 'Nobody is off today.'} />
            <Rule />
            <ul className="divide-y divide-line/70 px-4 sm:px-5">
              {away.map((a) => (
                <li key={a.person.id} className="flex items-center justify-between gap-2 py-2.5 text-[12.5px]">
                  <Link to={`/people/${a.person.id}`} className="font-medium text-ink hover:text-primary">
                    {a.person.name}
                  </Link>
                  <span className="text-ink-3">
                    {a.pending ? 'Reported sick this morning; the MC is waiting for you' : `${a.leave.type === 'sick' ? 'Sick leave' : 'On leave'}${a.leave.to === ctx.today ? ', back tomorrow' : ` until ${formatDay(a.leave.to)}`}`}
                  </span>
                </li>
              ))}
            </ul>
          </Panel>

          <UpcomingPanel ctx={ctx} show={['papers', 'joiners', 'holidays']} />
        </div>
      </div>
      <FillGap gap={fill} onClose={() => setFill(null)} />
    </div>
  )
}
