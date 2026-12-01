import { Navigate } from 'react-router-dom'
import { useMe } from '../../store/useAuth'
import { LeadershipHome } from './LeadershipHome'
import { OpsHome } from './OpsHome'
import { HrHome } from './HrHome'
import { FinanceHome } from './FinanceHome'
import { ItHome } from './ItHome'

/** Each role lands on the screen that answers its first question of the day. */
export function HomePage() {
  const me = useMe()
  if (!me) return null
  switch (me.role) {
    case 'md':
    case 'director':
      return <LeadershipHome />
    case 'ops':
      return <OpsHome />
    case 'pa':
      return <HrHome />
    case 'finance':
      return <FinanceHome />
    case 'it':
      return <ItHome />
    default:
      return <Navigate to="/me" replace />
  }
}
