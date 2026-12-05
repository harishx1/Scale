import { api } from './api'
import type { Prefs, Profile, User } from './types'
import { useAuth } from '../state/auth'

export function persistPrefs(patch: Partial<Prefs>): Prefs {
  const current = useAuth.getState().prefs
  const next = { ...current, ...patch }
  useAuth.getState().setPrefs(next)
  api.put<Prefs>('/prefs', { settings: next }).catch(() => {
    /* preference sync failures should never block the UI */
  })
  return next
}

export async function changeProfile(profile: Profile): Promise<User> {
  const user = await api.patch<User>('/auth/profile', { profile })
  useAuth.getState().setUser(user)
  return user
}
