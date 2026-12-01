import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Icon } from '../ui/icons'
import { BrandLogo, BrandMark } from '../ui/Brand'
import { Badge, Count, LiveDot } from '../ui/Badge'
import { Avatar } from '../ui/Avatar'
import { NAV } from './nav'
import { Bell } from './Bell'
import { CommandPalette, usePaletteHotkey } from './CommandPalette'
import { useAuth, useCan, useMe } from '../../store/useAuth'
import { useData } from '../../store/useData'
import { pendingFor } from '../../store/selectors'
import { useCtx } from '../../lib/hooks'
import { formatDate } from '../../domain/dates'
import { ROLE_LABEL } from '../../data/people'
import { useToasts } from '../ui/Toast'
import { Modal } from '../ui/Modal'
import { Button } from '../ui/Button'

/**
 * The command deck, as in the CRM: a gradient bar carries identity and
 * navigation, a thin strip under it says where and when, and a footer says
 * plainly that this is sample data in this browser.
 */
export function AppShell() {
  const me = useMe()
  const capability = useCan()
  const ctx = useCtx()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const signOut = useAuth((s) => s.signOut)
  const state = useData()
  const [moreOpen, setMoreOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [resetOpen, setResetOpen] = useState(false)
  const push = useToasts((s) => s.push)

  usePaletteHotkey(() => setPaletteOpen(true))
  // A block body: newer browsers make scrollTo return a promise, and an
  // effect must return nothing or a cleanup function.
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  if (!me) return null
  const items = NAV[me.role]
  const primary = items.filter((i) => !i.secondary)
  const secondary = items.filter((i) => i.secondary)
  const onSecondary = secondary.find((i) => pathname === i.to || pathname.startsWith(`${i.to}/`))
  const waiting = pendingFor(state, me.id, ctx).total
  const isStaff = me.role === 'promoter' || me.role === 'warehouse'

  const place =
    me.role === 'promoter'
      ? `${me.town} · rostered to the town's counters`
      : me.role === 'it'
        ? 'Technical administrator'
        : 'Head office · Kota Damansara'

  return (
    <div className="flex min-h-screen flex-col">
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />

      <header className="no-print sticky top-0 z-40">
        <div className="relative bg-grad-command">
          <span aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
            <span className="absolute inset-y-0 -left-1/3 w-1/3 animate-sweep bg-gradient-to-r from-transparent via-white/12 to-transparent" />
          </span>

          <div className="relative flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:px-6">
            <NavLink to={isStaff ? '/me' : '/home'} className="flex min-w-0 items-center gap-3">
              <BrandMark className="h-9 w-9" />
              <div className="min-w-0 leading-tight">
                <BrandLogo className="w-[118px]" />
                <p className="mt-1 text-[9.5px] uppercase tracking-luxe text-white/65">People &amp; HR</p>
              </div>
            </NavLink>

            <span className="hidden h-8 w-px bg-white/20 lg:block" />

            <div className="order-last flex w-full min-w-0 flex-wrap items-center gap-1 sm:flex-nowrap lg:order-none lg:w-auto lg:flex-1">
              <nav className="flex min-w-0 flex-wrap items-center gap-1 sm:flex-1 sm:flex-nowrap sm:overflow-x-auto">
                {primary.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      `relative shrink-0 rounded-full px-3.5 py-1.5 text-[12.5px] font-medium transition-colors duration-200 ${
                        isActive ? 'text-primary-deep' : 'text-white/80 hover:text-white'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {isActive && (
                          <motion.span
                            layoutId="nav-pill"
                            className="absolute inset-0 rounded-full bg-white shadow-sm"
                            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                          />
                        )}
                        <span className="relative flex items-center gap-1.5">
                          <Icon name={item.icon} className="h-3.5 w-3.5" />
                          {item.label}
                        </span>
                      </>
                    )}
                  </NavLink>
                ))}
              </nav>

              {secondary.length > 0 && (
                <div className="relative shrink-0">
                  <button
                    onClick={() => setMoreOpen((v) => !v)}
                    aria-expanded={moreOpen}
                    className={`relative flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12.5px] font-medium transition-colors duration-200 ${
                      onSecondary ? 'bg-white text-primary-deep shadow-sm' : 'text-white/80 hover:text-white'
                    }`}
                  >
                    {onSecondary ? (
                      <>
                        <Icon name={onSecondary.icon} className="h-3.5 w-3.5" />
                        {onSecondary.label}
                      </>
                    ) : (
                      'More'
                    )}
                    <Icon name="chevronDown" className="h-3.5 w-3.5" />
                  </button>
                  {moreOpen && (
                    <>
                      <div className="fixed inset-0 z-10" onClick={() => setMoreOpen(false)} />
                      <motion.div
                        initial={{ opacity: 0, y: -6 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                        className="absolute left-0 z-20 mt-2 w-[220px] overflow-hidden rounded-2xl border border-line bg-surface py-1 shadow-lift"
                      >
                        {secondary.map((item) => (
                          <NavLink
                            key={item.to}
                            to={item.to}
                            onClick={() => setMoreOpen(false)}
                            className={({ isActive }) =>
                              `flex items-center gap-2.5 px-3 py-2 text-[12.5px] transition-colors hover:bg-sunken ${
                                isActive ? 'bg-sunken/70 text-primary' : 'text-ink-2 hover:text-ink'
                              }`
                            }
                          >
                            <Icon name={item.icon} className="h-3.5 w-3.5 shrink-0" />
                            {item.label}
                          </NavLink>
                        ))}
                      </motion.div>
                    </>
                  )}
                </div>
              )}
            </div>

            <button
              onClick={() => setPaletteOpen(true)}
              className="hidden items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3 py-1.5 text-[12px] text-white/85 transition-colors hover:bg-white/18 hover:text-white md:inline-flex"
            >
              <Icon name="search" className="h-3.5 w-3.5" />
              Find
              <kbd className="rounded border border-white/25 px-1 font-mono text-[9.5px]">Ctrl K</kbd>
            </button>

            <div className="ml-auto flex items-center gap-2 lg:ml-0">
              <Bell />
              <div className="relative">
                <button
                  onClick={() => setMenuOpen((v) => !v)}
                  aria-expanded={menuOpen}
                  className="flex items-center gap-2.5 rounded-full border border-white/25 bg-white/12 py-1 pl-1 pr-2.5 transition-colors hover:bg-white/20"
                >
                  <Avatar person={me} size="sm" />
                  <span className="hidden min-w-0 text-left leading-tight sm:block">
                    <span className="block truncate text-[12.5px] font-medium text-white">{me.name}</span>
                    <span className="block truncate text-[10px] text-white/70">{ROLE_LABEL[me.role]}</span>
                  </span>
                  <Icon name="chevronDown" className="h-3.5 w-3.5 shrink-0 text-white/75" />
                </button>
                {menuOpen && (
                  <>
                    <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} />
                    <motion.div
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                      className="absolute right-0 z-20 mt-2 w-[270px] overflow-hidden rounded-2xl border border-line bg-surface shadow-lift"
                    >
                      <div className="flex items-center gap-2.5 px-3 pt-3.5 pb-3">
                        <Avatar person={me} />
                        <span className="min-w-0">
                          <span className="block truncate text-[13px] font-medium text-ink">{me.name}</span>
                          <span className="block truncate text-[11px] text-ink-3">{me.title}</span>
                        </span>
                      </div>
                      {me.employee && !isStaff && (
                        <div className="border-t border-line py-1">
                          {[
                            { to: '/me', label: me.clocks ? 'My day and clock in' : 'My day', icon: 'clock' as const },
                            { to: '/me/leave', label: 'My leave', icon: 'sun' as const },
                            { to: '/me/claims', label: 'My claims', icon: 'receipt' as const },
                            ...(me.payroll ? [{ to: '/me/payslips', label: 'My payslips', icon: 'coins' as const }] : []),
                          ].map((l) => (
                            <button
                              key={l.to}
                              onClick={() => {
                                setMenuOpen(false)
                                navigate(l.to)
                              }}
                              className="flex w-full items-center gap-2 px-3 py-2 text-[12.5px] text-ink-2 transition-colors hover:bg-sunken hover:text-ink"
                            >
                              <Icon name={l.icon} className="h-3.5 w-3.5" />
                              {l.label}
                            </button>
                          ))}
                        </div>
                      )}
                      <div className="border-t border-line py-1">
                        {me.employee && (
                          <button
                            onClick={() => {
                              setMenuOpen(false)
                              navigate('/me/profile')
                            }}
                            className="flex w-full items-center gap-2 px-3 py-2 text-[12.5px] text-ink-2 transition-colors hover:bg-sunken hover:text-ink"
                          >
                            <Icon name="user" className="h-3.5 w-3.5" />
                            My details
                          </button>
                        )}
                        <button
                          onClick={() => {
                            signOut()
                            navigate('/')
                          }}
                          className="flex w-full items-center gap-2 px-3 py-2 text-[12.5px] text-ink-2 transition-colors hover:bg-sunken hover:text-ink"
                        >
                          <Icon name="logout" className="h-3.5 w-3.5" />
                          Sign out
                        </button>
                      </div>
                    </motion.div>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-line bg-surface/85 px-4 py-1.5 backdrop-blur-md sm:px-6">
          <LiveDot label="Sample data" />
          <span className="text-[11.5px] text-ink-2">{place}</span>
          <span className="readout hidden text-[11.5px] text-ink-3 sm:inline">{formatDate(ctx.today)}</span>
          {!capability.canEdit && (
            <Badge tone="neutral" icon="eye">
              View only
            </Badge>
          )}
          {waiting > 0 && (
            <button
              onClick={() => navigate('/home')}
              className="ml-auto inline-flex items-center gap-1.5 text-[11.5px] font-medium text-ink-2 hover:text-ink"
            >
              Waiting for you <Count n={waiting} />
            </button>
          )}
        </div>
      </header>

      <main className="min-w-0 flex-1 px-4 py-5 sm:px-6 sm:py-7">
        <Outlet />
      </main>

      <footer className="no-print z-30 flex flex-wrap items-center gap-x-4 gap-y-1 bg-grad-command px-4 py-2 text-[11px] text-white/85 sm:px-6">
        <span className="inline-flex items-center gap-1.5 font-medium text-white">
          <BrandLogo className="w-[64px]" />
          People &amp; HR
        </span>
        <span>Sample data in this browser only. Salaries, IC numbers and birthdays are invented.</span>
        <button
          onClick={() => setResetOpen(true)}
          className="ml-auto inline-flex items-center gap-1.5 rounded-full border border-white/30 px-2.5 py-0.5 transition-colors hover:bg-white/15 hover:text-white"
        >
          <Icon name="refresh" className="h-3 w-3" />
          Refresh sample data
        </button>
      </footer>

      <Modal
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        title="Refresh the sample data?"
        subtitle="Everything goes back to the sample as it stands today."
        footer={
          <>
            <Button variant="ghost" onClick={() => setResetOpen(false)}>
              Keep my changes
            </Button>
            <Button
              variant="primary"
              icon="refresh"
              onClick={() => {
                useData.getState().resetSample()
                setResetOpen(false)
                push('Sample data refreshed for today.', 'good')
                navigate(isStaff ? '/me' : '/home')
              }}
            >
              Refresh sample data
            </Button>
          </>
        }
      >
        <p className="text-[13px] leading-relaxed text-ink-2">
          {state.dirty
            ? 'The approvals, clock ins and changes made in this browser will be cleared. Nothing anywhere else is affected.'
            : 'Nothing has been changed in this browser yet, so nothing will be lost.'}
        </p>
      </Modal>
    </div>
  )
}
