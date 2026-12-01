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

/** Sign in, as in the CRM: username and password, with the demo logins one tap away. */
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
    <div className="flex min-h-screen flex-col items-center px-4 py-10 sm:py-14">
      <div className="flex flex-col items-center text-center">
        <BrandMark className="h-14 w-14" />
        <BrandLogo tone="theme" className="mt-4 w-[210px]" />
        <p className="mt-2 text-[11px] font-semibold uppercase tracking-luxe text-primary">People &amp; HR</p>
        <p className="readout mt-3 text-[12px] text-ink-3">{formatDate(todayMY())}</p>
      </div>

      <form
        className="panel mt-8 w-full max-w-sm p-5 sm:p-6"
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
        <h1 className="text-center font-display text-[18px] font-semibold text-ink">Sign in</h1>
        <p className="mt-1 text-center text-[12.5px] text-ink-2">With the same username you use for the CRM.</p>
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
                className="pr-10"
              />
              <button
                type="button"
                onClick={() => setShown((v) => !v)}
                aria-label={shown ? 'Hide the password' : 'Show the password'}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-ink-3 hover:text-ink"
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

      <div className="mt-6 w-full max-w-3xl">
        <button
          onClick={() => setDemo((v) => !v)}
          className="mx-auto flex items-center gap-1.5 text-[12.5px] text-ink-2 hover:text-ink"
          aria-expanded={demo}
        >
          <Icon name={demo ? 'chevronDown' : 'chevronRight'} className="h-3.5 w-3.5" />
          {demo ? 'Hide the demo logins' : 'Show the demo logins'}
        </button>
        {demo && (
          <div className="panel mt-3 p-4 sm:p-5">
            <p className="mb-4 text-[12.5px] leading-relaxed text-ink-2">
              Tap anyone to see the system as they would. The password for each is{' '}
              <span className="readout text-ink">Start-</span> and the first five letters of the username, then{' '}
              <span className="readout text-ink">-26</span>, as in the CRM.
            </p>
            <div className="space-y-4">
              {groups.map((g) =>
                g.people.length === 0 ? null : (
                  <section key={g.label}>
                    <p className="eyebrow mb-2">{g.label}</p>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                      {g.people.map((p) => (
                        <button
                          key={p.id}
                          onClick={() => go(p)}
                          className="flex items-center gap-2.5 rounded-xl border border-line bg-surface px-3 py-2 text-left transition-all duration-200 ease-luxe hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-glass"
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
        <p className="mt-5 text-center text-[11.5px] leading-relaxed text-ink-3">
          Every figure here is sample data kept in this browser. Names and roles come from the CRM; salaries, IC numbers,
          birthdays and leave are invented.
        </p>
      </div>
    </div>
  )
}
