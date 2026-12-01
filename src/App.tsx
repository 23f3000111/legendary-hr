import type { ReactNode } from 'react'
import { HashRouter, Link, Navigate, Route, Routes, useParams } from 'react-router-dom'
import { AppShell } from './components/layout/AppShell'
import { ToastHost } from './components/ui/Toast'
import { Login } from './pages/Login'
import { HomePage } from './pages/home/HomePage'
import { MyToday } from './pages/me/MyToday'
import { MyRoster } from './pages/me/MyRoster'
import { MyLeave } from './pages/me/MyLeave'
import { MyClaims } from './pages/me/MyClaims'
import { MyPayslips } from './pages/me/MyPayslips'
import { MyProfile } from './pages/me/MyProfile'
import { PeoplePage } from './pages/people/PeoplePage'
import { PersonPage } from './pages/people/PersonPage'
import { RosterPage } from './pages/roster/RosterPage'
import { AttendancePage } from './pages/attendance/AttendancePage'
import { LeavePage } from './pages/leave/LeavePage'
import { ClaimsPage } from './pages/claims/ClaimsPage'
import { PayrollPage } from './pages/payroll/PayrollPage'
import { RunPage } from './pages/payroll/RunPage'
import { PayslipPage } from './pages/payroll/PayslipPage'
import { OnboardingPage } from './pages/onboarding/OnboardingPage'
import { NoticesPage } from './pages/notices/NoticesPage'
import { ReportsPage } from './pages/reports/ReportsPage'
import { ActivityPage } from './pages/activity/ActivityPage'
import { SettingsPage } from './pages/settings/SettingsPage'
import { LoginsPage } from './pages/settings/LoginsPage'
import { useMe } from './store/useAuth'
import { can, type Capability } from './domain/access'
import type { Person } from './domain/types'
import { HOME } from './domain/access'
import { Panel } from './components/ui/Panel'
import { EmptyState } from './components/ui/DataTable'
import { buttonClasses } from './components/ui/Button'

/** Signed in, or back to the sign in screen. */
function RequireAuth({ children }: { children: ReactNode }) {
  const me = useMe()
  if (!me) return <Navigate to="/" replace />
  return <>{children}</>
}

/** A page outside this person's work explains itself rather than showing nothing. */
function Guard({ allow, children }: { allow: (c: Capability, me: Person) => boolean; children: ReactNode }) {
  const me = useMe()
  if (!me) return <Navigate to="/" replace />
  if (!allow(can(me.role), me)) {
    return (
      <Panel className="mx-auto max-w-lg">
        <EmptyState
          icon="lock"
          title="This page is not part of your work"
          body="Your role does not open it. If you think it should, ask Chloe or Imran."
          action={
            <Link to={HOME[me.role]} className={buttonClasses('secondary')}>
              Back to my home
            </Link>
          }
        />
      </Panel>
    )
  }
  return <>{children}</>
}

const all = (c: Capability) => c.viewAll
const pay = (c: Capability) => c.seePay && c.viewAll
const employee = (_c: Capability, me: Person) => me.employee

function PersonRoute() {
  const { id } = useParams()
  return (
    <Guard allow={(c, me) => c.viewAll || me.id === id}>
      <PersonPage />
    </Guard>
  )
}

function NotFound() {
  const me = useMe()
  return (
    <Panel className="mx-auto max-w-lg">
      <EmptyState
        icon="search"
        title="There is no page here"
        body="The address may be out of date. Your home has everything you use."
        action={
          <Link to={me ? HOME[me.role] : '/'} className={buttonClasses('secondary')}>
            Go home
          </Link>
        }
      />
    </Panel>
  )
}

export function App() {
  return (
    <HashRouter>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route
          element={
            <RequireAuth>
              <AppShell />
            </RequireAuth>
          }
        >
          <Route path="/home" element={<Guard allow={all}><HomePage /></Guard>} />
          <Route path="/me" element={<Guard allow={employee}><MyToday /></Guard>} />
          <Route path="/me/roster" element={<Guard allow={employee}><MyRoster /></Guard>} />
          <Route path="/me/leave" element={<Guard allow={employee}><MyLeave /></Guard>} />
          <Route path="/me/claims" element={<Guard allow={employee}><MyClaims /></Guard>} />
          <Route path="/me/payslips" element={<Guard allow={employee}><MyPayslips /></Guard>} />
          <Route path="/me/payslips/:month" element={<Guard allow={employee}><PayslipPage self /></Guard>} />
          <Route path="/me/profile" element={<Guard allow={employee}><MyProfile /></Guard>} />
          <Route path="/people" element={<Guard allow={all}><PeoplePage /></Guard>} />
          <Route path="/people/:id" element={<PersonRoute />} />
          <Route path="/roster" element={<Guard allow={all}><RosterPage /></Guard>} />
          <Route path="/attendance" element={<Guard allow={all}><AttendancePage /></Guard>} />
          <Route path="/leave" element={<Guard allow={all}><LeavePage /></Guard>} />
          <Route path="/claims" element={<Guard allow={all}><ClaimsPage /></Guard>} />
          <Route path="/payroll" element={<Guard allow={pay}><PayrollPage /></Guard>} />
          <Route path="/payroll/:month" element={<Guard allow={pay}><RunPage /></Guard>} />
          <Route path="/payroll/:month/:personId" element={<Guard allow={pay}><PayslipPage /></Guard>} />
          <Route path="/onboarding" element={<Guard allow={all}><OnboardingPage /></Guard>} />
          <Route path="/notices" element={<NoticesPage />} />
          <Route path="/reports" element={<Guard allow={all}><ReportsPage /></Guard>} />
          <Route path="/activity" element={<Guard allow={(c) => c.viewActivity}><ActivityPage /></Guard>} />
          <Route path="/settings" element={<Guard allow={all}><SettingsPage /></Guard>} />
          <Route path="/logins" element={<Guard allow={(c) => c.manageLogins || c.viewActivity}><LoginsPage /></Guard>} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
      <ToastHost />
    </HashRouter>
  )
}
