import { create } from 'zustand'
import { persist } from 'zustand/middleware'

import { defaultPrefs } from '../lib/profile'
import type { Prefs, User } from '../lib/types'

interface AuthState {
  token: string | null
  user: User | null
  prefs: Prefs
  setAuth: (token: string, user: User) => void
  setUser: (user: User) => void
  setPrefs: (prefs: Prefs) => void
  logout: () => void
}

export const useAuth = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      prefs: defaultPrefs('adhd'),
      setAuth: (token, user) => set({ token, user, prefs: user.prefs }),
      setUser: (user) => set({ user, prefs: user.prefs }),
      setPrefs: (prefs) => set({ prefs }),
      logout: () => set({ token: null, user: null, prefs: defaultPrefs('adhd') }),
    }),
    { name: 'scale-auth' },
  ),
)
