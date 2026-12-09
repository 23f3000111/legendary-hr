import { forwardRef } from 'react'
import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react'

const base =
  'border border-line-strong/70 bg-surface text-ink placeholder:text-ink-3 transition-colors duration-200 hover:border-line-strong focus:border-ink/45'

/** Full width unless the caller gives a width of its own: two width classes fight, and w-full wins. */
const control = (className: string) => `${base} ${/(^|\s)(w|min-w|max-w)-/.test(className) ? '' : 'w-full'}`

export function Field({
  label,
  hint,
  error,
  children,
  className = '',
}: {
  label: string
  /** Says what good input looks like. Never repeats the label. */
  hint?: ReactNode
  error?: string | null
  children: ReactNode
  className?: string
}) {
  return (
    <label className={`block ${className}`}>
      <span className="eyebrow mb-1.5 block">{label}</span>
      {children}
      {error ? (
        <span className="mt-1.5 block text-[11.5px] text-critical">{error}</span>
      ) : hint ? (
        <span className="mt-1.5 block text-[11.5px] text-ink-3">{hint}</span>
      ) : null}
    </label>
  )
}

/** Forwards its ref, so a screen can focus it — the sign-in code box does. */
export const TextInput = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  function TextInput({ className = '', ...rest }, ref) {
    return <input ref={ref} className={`${control(className)} h-10 rounded-full px-4 text-[14px] ${className}`} {...rest} />
  },
)

/** Money and counts are read column-wise, so they are set in tabular figures. */
export function NumberInput({
  prefix,
  className = '',
  ...rest
}: InputHTMLAttributes<HTMLInputElement> & { prefix?: string }) {
  return (
    <div className="relative">
      {prefix && (
        <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[13px] text-ink-3">
          {prefix}
        </span>
      )}
      <input
        type="number"
        inputMode="decimal"
        className={`${control(className)} readout h-10 rounded-full px-4 text-[14px] ${prefix ? 'pl-12' : ''} ${className}`}
        {...rest}
      />
    </div>
  )
}

export function TextArea({ className = '', ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={`${control(className)} min-h-[84px] rounded-[18px] px-4 py-2.5 text-[14px] ${className}`} {...rest} />
}

/**
 * A drop-down that is always readable: it grows to its longest option (a
 * width class given is a minimum, not a cap) and wears its own chevron, so
 * the browser's arrow never sits on the words.
 */
export function Select({
  className = '',
  children,
  ...rest
}: SelectHTMLAttributes<HTMLSelectElement>) {
  const tokens = className.split(/\s+/).filter(Boolean)
  const sizing = tokens.filter((t) => /^(w|min-w|max-w)-/.test(t)).map((t) => t.replace(/^w-(?!full|auto)/, 'min-w-'))
  const rest2 = tokens.filter((t) => !/^(w|min-w|max-w)-/.test(t)).join(' ')
  return (
    <span className={`relative ${sizing.length ? `inline-block ${sizing.join(' ')}` : 'block w-full'}`}>
      <select className={`${base} h-10 w-full appearance-none truncate rounded-full pl-4 pr-10 text-[14px] ${rest2}`} {...rest}>
        {children}
      </select>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-3">
        <path d="m6 9 6 6 6-6" />
      </svg>
    </span>
  )
}

/** A row of mutually exclusive options — used for metric and range pickers. */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  size = 'md',
}: {
  options: { value: T; label: string }[]
  value: T
  onChange: (v: T) => void
  size?: 'sm' | 'md'
}) {
  return (
    <div role="radiogroup" className="inline-flex rounded-full bg-surface/80 p-1 ring-1 ring-line">
      {options.map((o) => {
        const active = o.value === value
        return (
          <button
            key={o.value}
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.value)}
            className={`rounded-full font-medium transition-all duration-200 ease-luxe ${
              size === 'sm' ? 'px-3 py-1 text-[12px]' : 'px-3.5 py-1.5 text-[13px]'
            } ${
              active
                ? 'bg-primary text-on-primary'
                : 'text-ink-2 hover:text-ink'
            }`}
          >
            {o.label}
          </button>
        )
      })}
    </div>
  )
}

/** Multi-select chips for the analytics filter rail. */
export function ChipToggle({
  label,
  active,
  onClick,
  swatch,
}: {
  label: ReactNode
  active: boolean
  onClick: () => void
  /** Optional colour dot, when the chip corresponds to a chart series. */
  swatch?: string
}) {
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[12.5px] transition-all duration-200 ease-luxe ${
        active
          ? 'border-primary bg-primary text-on-primary'
          : 'border-line bg-surface text-ink-2 hover:border-line-strong hover:text-ink'
      }`}
    >
      {swatch && (
        <span
          className="h-2 w-2 shrink-0 rounded-full"
          style={{ background: swatch }}
          aria-hidden="true"
        />
      )}
      {label}
    </button>
  )
}
