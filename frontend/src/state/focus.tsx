import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'

import { api, ApiError } from '../lib/api'
import { parseServerDate } from '../lib/format'
import type { FocusSession } from '../lib/types'
import { useAuth } from './auth'
import { useUi } from './ui'

interface FocusContextValue {
  session: FocusSession | null
  remaining: number
  elapsed: number
  completed: boolean
  loading: boolean
  start: (durationSec: number, unitId?: number | null, goal?: string) => Promise<FocusSession | null>
  pause: () => Promise<void>
  resume: () => Promise<void>
  end: () => Promise<FocusSession | null>
  complete: () => Promise<FocusSession | null>
  refresh: () => Promise<void>
}

const FocusContext = createContext<FocusContextValue | null>(null)

function computeElapsed(session: FocusSession, now: number): number {
  let elapsed = session.elapsed_sec
  if (session.status === 'running' && session.last_resumed_at) {
    elapsed += Math.max(0, (now - parseServerDate(session.last_resumed_at)) / 1000)
  }
  return elapsed
}

export function FocusProvider({ children }: { children: ReactNode }) {
  const token = useAuth((state) => state.token)
  const toast = useUi((state) => state.toast)
  const [session, setSession] = useState<FocusSession | null>(null)
  const [now, setNow] = useState(Date.now())
  const [loading, setLoading] = useState(false)
  const completedGuard = useRef<number | null>(null)

  useEffect(() => {
    const interval = window.setInterval(() => setNow(Date.now()), 500)
    return () => window.clearInterval(interval)
  }, [])

  const refresh = useCallback(async () => {
    if (!token) {
      setSession(null)
      return
    }
    try {
      const result = await api.get<{ session: FocusSession | null }>('/focus/active')
      setSession(result.session)
    } catch {
      /* offline or unauthorised — leave the current state untouched */
    }
  }, [token])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const start = useCallback(
    async (durationSec: number, unitId?: number | null, goal?: string) => {
      setLoading(true)
      try {
        const created = await api.post<FocusSession>('/focus', {
          unit_id: unitId ?? null,
          goal: goal ?? '',
          duration_sec: durationSec,
        })
        setSession(created)
        setNow(Date.now())
        completedGuard.current = null
        return created
      } catch (error) {
        toast(error instanceof ApiError ? error.message : 'Could not start the focus session.', 'error')
        return null
      } finally {
        setLoading(false)
      }
    },
    [toast],
  )

  const patch = useCallback(
    async (action: 'pause' | 'resume' | 'end' | 'complete') => {
      if (!session) return null
      try {
        const updated = await api.patch<FocusSession>(`/focus/${session.id}`, { action })
        if (action === 'end' || action === 'complete') {
          setSession(null)
        } else {
          setSession(updated)
        }
        setNow(Date.now())
        return updated
      } catch (error) {
        toast(error instanceof ApiError ? error.message : 'Could not update the timer.', 'error')
        return null
      }
    },
    [session, toast],
  )

  const elapsed = session ? computeElapsed(session, now) : 0
  const remaining = session ? Math.max(0, session.duration_sec - elapsed) : 0
  const completed = Boolean(session && remaining <= 0)

  useEffect(() => {
    if (!session || !completed || completedGuard.current === session.id) return
    completedGuard.current = session.id
    if (session.status === 'running') {
      void api.patch<FocusSession>(`/focus/${session.id}`, { action: 'complete' }).then(() => {
        setSession((current) => (current && current.id === session.id ? { ...current, status: 'completed' } : current))
      }).catch(() => {})
    }
  }, [completed, session])

  const value = useMemo<FocusContextValue>(
    () => ({
      session,
      remaining,
      elapsed,
      completed,
      loading,
      start,
      pause: async () => {
        await patch('pause')
      },
      resume: async () => {
        await patch('resume')
      },
      end: async () => patch('end'),
      complete: async () => patch('complete'),
      refresh,
    }),
    [session, remaining, elapsed, completed, loading, start, patch, refresh],
  )

  return <FocusContext.Provider value={value}>{children}</FocusContext.Provider>
}

export function useFocus(): FocusContextValue {
  const context = useContext(FocusContext)
  if (!context) throw new Error('useFocus must be used inside FocusProvider')
  return context
}
