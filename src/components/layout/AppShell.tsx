import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Icon } from '../ui/icons'
import { BrandLogo, BrandMark } from '../ui/Brand'
import { Count, LiveDot } from '../ui/Badge'
import { Avatar } from '../ui/Avatar'
import { NAV, type NavItem } from './nav'
import { Bell } from './Bell'
import { CommandPalette, usePaletteHotkey } from './CommandPalette'
import { useAuth, useCan, useMe } from '../../store/useAuth'
import { useData } from '../../store/useData'
import { pendingFor } from '../../store/selectors'
import { useCtx } from '../../lib/hooks'
import { ROLE_LABEL } from '../../data/people'
import { useToasts } from '../ui/Toast'
import { Modal } from '../ui/Modal'
import { Button } from '../ui/Button'

/** A floating white pill: the shape every piece of the top bar takes. */
const FLOAT = 'bg-surface/85 shadow-glass ring-1 ring-white/70 backdrop-blur-xl'

function NavPill({ item, badge, group }: { item: NavItem; badge?: number; group: string }) {
  return (
    <NavLink
      to={item.to}
      end={item.end}
      className={({ isActive }) =>
        `relative flex h-9 shrink-0 items-center gap-1.5 rounded-full px-4 text-[13.5px] font-medium transition-colors duration-200 ${
          isActive ? 'text-white' : 'text-ink-2 hover:text-ink'
        }`
      }
    >
      {({ isActive }) => (
        <>
          {isActive && (
            <motion.span
              layoutId={`nav-pill-${group}`}
              className="absolute inset-0 rounded-full bg-[#1E1B16]"
              transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
            />
          )}
          <span className="relative">{item.label}</span>
          {badge ? (
            <span className="relative">
              <Count n={badge} />
            </span>
          ) : null}
        </>
      )}
    </NavLink>
  )
}

/**
 * The room, as the client picked it: a top bar of floating pills (the mark, the
 * pages, settings, search, messages, the person) over a warm page, and a quiet
 * line at the foot saying this is sample data in this browser.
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
  const settings = items.find((i) => i.to === '/settings')
  const primary = items.filter((i) => !i.secondary && i.to !== '/settings')
  const secondary = items.filter((i) => i.secondary && i.to !== '/settings')
  const onSecondary = secondary.find((i) => pathname === i.to || pathname.startsWith(`${i.to}/`))
  const waiting = pendingFor(state, me.id, ctx).total
  const isStaff = me.role === 'promoter' || me.role === 'warehouse'
  const home = isStaff ? '/me' : '/home'
  const badgeFor = (item: NavItem) => (item.to === home && capability.canEdit ? waiting : 0)

  return (
    <div className="flex min-h-screen flex-col">
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />

      <header className="no-print sticky top-0 z-40 bg-gradient-to-b from-canvas/90 via-canvas/70 to-transparent backdrop-blur-[2px]">
        <div className="mx-auto flex w-full max-w-[1480px] items-center gap-2 px-4 pt-3 pb-2 sm:px-6 sm:pt-4">
          <NavLink to={home} className={`flex h-11 shrink-0 items-center gap-2.5 rounded-full py-1.5 pl-1.5 pr-4 ${FLOAT}`}>
            <BrandMark className="h-8 w-8" />
            <BrandLogo className="w-[88px]" />
            <span className="hidden text-[13px] text-ink-3 sm:inline">People</span>
          </NavLink>
          <span className={`hidden h-9 items-center rounded-full px-3.5 xl:inline-flex ${FLOAT}`}>
            <LiveDot label={capability.canEdit ? 'Sample data' : 'Sample data · view only'} />
          </span>

          <div className="ml-auto flex items-center gap-2">
            <nav aria-label="Pages" className={`hidden items-center gap-0.5 rounded-full p-1 lg:flex ${FLOAT}`}>
              {primary.map((item) => (
                <NavPill key={item.to} item={item} badge={badgeFor(item)} group="top" />
              ))}
              {secondary.length > 0 && (
                <div className="relative">
                  <button
                    onClick={() => setMoreOpen((v) => !v)}
                    aria-expanded={moreOpen}
                    className={`relative flex h-9 items-center gap-1 rounded-full px-4 text-[13.5px] font-medium transition-colors duration-200 ${
                      onSecondary ? 'bg-[#1E1B16] text-white' : 'text-ink-2 hover:text-ink'
                    }`}
                  >
                    {onSecondary ? onSecondary.label : 'More'}
                    <Icon name="chevronDown" className="h-3.5 w-3.5" />
                  </button>
                  <AnimatePresence>
                    {moreOpen && (
                      <>
                        <div className="fixed inset-0 z-10" onClick={() => setMoreOpen(false)} />
                        <motion.div
                          initial={{ opacity: 0, y: -6, scale: 0.98 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: -4, scale: 0.98 }}
                          transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                          className="absolute right-0 z-20 mt-2 w-[230px] overflow-hidden rounded-[22px] bg-surface p-1.5 shadow-lift ring-1 ring-line/70"
                        >
                          {secondary.map((item) => (
                            <NavLink
                              key={item.to}
                              to={item.to}
                              onClick={() => setMoreOpen(false)}
                              className={({ isActive }) =>
                                `flex items-center gap-2.5 rounded-full px-3 py-2 text-[13.5px] transition-colors hover:bg-sunken ${
                                  isActive ? 'bg-sunken text-ink' : 'text-ink-2 hover:text-ink'
                                }`
                              }
                            >
                              <Icon name={item.icon} className="h-4 w-4 shrink-0" />
                              {item.label}
                            </NavLink>
                          ))}
                        </motion.div>
                      </>
                    )}
                  </AnimatePresence>
                </div>
              )}
            </nav>

            {settings && (
              <NavLink
                to="/settings"
                className={({ isActive }) =>
                  `hidden h-11 items-center gap-2 rounded-full px-4 text-[13.5px] font-medium transition-colors lg:inline-flex ${
                    isActive ? 'bg-[#1E1B16] text-white' : `${FLOAT} text-ink-2 hover:text-ink`
                  }`
                }
              >
                <Icon name="gear" className="h-4 w-4" />
                Settings
              </NavLink>
            )}

            <button
              onClick={() => setPaletteOpen(true)}
              aria-label="Find a person or a page (Ctrl K)"
              title="Find (Ctrl K)"
              className={`flex h-11 w-11 items-center justify-center rounded-full text-ink-2 transition-colors hover:text-ink ${FLOAT}`}
            >
              <Icon name="search" className="h-[18px] w-[18px]" />
            </button>

            <Bell className={FLOAT} />

            <div className="relative">
              <button
                onClick={() => setMenuOpen((v) => !v)}
                aria-expanded={menuOpen}
                aria-label={`${me.name}, ${ROLE_LABEL[me.role]}`}
                className={`flex h-11 w-11 items-center justify-center rounded-full ${FLOAT}`}
              >
                <Avatar person={me} size="md" />
              </button>
              <AnimatePresence>
                {menuOpen && (
                  <>
                    <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} />
                    <motion.div
                      initial={{ opacity: 0, y: -6, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -4, scale: 0.98 }}
                      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                      className="absolute right-0 z-20 mt-2 w-[280px] overflow-hidden rounded-[22px] bg-surface p-1.5 shadow-lift ring-1 ring-line/70"
                    >
                      <div className="flex items-center gap-3 px-3 pt-2.5 pb-3">
                        <Avatar person={me} size="lg" />
                        <span className="min-w-0">
                          <span className="block truncate text-[15px] font-medium text-ink">{me.name}</span>
                          <span className="block truncate text-[12.5px] text-ink-3">{me.title}</span>
                        </span>
                      </div>
                      {me.employee && !isStaff && (
                        <div className="border-t border-line/70 py-1">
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
                              className="flex w-full items-center gap-2.5 rounded-full px-3 py-2 text-[13.5px] text-ink-2 transition-colors hover:bg-sunken hover:text-ink"
                            >
                              <Icon name={l.icon} className="h-4 w-4" />
                              {l.label}
                            </button>
                          ))}
                        </div>
                      )}
                      <div className="border-t border-line/70 pt-1">
                        {me.employee && (
                          <button
                            onClick={() => {
                              setMenuOpen(false)
                              navigate('/me/profile')
                            }}
                            className="flex w-full items-center gap-2.5 rounded-full px-3 py-2 text-[13.5px] text-ink-2 transition-colors hover:bg-sunken hover:text-ink"
                          >
                            <Icon name="user" className="h-4 w-4" />
                            My details
                          </button>
                        )}
                        <button
                          onClick={() => {
                            setMenuOpen(false)
                            setResetOpen(true)
                          }}
                          className="flex w-full items-center gap-2.5 rounded-full px-3 py-2 text-[13.5px] text-ink-2 transition-colors hover:bg-sunken hover:text-ink"
                        >
                          <Icon name="refresh" className="h-4 w-4" />
                          Refresh sample data
                        </button>
                        <button
                          onClick={() => {
                            signOut()
                            navigate('/')
                          }}
                          className="flex w-full items-center gap-2.5 rounded-full px-3 py-2 text-[13.5px] text-ink-2 transition-colors hover:bg-sunken hover:text-ink"
                        >
                          <Icon name="logout" className="h-4 w-4" />
                          Sign out
                        </button>
                      </div>
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* Below a laptop's width the pages sit on a row of their own and scroll sideways. */}
        <div className="mx-auto w-full max-w-[1480px] px-4 pb-2 sm:px-6 lg:hidden">
          <nav aria-label="Pages" className={`scroll-x flex gap-0.5 rounded-full p-1 ${FLOAT}`}>
            {[...primary, ...secondary, ...(settings ? [settings] : [])].map((item) => (
              <NavPill key={item.to} item={item} badge={badgeFor(item)} group="row" />
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full min-w-0 max-w-[1480px] flex-1 px-4 pt-3 pb-10 sm:px-6 sm:pt-5">
        <Outlet />
      </main>

      <footer className="no-print mx-auto flex w-full max-w-[1480px] flex-wrap items-center gap-x-4 gap-y-2 px-4 pb-6 text-[12.5px] text-ink-3 sm:px-6">
        <span className="inline-flex items-center gap-2 text-ink-2">
          <BrandLogo className="w-[64px]" />
          People &amp; HR
        </span>
        <span>Sample data in this browser only. Salaries, IC numbers and birthdays are invented; photos are AI-made stand-ins, not the staff.</span>
        <button
          onClick={() => setResetOpen(true)}
          className="ml-auto inline-flex items-center gap-1.5 rounded-full px-3 py-1 ring-1 ring-line-strong transition-colors hover:bg-surface hover:text-ink"
        >
          <Icon name="refresh" className="h-3.5 w-3.5" />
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
                navigate(home)
              }}
            >
              Refresh sample data
            </Button>
          </>
        }
      >
        <p className="text-[13.5px] leading-relaxed text-ink-2">
          {state.dirty
            ? 'The approvals, clock ins and changes made in this browser will be cleared. Nothing anywhere else is affected.'
            : 'Nothing has been changed in this browser yet, so nothing will be lost.'}
        </p>
      </Modal>
    </div>
  )
}
