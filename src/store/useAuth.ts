/**
 * Who is signed in. Username and password as in the CRM; this build checks
 * the CRM's demo password rule, since there is no server yet.
 */
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { demoPassword } from '../data/people'
import { can, type Capability } from '../domain/access'
import type { Person } from '../domain/types'
import { useData } from './useData'
import { personOf } from './selectors'

interface AuthState {
  userId: string | null
  /** An error to show, or null when signed in. */
  signIn: (username: string, password: string) => string | null
  signInAs: (id: string) => void
  signOut: () => void
}

export const useAuth = create<AuthState>()(
  persist(
    (set) => ({
      userId: null,
      signIn: (username, password) => {
        const name = username.trim().toLowerCase()
        const person = useData.getState().people.find((p) => p.username === name && p.status !== 'left')
        if (!person || password !== demoPassword(person.username)) {
          return 'That username and password do not match. Check both and try again.'
        }
        set({ userId: person.id })
        useData.getState().noteSignIn(person.id)
        return null
      },
      signInAs: (id) => {
        set({ userId: id })
        useData.getState().noteSignIn(id)
      },
      signOut: () => set({ userId: null }),
    }),
    { name: 'legendary-hr-session-v1' },
  ),
)

export function useMe(): Person | null {
  const userId = useAuth((s) => s.userId)
  const people = useData((s) => s.people)
  if (!userId) return null
  return people.find((p) => p.id === userId) ?? null
}

/** The signed-in person, outside React. */
export const currentUser = (): Person | null => {
  const id = useAuth.getState().userId
  return id ? (personOf(useData.getState(), id) ?? null) : null
}

export function useCan(): Capability {
  const me = useMe()
  return can(me?.role ?? 'promoter')
}
