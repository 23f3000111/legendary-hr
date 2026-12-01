import { Link, useParams } from 'react-router-dom'
import { Button } from '../../components/ui/Button'
import { BrandLogo, BrandMark } from '../../components/ui/Brand'
import { Notice } from '../../components/ui/Notice'
import { Icon } from '../../components/ui/icons'
import { useData } from '../../store/useData'
import { useMe } from '../../store/useAuth'
import { useCtx } from '../../lib/hooks'
import { lineOf, personOf, runOf } from '../../store/selectors'
import { canSeePayOf } from '../../domain/access'
import { formatDate, formatMonth } from '../../domain/dates'
import { figure, rm } from '../../domain/money'
import { HQ } from '../../data/stores'

function Row({ label, value, minus, strong }: { label: string; value: number; minus?: boolean; strong?: boolean }) {
  if (!value && !strong) return null
  return (
    <div className={`flex justify-between gap-4 py-1 text-[12.5px] ${strong ? 'border-t border-line pt-2 font-semibold text-ink' : 'text-ink-2'}`}>
      <span>{label}</span>
      <span className="readout">{minus && value ? `−${figure(value)}` : figure(value)}</span>
    </div>
  )
}

/** A payslip as the person keeps it: A4, the house's name at the top, saved as a PDF by printing. */
export function PayslipPage({ self = false }: { self?: boolean }) {
  const params = useParams()
  const me = useMe()!
  const s = useData()
  const ctx = useCtx()
  const month = params.month ?? ''
  const personId = self ? me.id : (params.personId ?? '')
  const person = personOf(s, personId)
  const run = runOf(s, month)
  const line = lineOf(s, month, personId, ctx)
  if (!person || !run || !line || !canSeePayOf(me, person) || (self && run.status !== 'paid')) {
    return <Notice icon="alert">There is no payslip here for you.</Notice>
  }
  const draft = run.status !== 'paid'

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="no-print flex flex-wrap items-center justify-between gap-2">
        <Link to={self ? '/me/payslips' : `/payroll/${month}`} className="inline-flex items-center gap-1 text-[12.5px] text-ink-2 hover:text-ink">
          <Icon name="chevronLeft" className="h-3.5 w-3.5" />
          {self ? 'My payslips' : `${formatMonth(month)} pay run`}
        </Link>
        <Button icon="printer" onClick={() => window.print()}>
          Print or save as PDF
        </Button>
      </div>

      <article className="panel bg-surface p-6 sm:p-9">
        <header className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-5">
          <div className="flex items-center gap-3">
            <BrandMark className="h-11 w-11" />
            <div>
              <BrandLogo tone="theme" className="w-[150px]" />
              <p className="mt-1 text-[11px] text-ink-3">{HQ.company}</p>
            </div>
          </div>
          <div className="text-right">
            <p className="font-display text-[18px] font-semibold text-ink">Payslip</p>
            <p className="text-[12.5px] text-ink-2">{formatMonth(month)}</p>
            <p className="text-[11.5px] text-ink-3">{draft ? 'Draft: not paid yet' : `Paid ${formatDate(run.payDate)}`}</p>
          </div>
        </header>

        <section className="grid gap-x-8 gap-y-1 border-b border-line py-4 text-[12.5px] sm:grid-cols-2">
          {[
            ['Name', person.name],
            ['Position', person.title],
            ['IC', `•••••• •• ${person.icLast4}`],
            ['Where', person.town ?? 'Head office'],
            ['EPF number', person.epfNo],
            ['SOCSO number', person.socsoNo],
            ['Income tax number', person.taxNo],
            ['Bank', `${person.bankName} •••• ${person.bankLast4}`],
          ].map(([k, v]) => (
            <div key={k} className="flex justify-between gap-3 py-0.5">
              <span className="text-ink-3">{k}</span>
              <span className="text-right text-ink">{v}</span>
            </div>
          ))}
        </section>

        <section className="grid gap-8 py-5 sm:grid-cols-2">
          <div>
            <p className="eyebrow mb-2">Earnings</p>
            <Row label="Basic pay" value={line.basic} strong={false} />
            <Row label="Meal allowance" value={line.fixedAllowance} />
            <Row label="Travel allowance" value={line.travelAllowance} />
            <Row
              label={`Overtime, ${[
                line.ot.normal && `${line.ot.normal} h at 1.5 times`,
                line.ot.rest && `${line.ot.rest} h at 2 times`,
                line.ot.holiday && `${line.ot.holiday} h at 3 times`,
              ]
                .filter(Boolean)
                .join(', ')} ${rm(line.otRate)} an hour`}
              value={line.otPay}
            />
            <Row label={`Rest days worked, ${line.restDays}`} value={line.restDayPay} />
            <Row label="Sales incentive" value={line.incentive} />
            <Row label={`Unpaid leave, ${line.unpaidDays} ${line.unpaidDays === 1 ? 'day' : 'days'}`} value={line.unpaidDeduction} minus />
            <Row label="Gross pay" value={line.gross} strong />
          </div>
          <div>
            <p className="eyebrow mb-2">Deductions</p>
            <Row label="EPF, 11%" value={line.epfEe} />
            <Row label="SOCSO" value={line.socsoEe} />
            <Row label="EIS" value={line.eisEe} />
            <Row label={`Income tax (PCB, category ${line.pcbCategory})`} value={line.pcb} />
            <Row label={line.otherNote || 'Other'} value={line.otherDeduction} />
            <Row label="Total deductions" value={line.totalDeductions} strong />
            {line.claims > 0 && (
              <>
                <p className="eyebrow mb-2 mt-5">Repaid, not taxed</p>
                <Row label="Approved claims" value={line.claims} strong={false} />
              </>
            )}
          </div>
        </section>

        <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-grad-command px-5 py-4 text-white">
          <span className="text-[13px] text-white/85">Net pay into your account</span>
          <span className="readout font-display text-[26px] font-semibold">{rm(line.net)}</span>
        </section>

        <section className="grid gap-8 pt-5 sm:grid-cols-2">
          <div>
            <p className="eyebrow mb-2">The company also paid</p>
            <Row label="EPF, employer" value={line.epfEr} />
            <Row label="SOCSO, employer" value={line.socsoEr} />
            <Row label="EIS, employer" value={line.eisEr} />
          </div>
          <div>
            <p className="eyebrow mb-2">This year to date</p>
            <Row label="Gross pay" value={line.ytd.gross} />
            <Row label="EPF" value={line.ytd.epfEe} />
            <Row label="SOCSO and EIS" value={line.ytd.socsoEe + line.ytd.eisEe} />
            <Row label="Income tax (PCB)" value={line.ytd.pcb} />
          </div>
        </section>

        <footer className="mt-6 border-t border-line pt-4 text-[11px] leading-relaxed text-ink-3">
          {HQ.address}. A computer-generated payslip: no signature needed. In this demo every amount is worked out from
          invented pay.
        </footer>
      </article>
    </div>
  )
}
