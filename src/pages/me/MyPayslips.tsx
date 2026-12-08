import { Link } from 'react-router-dom'
import { PageHeader } from '../../components/ui/PageHeader'
import { Panel, PanelHeader, Rule } from '../../components/ui/Panel'
import { EmptyState } from '../../components/ui/DataTable'
import { Icon } from '../../components/ui/icons'
import { useData } from '../../store/useData'
import { useMe } from '../../store/useAuth'
import { payslipsOf, runOf } from '../../store/selectors'
import { formatDate, formatMonth } from '../../domain/dates'
import { rm } from '../../domain/money'

export function MyPayslips() {
  const me = useMe()!
  const s = useData()
  const slips = payslipsOf(s, me.id)
  const ytd = slips[0]?.ytd

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <PageHeader title="My payslips" meta="Each month's payslip once it is paid, on the 7th of the next month. Open one to save it as a PDF." />
      {ytd && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            ['Earned this year', ytd.gross],
            ['Your EPF this year', ytd.epfEe],
            ['Tax (PCB) this year', ytd.pcb],
            ['SOCSO and EIS', ytd.socsoEe + ytd.eisEe],
          ].map(([label, n]) => (
            <div key={String(label)} className="panel px-4 py-3.5">
              <p className="text-[12px] text-ink-3">{label}</p>
              <p className="readout mt-1.5 text-[17px] font-semibold text-ink">{rm(Number(n))}</p>
            </div>
          ))}
        </div>
      )}
      <Panel>
        <PanelHeader title="Payslips" />
        <Rule />
        {!me.payroll ? (
          <EmptyState icon="coins" title="No payslips here" body="Directors are paid fees outside the monthly pay run." />
        ) : slips.length === 0 ? (
          <EmptyState icon="coins" title="No payslips yet" body="Your first one appears after your first pay day." />
        ) : (
          <ul className="divide-y divide-line/70 px-5 sm:px-6">
            {slips.map((l) => (
              <li key={l.month}>
                <Link to={`/me/payslips/${l.month}`} className="flex items-center justify-between gap-3 py-3 transition-colors hover:bg-sunken/50">
                  <span>
                    <span className="block text-[13.5px] font-medium text-ink">{formatMonth(l.month)}</span>
                    <span className="block text-[11.5px] text-ink-3">Paid {formatDate(runOf(s, l.month)!.payDate)}</span>
                  </span>
                  <span className="flex items-center gap-3">
                    <span className="readout text-[14px] font-semibold text-ink">{rm(l.net)}</span>
                    <Icon name="chevronRight" className="h-4 w-4 text-ink-3" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  )
}
