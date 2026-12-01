import { useState } from 'react'
import { PageHeader } from '../../components/ui/PageHeader'
import { Panel, PanelHeader, Rule } from '../../components/ui/Panel'
import { Tabs } from '../../components/ui/Tabs'
import { Badge } from '../../components/ui/Badge'
import { Notice } from '../../components/ui/Notice'
import { Select } from '../../components/ui/Field'
import { Icon } from '../../components/ui/icons'
import { useAct } from '../../components/Decisions'
import { useData } from '../../store/useData'
import { useCan } from '../../store/useAuth'
import { useCtx } from '../../lib/hooks'
import { HOLIDAYS, holidayKey } from '../../data/holidays'
import { HQ, OFFICE_HOURS, STATES, STATE_NAME, STORES, WAREHOUSE_HOURS } from '../../data/stores'
import { LEAVE_ORDER, LEAVE_TYPES } from '../../domain/leave'
import { can as capabilityOf } from '../../domain/access'
import { formatClock, formatDay, yearOf } from '../../domain/dates'
import { ROLE_LABEL } from '../../data/people'
import { needKey } from '../../domain/roster'
import type { Role, StateCode } from '../../domain/types'

type Tab = 'company' | 'stores' | 'leave' | 'holidays' | 'access'

export function SettingsPage() {
  const s = useData()
  const can = useCan()
  const ctx = useCtx()
  const act = useAct()
  const [tab, setTab] = useState<Tab>('company')
  const [state, setState] = useState<StateCode>('KUL')
  const editable = can.manageSettings && can.canEdit

  return (
    <div className="space-y-5">
      <PageHeader title="Settings" meta={editable ? 'The rules the system works by. Each change goes in the activity log.' : 'The rules the system works by. Daniel, Clara and Ian can change them.'} />
      <Tabs
        id="settings"
        value={tab}
        onChange={setTab}
        items={[
          { value: 'company', label: 'Company and pay' },
          { value: 'stores', label: 'Counters and shifts' },
          { value: 'leave', label: 'Leave' },
          { value: 'holidays', label: 'Public holidays' },
          { value: 'access', label: 'Who sees what' },
        ]}
      />

      {tab === 'company' && (
        <div className="grid gap-5 lg:grid-cols-2">
          <Panel>
            <PanelHeader title="The company" />
            <Rule />
            <dl className="space-y-3 px-4 py-4 text-[12.5px] sm:px-5">
              {[
                ['Name', HQ.company],
                ['Head office', HQ.address],
                ['Office hours', `${formatClock(OFFICE_HOURS.start)} to ${formatClock(OFFICE_HOURS.end)}, Monday to Friday`],
                ['Warehouse hours', `${formatClock(WAREHOUSE_HOURS.start)} to ${formatClock(WAREHOUSE_HOURS.end)}, Monday to Friday`],
                ['Employer EPF, SOCSO and tax numbers', 'To be entered when the system goes live'],
              ].map(([k, v]) => (
                <div key={k}>
                  <dt className="text-ink-3">{k}</dt>
                  <dd className="text-ink">{v}</dd>
                </div>
              ))}
            </dl>
          </Panel>
          <Panel>
            <PanelHeader title="How pay is worked out" />
            <Rule />
            <ul className="space-y-2 px-4 py-4 text-[12.5px] leading-relaxed text-ink-2 sm:px-5">
              <li>Paid on the 7th of the next month. Overtime and claims are paid a month behind.</li>
              <li>EPF: 11% from the employee; 13% from the company up to RM 5,000, 12% above. At 60 and over, 0% and 4%.</li>
              <li>SOCSO and EIS on wages up to RM 6,000, by PERKESO's bands.</li>
              <li>PCB by LHDN's monthly formula, with each person's year to date.</li>
              <li>HRDF levy: 1% from the company.</li>
              <li>Overtime for basic pay up to RM 4,000: 1.5 times on a working day, 2 on a rest day, 3 on a public holiday.</li>
              <li>Unpaid leave: basic pay divided by 26 for each day.</li>
              <li>Mileage claims: RM 0.60 a kilometre.</li>
            </ul>
          </Panel>
        </div>
      )}

      {tab === 'stores' && (
        <Panel>
          <PanelHeader title="Counters and shifts" meta="Every shift spans 8.5 hours with an hour's break. Change how many people a shift needs; the roster and its gaps follow." />
          <Rule />
          <div className="scroll-x px-4 py-2 sm:px-5">
            <table className="w-full min-w-[720px] text-[12.5px]">
              <thead>
                <tr className="border-b border-line text-left text-ink-3">
                  <th className="py-2 font-medium">Counter</th>
                  <th className="py-2 font-medium">Town</th>
                  <th className="py-2 font-medium">Opening hours</th>
                  <th className="py-2 font-medium">Shifts and people needed</th>
                </tr>
              </thead>
              <tbody>
                {STORES.map((st) => (
                  <tr key={st.id} className="border-b border-line/60 align-top last:border-0">
                    <td className="py-2.5 pr-3">
                      <span className="font-medium text-ink">{st.shortName}</span>
                      {st.status === 'coming' && <Badge tone="active" className="ml-2">Opening soon</Badge>}
                    </td>
                    <td className="py-2.5 pr-3 text-ink-2">
                      {st.town}, {STATE_NAME[st.state]}
                    </td>
                    <td className="py-2.5 pr-3 text-ink-2">
                      {st.hours.join(' · ')}
                      {st.hoursToConfirm && <Badge tone="warn" className="ml-2">To confirm</Badge>}
                    </td>
                    <td className="space-y-1.5 py-2.5">
                      {st.shifts.map((sh) => {
                        const key = needKey(st.id, sh.code)
                        const need = s.settings.needs[key] ?? sh.need
                        return (
                          <div key={sh.code} className="flex items-center gap-2">
                            <span className="w-[200px] text-ink-2">
                              {sh.label}, {formatClock(sh.start)} to {formatClock(sh.end)}
                            </span>
                            {editable ? (
                              <Select
                                value={need}
                                onChange={(e) =>
                                  act(s.saveSettings({ needs: { ...s.settings.needs, [key]: Number(e.target.value) } }, `${st.shortName} ${sh.label} needs ${e.target.value}`), `${st.shortName} ${sh.label} now needs ${e.target.value}.`)
                                }
                                className="h-8 w-[90px] text-[12.5px]"
                              >
                                {[0, 1, 2, 3].map((n) => (
                                  <option key={n} value={n}>
                                    {n} {n === 1 ? 'person' : 'people'}
                                  </option>
                                ))}
                              </Select>
                            ) : (
                              <span className="readout text-ink">{need}</span>
                            )}
                          </div>
                        )
                      })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}

      {tab === 'leave' && (
        <div className="space-y-5">
          <Panel>
            <PanelHeader title="Kinds of leave" meta="The Employment Act's minimums, with the company's own extras marked." />
            <Rule />
            <ul className="divide-y divide-line/70 px-4 sm:px-5">
              {LEAVE_ORDER.map((t) => (
                <li key={t} className="flex flex-wrap items-start justify-between gap-3 py-2.5 text-[12.5px]">
                  <span className="font-medium text-ink">{LEAVE_TYPES[t].label}</span>
                  <span className="max-w-xl text-right text-ink-2">{LEAVE_TYPES[t].note}</span>
                </li>
              ))}
            </ul>
          </Panel>
          <Panel>
            <PanelHeader title="Carrying annual leave over" />
            <Rule />
            <div className="flex flex-wrap items-center gap-3 px-4 py-4 text-[12.5px] text-ink-2 sm:px-5">
              Up to
              {editable ? (
                <Select
                  value={s.settings.carryMax}
                  onChange={(e) => act(s.saveSettings({ carryMax: Number(e.target.value) }, `carry over up to ${e.target.value} days`), `Up to ${e.target.value} days carry over now.`)}
                  className="h-8 w-[80px]"
                >
                  {[0, 3, 5, 7, 10].map((n) => (
                    <option key={n}>{n}</option>
                  ))}
                </Select>
              ) : (
                <b className="text-ink">{s.settings.carryMax}</b>
              )}
              days carry into the next year, and must be used by 31 March.
            </div>
          </Panel>
        </div>
      )}

      {tab === 'holidays' && (
        <Panel>
          <PanelHeader
            title={`Public holidays in ${STATE_NAME[state]}`}
            meta="Switch off any holiday the company does not observe in this state. Leave counts and rosters follow."
            action={
              <Select value={state} onChange={(e) => setState(e.target.value as StateCode)} className="w-[170px]">
                {STATES.map((st) => (
                  <option key={st} value={st}>
                    {STATE_NAME[st]}
                  </option>
                ))}
              </Select>
            }
          />
          <Rule />
          <Notice icon="info" className="mx-4 mt-3 sm:mx-5">
            From the gazetted lists published for 2026 and 2027. Replacement days for 2027 holidays that fall on a Sunday were not out yet: check the gazette.
          </Notice>
          <ul className="divide-y divide-line/70 px-4 py-1 sm:px-5">
            {HOLIDAYS.filter((h) => h.states.includes(state) && yearOf(h.date) >= yearOf(ctx.today)).map((h) => {
              const key = holidayKey(state, h.date)
              const off = s.settings.holidaysOff.includes(key)
              return (
                <li key={h.date + h.name} className={`flex items-center justify-between gap-3 py-2.5 text-[12.5px] ${h.date < ctx.today ? 'opacity-60' : ''}`}>
                  <span>
                    <span className="block font-medium text-ink">{h.name}</span>
                    <span className="block text-[11.5px] text-ink-3">{formatDay(h.date)} {h.date.slice(0, 4)}</span>
                  </span>
                  {editable ? (
                    <button
                      role="switch"
                      aria-checked={!off}
                      onClick={() =>
                        act(
                          s.saveSettings(
                            { holidaysOff: off ? s.settings.holidaysOff.filter((k) => k !== key) : [...s.settings.holidaysOff, key] },
                            `${h.name} ${off ? 'observed' : 'not observed'} in ${STATE_NAME[state]}`,
                          ),
                          `${h.name} is ${off ? 'observed again' : 'no longer observed'} in ${STATE_NAME[state]}.`,
                        )
                      }
                      className={`relative h-6 w-11 rounded-full transition-colors ${off ? 'bg-line-strong' : 'bg-good'}`}
                    >
                      <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${off ? 'left-0.5' : 'left-[22px]'}`} />
                    </button>
                  ) : (
                    <Badge tone={off ? 'neutral' : 'good'}>{off ? 'Not observed' : 'Observed'}</Badge>
                  )}
                </li>
              )
            })}
          </ul>
        </Panel>
      )}

      {tab === 'access' && (
        <Panel>
          <PanelHeader title="Who sees and does what" meta="From the client's hierarchy chart. Pay is seen only by the person, Finance, Clara, Daniel and Victor." />
          <Rule />
          <div className="scroll-x px-4 py-2 sm:px-5">
            <table className="w-full min-w-[760px] text-[12px]">
              <thead>
                <tr className="border-b border-line text-left text-ink-3">
                  <th className="py-2 font-medium">Role</th>
                  {['Sees everyone', 'Sees pay', 'Changes things', 'People', 'Roster', 'Approves', 'Runs pay', 'Approves pay', 'Activity log'].map((h) => (
                    <th key={h} className="py-2 text-center font-medium">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {(['director', 'md', 'pa', 'ops', 'finance', 'warehouse', 'promoter', 'it'] as Role[]).map((r) => {
                  const c = capabilityOf(r)
                  return (
                    <tr key={r} className="border-b border-line/60 last:border-0">
                      <td className="py-2 text-ink">{ROLE_LABEL[r]}</td>
                      {[c.viewAll, c.seePay, c.canEdit, c.managePeople, c.manageRoster, c.approve, c.runPayroll, c.approvePayroll, c.viewActivity].map((v, i) => (
                        <td key={i} className="py-2 text-center">
                          {v ? <Icon name="check" className="mx-auto h-4 w-4 text-good" strokeWidth={2.2} /> : <span className="text-ink-3">·</span>}
                        </td>
                      ))}
                    </tr>
                  )
                })}
              </tbody>
            </table>
            <p className="mt-3 text-[11.5px] text-ink-3">Everyone sees and changes their own: their clock, leave, claims and payslips.</p>
          </div>
        </Panel>
      )}
    </div>
  )
}
