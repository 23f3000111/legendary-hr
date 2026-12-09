import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { BrandLogo, BrandMark } from '../components/ui/Brand'
import { Field, TextInput } from '../components/ui/Field'
import { Button } from '../components/ui/Button'
import { Icon } from '../components/ui/icons'
import { Avatar } from '../components/ui/Avatar'
import { useAuth } from '../store/useAuth'
import { useData } from '../store/useData'
import { HOME } from '../domain/access'
import { ROLE_LABEL } from '../data/people'
import { TOWNS } from '../data/stores'
import { formatDate, todayMY } from '../domain/dates'
import type { Person } from '../domain/types'

/** Sign in with a username and password, with the demo logins one tap away. */
export function Login() {
  const userId = useAuth((s) => s.userId)
  const signIn = useAuth((s) => s.signIn)
  const signInAs = useAuth((s) => s.signInAs)
  const people = useData((s) => s.people)
  const navigate = useNavigate()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [shown, setShown] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [demo, setDemo] = useState(true)

  const me = people.find((p) => p.id === userId)
  if (me) return <Navigate to={HOME[me.role]} replace />

  const go = (p: Person) => {
    signInAs(p.id)
    navigate(HOME[p.role])
  }

  const current = people.filter((p) => p.status !== 'left' && p.status !== 'joining')
  const groups: { label: string; people: Person[] }[] = [
    { label: 'Leadership', people: current.filter((p) => ['director', 'md', 'pa', 'ops'].includes(p.role)) },
    { label: 'Finance', people: current.filter((p) => p.role === 'finance') },
    { label: 'Warehouse', people: current.filter((p) => p.role === 'warehouse') },
    ...TOWNS.map((town) => ({
      label: `Store promoters · ${town}`,
      people: current.filter((p) => p.role === 'promoter' && p.town === town),
    })),
    { label: 'IT', people: current.filter((p) => p.role === 'it') },
  ]

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-[1180px] flex-col px-4 py-6 sm:px-6 sm:py-8">
      <div className="flex items-center justify-between gap-3">
        <span className="flex h-11 items-center gap-2.5 rounded-full bg-surface/85 py-1.5 pl-1.5 pr-4 shadow-glass ring-1 ring-white/70">
          <BrandMark className="h-8 w-8" />
          <BrandLogo className="w-[88px]" />
          <span className="text-[13px] text-ink-3">People</span>
        </span>
        <span className="readout text-[13px] text-ink-3">{formatDate(todayMY())}</span>
      </div>

      <div className="mt-10 grid items-center gap-8 sm:mt-16 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-14">
        <div>
          <h1 className="font-display text-[44px] font-light leading-[1.02] tracking-[-0.035em] text-ink sm:text-[68px]">
            People &amp; HR
          </h1>
          <p className="mt-4 max-w-md text-[16px] leading-relaxed text-ink-2">
            Rosters, attendance, leave, claims and payroll for the counters in six towns and the people at head office.
          </p>
          <div className="mt-7 flex max-w-md gap-1.5" aria-hidden="true">
            <span className="h-[30px] flex-[5] rounded-full bg-[#1E1B16]" />
            <span className="h-[30px] flex-[2] rounded-full bg-honey" />
            <span className="hatch-ink h-[30px] flex-[3] rounded-full ring-1 ring-inset ring-line-strong" />
            <span className="h-[30px] flex-[1.4] rounded-full ring-1 ring-inset ring-ink/25" />
          </div>
        </div>

        <form
          className="panel w-full p-6 sm:p-7"
          onSubmit={(e) => {
            e.preventDefault()
            const err = signIn(username, password)
            setError(err)
            if (!err) {
              const p = people.find((x) => x.username === username.trim().toLowerCase())
              if (p) navigate(HOME[p.role])
            }
          }}
        >
          <h2 className="font-display text-[24px] font-light tracking-[-0.02em] text-ink">Sign in</h2>
          <p className="mt-1 text-[13px] text-ink-3">With your username and password.</p>
          <div className="mt-5 space-y-3.5">
            <Field label="Username">
              <TextInput value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" autoCapitalize="none" />
            </Field>
            <Field label="Password" error={error}>
              <div className="relative">
                <TextInput
                  type={shown ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  className="pr-11"
                />
                <button
                  type="button"
                  onClick={() => setShown((v) => !v)}
                  aria-label={shown ? 'Hide the password' : 'Show the password'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-ink-3 hover:text-ink"
                >
                  <Icon name={shown ? 'eyeOff' : 'eye'} className="h-4 w-4" />
                </button>
              </div>
            </Field>
            <Button type="submit" variant="primary" className="w-full">
              Continue
            </Button>
          </div>
        </form>
      </div>

      <div className="mt-12 w-full">
        <button
          onClick={() => setDemo((v) => !v)}
          className="flex items-center gap-1.5 text-[13.5px] text-ink-2 hover:text-ink"
          aria-expanded={demo}
        >
          <Icon name={demo ? 'chevronDown' : 'chevronRight'} className="h-3.5 w-3.5" />
          {demo ? 'Hide the demo logins' : 'Show the demo logins'}
        </button>
        {demo && (
          <div className="panel mt-3 p-5 sm:p-6">
            <p className="mb-5 text-[13.5px] leading-relaxed text-ink-2">
              Tap anyone to see the system as they would. Every demo login's password is{' '}
              <span className="readout rounded-full bg-sunken px-2 py-0.5 text-ink">hrdemo2026</span>.
            </p>
            <div className="space-y-4">
              {groups.map((g) =>
                g.people.length === 0 ? null : (
                  <section key={g.label}>
                    <p className="eyebrow mb-2">{g.label}</p>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                      {g.people.map((p) => (
                        <button
                          key={p.id}
                          onClick={() => go(p)}
                          className="flex items-center gap-2.5 rounded-full bg-surface py-1.5 pl-1.5 pr-4 text-left ring-1 ring-line transition-all duration-200 ease-luxe hover:bg-honey-soft/50 hover:ring-honey"
                        >
                          <Avatar person={p} size="sm" />
                          <span className="min-w-0">
                            <span className="block truncate text-[12.5px] font-medium text-ink">{p.name}</span>
                            <span className="block truncate text-[11px] text-ink-3">
                              {p.role === 'promoter' ? p.username : `${ROLE_LABEL[p.role]} · ${p.username}`}
                            </span>
                          </span>
                        </button>
                      ))}
                    </div>
                  </section>
                ),
              )}
            </div>
          </div>
        )}
        <p className="mt-5 text-[12.5px] leading-relaxed text-ink-3">
          Every figure here is sample data kept in this browser. Names and roles come from the CRM; salaries, IC numbers,
          birthdays and leave are invented, and the photos are AI-made stand-ins, not the staff.
        </p>
      </div>
    </div>
  )
}
