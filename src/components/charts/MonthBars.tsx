import { useState } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, type TooltipProps } from 'recharts'
import { monthShort, formatMonth } from '../../domain/dates'

export interface Series {
  key: string
  label: string
  /** A categorical colour from the validated set, in fixed order. */
  color: string
}

/**
 * Monthly bars. One series wears ink; two or more stack, in the
 * validated categorical order, with a legend above and a 2px surface gap
 * between segments. Hover any month for its figures; "Figures" shows them all.
 */
export function MonthBars<T extends { month: string }>({
  data,
  series,
  format,
  tick = compact,
  height = 220,
  table = true,
}: {
  data: T[]
  series: Series[]
  format: (n: number) => string
  /** The axis's own short form: 140k rather than RM 140,000. */
  tick?: (n: number) => string
  height?: number
  table?: boolean
}) {
  const [showTable, setShowTable] = useState(false)
  const stacked = series.length > 1

  const Tip = ({ active, payload, label }: TooltipProps<number, string>) => {
    if (!active || !payload?.length) return null
    const total = payload.reduce((a, p) => a + Number(p.value ?? 0), 0)
    return (
      <div className="rounded-[16px] bg-surface px-3.5 py-2.5 text-[12px] shadow-lift ring-1 ring-line/70">
        <p className="mb-1 font-medium text-ink">{formatMonth(String(label))}</p>
        {[...payload].reverse().map((p) => (
          <p key={String(p.dataKey)} className="flex items-center justify-between gap-4 text-ink-2">
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-sm" style={{ background: String(p.color) }} />
              {series.find((s) => s.key === p.dataKey)?.label}
            </span>
            <span className="readout text-ink">{format(Number(p.value ?? 0))}</span>
          </p>
        ))}
        {stacked && (
          <p className="mt-1 flex justify-between gap-4 border-t border-line pt-1 font-medium text-ink">
            <span>Total</span>
            <span className="readout">{format(total)}</span>
          </p>
        )}
      </div>
    )
  }

  return (
    <div>
      {stacked && (
        <ul className="mb-3 flex flex-wrap gap-x-4 gap-y-1" aria-label="Legend">
          {series.map((s) => (
            <li key={s.key} className="flex items-center gap-1.5 text-[11.5px] text-ink-2">
              <span className="h-2.5 w-2.5 rounded-[3px]" style={{ background: s.color }} aria-hidden="true" />
              {s.label}
            </li>
          ))}
        </ul>
      )}
      <div style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 4, right: 4, bottom: 0, left: 0 }} barCategoryGap="28%">
            <CartesianGrid vertical={false} stroke="#EAE3D4" strokeDasharray="0" />
            <XAxis
              dataKey="month"
              tickFormatter={(m: string) => monthShort(m)}
              tick={{ fill: '#7A7262', fontSize: 11.5 }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tickFormatter={(n: number) => tick(n)}
              tick={{ fill: '#7A7262', fontSize: 11.5 }}
              axisLine={false}
              tickLine={false}
              width={52}
            />
            <Tooltip content={<Tip />} cursor={{ fill: 'rgba(240,178,60,0.12)' }} />
            {series.map((s, i) => (
              <Bar
                key={s.key}
                dataKey={s.key}
                stackId={stacked ? 'a' : undefined}
                fill={s.color}
                stroke="#FFFDF9"
                strokeWidth={stacked ? 2 : 0}
                radius={i === series.length - 1 ? [4, 4, 0, 0] : [0, 0, 0, 0]}
                maxBarSize={24}
                isAnimationActive={false}
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
      {table && (
        <div className="mt-2">
          <button onClick={() => setShowTable((v) => !v)} className="text-[12px] font-medium text-honey-ink underline-offset-2 hover:underline">
            {showTable ? 'Hide the figures' : 'Show the figures'}
          </button>
          {showTable && (
            <div className="scroll-x mt-2">
              <table className="w-max min-w-full text-[12px]">
                <thead>
                  <tr className="border-b border-line text-left text-ink-3">
                    <th className="py-1.5 pr-4 font-medium">Month</th>
                    {series.map((s) => (
                      <th key={s.key} className="py-1.5 pr-4 text-right font-medium">
                        {s.label}
                      </th>
                    ))}
                    {stacked && <th className="py-1.5 text-right font-medium">Total</th>}
                  </tr>
                </thead>
                <tbody>
                  {data.map((row) => {
                    const values = series.map((s) => Number((row as Record<string, unknown>)[s.key] ?? 0))
                    return (
                      <tr key={row.month} className="border-b border-line/60 last:border-0">
                        <td className="py-1.5 pr-4 text-ink-2">{formatMonth(row.month)}</td>
                        {values.map((v, i) => (
                          <td key={series[i].key} className="readout py-1.5 pr-4 text-right text-ink">
                            {format(v)}
                          </td>
                        ))}
                        {stacked && <td className="readout py-1.5 text-right font-medium text-ink">{format(values.reduce((a, b) => a + b, 0))}</td>}
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

/** 140k, 1.2m: short enough for an axis. */
export function compact(n: number): string {
  const a = Math.abs(n)
  if (a >= 1_000_000) return `${+(n / 1_000_000).toFixed(1)}m`
  if (a >= 1_000) return `${+(n / 1_000).toFixed(a >= 10_000 ? 0 : 1)}k`
  return String(Math.round(n))
}

/**
 * The validated categorical set, in its fixed order (rose, amber, iris,
 * vetiver, marine, leather): adjacent CVD ΔE 14.2, normal-vision ΔE 19.9,
 * every slot at least 3:1 on the #FFFDF9 card.
 */
export const SERIES = ['#C0436C', '#BF840C', '#7D4E9F', '#6A8A1F', '#2F67B1', '#B9532F']
/** A single series wears ink. */
export const INK = '#1E1B16'
