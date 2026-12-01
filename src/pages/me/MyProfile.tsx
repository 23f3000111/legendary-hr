import { PageHeader } from '../../components/ui/PageHeader'
import { useMe } from '../../store/useAuth'
import { PersonDetails } from '../people/PersonPage'

/** The person's own record, the same as Clara sees it, without the controls. */
export function MyProfile() {
  const me = useMe()!
  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <PageHeader title="My details" meta="What the company holds about you. Ask Clara to change anything here." />
      <PersonDetails person={me} self />
    </div>
  )
}
