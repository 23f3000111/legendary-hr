/** A thin bar for "7 of 11 done". The figure is always written beside it. */
export function Progress({ value, max, tone = 'primary', className = '' }: { value: number; max: number; tone?: 'primary' | 'warn' | 'good'; className?: string }) {
  const pct = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0
  const fill = tone === 'warn' ? 'bg-warn' : tone === 'good' ? 'bg-good' : 'bg-grad-command'
  return (
    <div className={`h-1.5 w-full overflow-hidden rounded-full bg-sunken ${className}`} role="presentation">
      <div className={`h-full rounded-full ${fill} transition-[width] duration-500 ease-luxe`} style={{ width: `${pct}%` }} />
    </div>
  )
}
