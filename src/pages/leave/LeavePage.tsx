import { useState } from 'react'
import { Link } from 'react-router-dom'
import { PageHeader } from '../../components/ui/PageHeader'
import { Panel, PanelHeader, Rule } from '../../components/ui/Panel'
import { Tabs } from '../../components/ui/Tabs'
import { DataTable } from '../../components/ui/DataTable'
import { Select } from '../../components/ui/Field'
import { Avatar } from '../../components/ui/Avatar'
import { Badge } from '../../components/ui/Badge'
import { LeaveDecision } from '../../components/Decisions'
import { useData } from '../../store/useData'
import { useMe } from '../../store/useAuth'
import { useCtx } from '../../lib/hooks'
import { activePeople, approvedLeaveOn, balancesOf, cellOf, holidayFor, isAway, pendingLeaveOn } from '../../store/selectors'
import { canApprove } from '../../domain/access'
import { LEAVE_TYPES } from '../../domain/leave'
import { addMonths, dayName, formatDay, formatMonth, monthDays, monthOf, yearOf } from '../../domain/dates'
import { HOLIDAYS } from '../../data/holidays'
import { STATE_NAME, TOWNS, TOWN_STATE } from '../../data/stores'
import type { Town } from '../../domain/types'
import { downloadCsv } from '../../lib/csv'

type Tab = 'waiting' | 'calendar' | 'balances'

export function LeavePage() {
  const s = useData()
  const me = useMe()!
  const ctx = useCtx()
  const [tab, setTab] = useState<Tab>('waiting')
  const [month, setMonth] = useState(monthOf(ctx.today))
  const [group, setGroup] = useState('Kuala Lumpur')
  const [year, setYear] = useState(yearOf(ctx.today))
  const pending = s.leave.filter((l) => l.status === 'pending').sort((a, b) => a.from.localeCompare(b.from))
  const decidable = (personId: string) => {
    const p = s.people.find((x) => x.id === personId)!
    return canApprove(me, p, s.people, (id, d) => isAway(s, id, d), ctx.today)
  }
  const people = activePeople(s).filter((p) => p.employee && p.joinedOn <= ctx.today)
  const groupPeople = people.filter((p) => (group === 'Head office' ? !p.town : p.town === group))
  const days = monthDays(month)
  // The month's public holidays in the states with counters, less any HR switched off.
  const monthHolidays = HOLIDAYS.filter((h) => h.date.startsWith(month))
    .map((h) => ({ ...h, states: h.states.filter((st) => !s.settings.holidaysOff.includes(`${st}|${h.date}`)) }))
    .filter((h) => h.states.length > 0)

  return (
    <div className="space-y-5">
      <PageHeader title="Leave" meta="By the Employment Act, with the company's own extras. Public holidays follow the state each person works in." />
      <Tabs
        id="leave"
        value={tab}
        onChange={setTab}
        items={[
          { value: 'waiting', label: 'Waiting', count: pending.length },
          { value: 'calendar', label: 'Calendar' },
          { value: 'balances', label: 'Balances' },
        ]}
      />

      {tab === 'waiting' && (
        <Panel>
          <PanelHeader title="Waiting for a decision" meta="Kelly decides the promoters, the warehouse and Finance; Davy decides Kelly and Chloe, and covers for Kelly when Kelly is away." />
          <Rule />
          <ul className="px-5 sm:px-6">
            {pending.length === 0 && <li className="py-5 text-[12.5px] text-ink-3">Nothing waiting.</li>}
            {pending.map((l) => (
              <LeaveDecision key={l.id} req={l} ctx={ctx} readOnly={!decidable(l.personId)} />
            ))}
          </ul>
        </Panel>
      )}

      {tab === 'calendar' && (
        <Panel>
          <PanelHeader
            title={`Who is off in ${formatMonth(month)}`}
            meta="Approved leave in lavender, leave still waiting striped, public holidays in green."
            action={
              <div className="flex gap-2">
                <Select value={group} onChange={(e) => setGroup(e.target.value)} className="w-[180px]">
                  {[...TOWNS, 'Head office'].map((g) => (
                    <option key={g}>{g}</option>
                  ))}
                </Select>
                <Select value={month} onChange={(e) => setMonth(e.target.value)} className="w-[160px]">
                  {[-2, -1, 0, 1, 2].map((n) => {
                    const m = addMonths(monthOf(ctx.today), n)
                    return (
                      <option key={m} value={m}>
                        {formatMonth(m)}
                      </option>
                    )
                  })}
                </Select>
              </div>
            }
          />
          <Rule />
          <div className="scroll-x px-4 py-4 sm:px-5">
            <table className="min-w-full border-separate border-spacing-[3px]">
              <thead>
                <tr>
                  <th className="sticky left-0 z-10 w-[150px] bg-surface text-left text-[11px] font-medium text-ink-3">Person</th>
                  {days.map((d) => {
                    // Green where the group's own state keeps the day: head office is in Selangor.
                    const ph = monthHolidays.some((h) => h.date === d && h.states.includes(group === 'Head office' ? 'SGR' : TOWN_STATE[group as Town]))
                    return (
                      <th key={d} className={`w-7 rounded-[4px] text-center text-[10px] font-medium ${ph ? 'bg-good-soft text-good' : d === ctx.today ? 'text-honey-ink' : 'text-ink-3'}`}>
                        {dayName(d)[0]}
                        <br />
                        {Number(d.slice(8))}
                      </th>
                    )
                  })}
                </tr>
              </thead>
              <tbody>
                {groupPeople.map((p) => (
                  <tr key={p.id}>
                    <td className="sticky left-0 z-10 truncate bg-surface pr-2 text-[12px] text-ink">
                      <Link to={`/people/${p.id}`} className="hover:text-honey-ink">
                        {p.name}
                      </Link>
                    </td>
                    {days.map((d) => {
                      const ok = approvedLeaveOn(s, p.id, d)
                      const wait = !ok && pendingLeaveOn(s, p.id, d)
                      const hol = holidayFor(s, p.state, d)
                      const cell = cellOf(s, p.id, d)
                      const off = cell.kind === 'rest' || cell.kind === 'off'
                      const l = ok || wait
                      return (
                        <td
                          key={d}
                          title={l ? `${LEAVE_TYPES[l.type].label}${wait ? ' (waiting)' : ''}` : hol ? hol.name : off ? 'Not working' : ''}
                          className={`h-6 w-7 rounded-[4px] text-center text-[9.5px] font-semibold ${
                            ok ? 'bg-info text-white' : wait ? 'hatch text-warn' : hol ? 'bg-good text-white' : off ? 'bg-sunken' : 'bg-surface-2'
                          }`}
                        >
                          {l ? LEAVE_TYPES[l.type].short : hol ? 'PH' : ''}
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-3 text-[11.5px] text-ink-3">AL annual, MC sick, RL replacement, UL unpaid, PH public holiday (green). Grey days are rest days and weekends.</p>
            <div className="mt-5">
              <p className="mb-2 text-[13px] text-ink">Public holidays in {formatMonth(month)}</p>
              {monthHolidays.length === 0 ? (
                <p className="text-[12.5px] text-ink-3">None this month in the six states with Legendary counters.</p>
              ) : (
                <ul className="flex flex-wrap gap-2">
                  {monthHolidays.map((h) => (
                    <li key={h.date + h.name} className="flex items-center gap-2 rounded-full bg-good-soft py-1.5 pl-1.5 pr-3.5 text-[12.5px] text-good">
                      <span className="rounded-full bg-good px-2 py-0.5 text-[11px] font-medium text-white">{formatDay(h.date)}</span>
                      <span className="font-medium">{h.name}</span>
                      <span className="opacity-80">· {h.states.length >= 6 ? 'every state' : h.states.map((st) => STATE_NAME[st]).join(', ')}</span>
                    </li>
                  ))}
                </ul>
              )}
              <p className="mt-2 text-[11.5px] text-ink-3">Holidays follow the state each person works in. HR can switch one off in Settings.</p>
            </div>
          </div>
        </Panel>
      )}

      {tab === 'balances' && (
        <Panel>
          <PanelHeader
            title={`Balances for ${year}`}
            meta="What each person has left. Annual leave carried from last year lapses if not used by 31 March."
            action={
              <div className="flex gap-2">
                <Select value={year} onChange={(e) => setYear(Number(e.target.value))} className="w-[110px]">
                  {[yearOf(ctx.today), yearOf(ctx.today) + 1].map((y) => (
                    <option key={y}>{y}</option>
                  ))}
                </Select>
                <button
                  className="text-[12px] font-medium text-honey-ink"
                  onClick={() =>
                    downloadCsv(
                      `Leave balances ${year}.csv`,
                      ['Name', 'Where', 'Annual for the year', 'Carried in', 'Annual taken', 'Annual left', 'Sick taken', 'Sick left', 'Replacement earned', 'Replacement left'],
                      people.map((p) => {
                        const b = balancesOf(s, p.id, year, ctx.today)
                        const a = b[0]
                        return [p.name, p.town ?? 'Head office', a.entitled, a.carried, a.taken, a.left, b[1].taken, b[1].left, b[3].earned, b[3].left]
                      }),
                    )
                  }
                >
                  CSV
                </button>
              </div>
            }
          />
          <Rule />
          <div className="px-4 py-1 sm:px-5">
            <DataTable
              rows={people}
              rowKey={(p) => p.id}
              dense
              columns={[
                {
                  key: 'n',
                  header: 'Name',
                  render: (p) => (
                    <Link to={`/people/${p.id}`} className="flex items-center gap-2 hover:text-honey-ink">
                      <Avatar person={p} size="xs" /> {p.name}
                    </Link>
                  ),
                },
                { key: 'w', header: 'Where', render: (p) => <span className="text-ink-2">{p.town ?? 'Head office'}</span> },
                ...(['annual', 'sick', 'replacement'] as const).map((t) => ({
                  key: t,
                  header: `${LEAVE_TYPES[t].label} left`,
                  align: 'right' as const,
                  render: (p: (typeof people)[number]) => {
                    const b = balancesOf(s, p.id, year, ctx.today).find((x) => x.type === t)!
                    const of = t === 'replacement' ? b.earned : b.entitled + (t === 'annual' ? b.carried - b.lapsed : 0)
                    return (
                      <span className="readout">
                        {b.left} <span className="text-ink-3">of {of}</span>
                        {b.pending > 0 && <Badge tone="warn" className="ml-1.5">{b.pending} waiting</Badge>}
                      </span>
                    )
                  },
                })),
              ]}
            />
          </div>
        </Panel>
      )}

    </div>
  )
}
