import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { PageHeader } from '../../components/ui/PageHeader'
import { Panel, PanelHeader, Rule } from '../../components/ui/Panel'
import { Tabs } from '../../components/ui/Tabs'
import { DataTable } from '../../components/ui/DataTable'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Select } from '../../components/ui/Field'
import { Notice } from '../../components/ui/Notice'
import { MonthBars, SERIES } from '../../components/charts/MonthBars'
import { useData } from '../../store/useData'
import { useCtx } from '../../lib/hooks'
import { payrollPeople, personOf, runLines } from '../../store/selectors'
import { payByMonth } from '../../store/insights'
import { runTotals } from '../../domain/payroll'
import { addMonths, formatDate, formatMonth, yearOf } from '../../domain/dates'
import { rm, rmWhole, round2 } from '../../domain/money'
import { RUN_WORD } from '../../lib/labels'
import { PersonPay } from './PersonPay'
import { downloadCsv } from '../../lib/csv'
import type { PayLine } from '../../domain/types'

type Tab = 'people' | 'runs' | 'statutory' | 'year'

export function PayrollPage() {
  const s = useData()
  const ctx = useCtx()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const tab = (params.get('tab') as Tab) ?? 'people'
  const [year, setYear] = useState(yearOf(ctx.today))
  const runs = [...s.runs].sort((a, b) => b.month.localeCompare(a.month))
  const pay = payByMonth(s, ctx, year)

  const yearLines = (personId: string): PayLine | undefined =>
    s.runs
      .filter((r) => r.month.startsWith(String(year)) && r.status !== 'open')
      .sort((a, b) => b.month.localeCompare(a.month))
      .map((r) => r.lines.find((l) => l.personId === personId))
      .find((l) => l)

  return (
    <div className="space-y-5">
      <PageHeader
        title="Payroll"
        meta="Paid on the 7th of the next month. Finance sends each run to Davy, Davy approves, Finance pays. Every figure is worked out from sample salaries."
      />
      <Tabs
        id="payroll"
        value={tab}
        onChange={(t) => setParams({ tab: t })}
        items={[
          { value: 'people', label: 'Person by person' },
          { value: 'runs', label: 'Pay runs' },
          { value: 'statutory', label: 'EPF, SOCSO, EIS, PCB' },
          { value: 'year', label: 'Year end (EA)' },
        ]}
      />

      {tab === 'people' && (
        <PersonPay ctx={ctx} personId={params.get('person')} onPerson={(id) => setParams({ tab: 'people', person: id }, { replace: true })} />
      )}

      {tab === 'runs' && (
        <>
          <Panel>
            <PanelHeader title="Pay runs" meta="Open a run to see every line. The open run is worked out live from the records." />
            <Rule />
            <div className="px-4 py-1 sm:px-5">
              <DataTable
                rows={runs}
                rowKey={(r) => r.month}
                onRowClick={(r) => navigate(`/payroll/${r.month}`)}
                columns={[
                  { key: 'm', header: 'Month', render: (r) => <span className="font-medium text-ink">{formatMonth(r.month)}</span> },
                  { key: 's', header: 'Status', render: (r) => <Badge tone={RUN_WORD[r.status].tone}>{RUN_WORD[r.status].text}</Badge> },
                  { key: 'p', header: 'People', align: 'right', render: (r) => <span className="readout">{runTotals(runLines(s, r.month, ctx)).people}</span> },
                  { key: 'g', header: 'Gross', align: 'right', render: (r) => <span className="readout">{rm(runTotals(runLines(s, r.month, ctx)).gross)}</span> },
                  { key: 'n', header: 'Net pay', align: 'right', render: (r) => <span className="readout font-semibold">{rm(runTotals(runLines(s, r.month, ctx)).net)}</span> },
                  { key: 'c', header: 'Cost to the company', align: 'right', render: (r) => <span className="readout">{rm(runTotals(runLines(s, r.month, ctx)).employerCost)}</span> },
                  { key: 'd', header: 'Pay day', render: (r) => <span className="text-ink-2">{formatDate(r.payDate)}</span> },
                ]}
              />
            </div>
          </Panel>
          <Panel>
            <PanelHeader
              title={`Cost of pay in ${year}`}
              action={
                <Select value={year} onChange={(e) => setYear(Number(e.target.value))} className="w-[110px]">
                  {[yearOf(ctx.today) - 1, yearOf(ctx.today)].filter((y) => y >= 2026).map((y) => (
                    <option key={y}>{y}</option>
                  ))}
                </Select>
              }
            />
            <Rule />
            <div className="px-4 py-4 sm:px-5">
              <MonthBars
                data={pay}
                format={rmWhole}
                series={[
                  { key: 'wages', label: 'Basic and allowances', color: SERIES[0] },
                  { key: 'extras', label: 'Overtime and incentives', color: SERIES[1] },
                  { key: 'employer', label: 'Employer EPF, SOCSO, EIS, HRDF', color: SERIES[2] },
                ]}
              />
            </div>
          </Panel>
        </>
      )}

      {tab === 'statutory' && (
        <Panel>
          <PanelHeader title="Due to the authorities" meta="Employee and employer shares together, each month's due by the 15th of the next. Lists per person for each body come out as CSV." />
          <Rule />
          <div className="px-4 py-1 sm:px-5">
            <DataTable
              rows={runs.filter((r) => r.status !== 'open')}
              rowKey={(r) => r.month}
              dense
              columns={[
                { key: 'm', header: 'Month', render: (r) => formatMonth(r.month) },
                ...(
                  [
                    ['epf', 'EPF', (t: ReturnType<typeof runTotals>) => t.epfEe + t.epfEr],
                    ['socso', 'SOCSO', (t: ReturnType<typeof runTotals>) => t.socsoEe + t.socsoEr],
                    ['eis', 'EIS', (t: ReturnType<typeof runTotals>) => t.eisEe + t.eisEr],
                    ['pcb', 'PCB', (t: ReturnType<typeof runTotals>) => t.pcb],
                    ['hrdf', 'HRDF', (t: ReturnType<typeof runTotals>) => t.hrdf],
                  ] as const
                ).map(([key, header, f]) => ({
                  key,
                  header,
                  align: 'right' as const,
                  render: (r: (typeof runs)[number]) => <span className="readout">{rm(round2(f(runTotals(r.lines))))}</span>,
                })),
                { key: 'due', header: 'Due by', render: (r) => <span className="text-ink-2">{formatDate(`${addMonths(r.month, 1)}-15`)}</span> },
                {
                  key: 'csv',
                  header: '',
                  align: 'right',
                  render: (r) => (
                    <Button
                      size="sm"
                      variant="ghost"
                      icon="download"
                      onClick={() =>
                        downloadCsv(
                          `Statutory ${formatMonth(r.month)}.csv`,
                          ['Name', 'IC (last 4)', 'EPF number', 'EPF wages', 'EPF employee', 'EPF employer', 'SOCSO wages', 'SOCSO employee', 'SOCSO employer', 'EIS employee', 'EIS employer', 'PCB', 'Tax number'],
                          r.lines.map((l) => {
                            const p = personOf(s, l.personId)!
                            return [p.name, p.icLast4, p.epfNo, l.epfWage, l.epfEe, l.epfEr, l.socsoWage, l.socsoEe, l.socsoEr, l.eisEe, l.eisEr, l.pcb, p.taxNo]
                          }),
                        )
                      }
                    >
                      CSV
                    </Button>
                  ),
                },
              ]}
            />
          </div>
        </Panel>
      )}

      {tab === 'year' && (
        <Panel>
          <PanelHeader
            title={`EA forms for ${year}`}
            meta="The figures each person's EA form carries, from the year's pay runs so far. Forms go out by the end of February; this completes once December is paid."
            action={
              <Select value={year} onChange={(e) => setYear(Number(e.target.value))} className="w-[110px]">
                {[yearOf(ctx.today)].map((y) => (
                  <option key={y}>{y}</option>
                ))}
              </Select>
            }
          />
          <Rule />
          <div className="px-4 py-3 sm:px-5">
            <Notice icon="info" className="mb-3">
              Pay for December is not in yet, so these are the year to date to {formatMonth(addMonths(`${year}-12`, -1))}.
            </Notice>
            <DataTable
              rows={payrollPeople(s, `${year}-12`).concat(s.people.filter((p) => p.payroll && p.leftOn?.startsWith(String(year)) && !payrollPeople(s, `${year}-12`).includes(p)))}
              rowKey={(p) => p.id}
              dense
              columns={[
                { key: 'n', header: 'Name', render: (p) => <Link to={`/people/${p.id}`} className="hover:text-honey-ink">{p.name}</Link> },
                { key: 'g', header: 'Total pay', align: 'right', render: (p) => <span className="readout">{rm(yearLines(p.id)?.ytd.gross ?? 0)}</span> },
                { key: 'e', header: 'EPF', align: 'right', render: (p) => <span className="readout">{rm(yearLines(p.id)?.ytd.epfEe ?? 0)}</span> },
                { key: 's', header: 'SOCSO', align: 'right', render: (p) => <span className="readout">{rm(yearLines(p.id)?.ytd.socsoEe ?? 0)}</span> },
                { key: 'i', header: 'EIS', align: 'right', render: (p) => <span className="readout">{rm(yearLines(p.id)?.ytd.eisEe ?? 0)}</span> },
                { key: 't', header: 'PCB', align: 'right', render: (p) => <span className="readout">{rm(yearLines(p.id)?.ytd.pcb ?? 0)}</span> },
              ]}
            />
          </div>
        </Panel>
      )}
    </div>
  )
}
