import { useEffect } from 'react'
import {
  BrowserRouter,
  Link,
  Navigate,
  Route,
  Routes,
  useLocation,
} from 'react-router-dom'
import { ArrowLeft, Compass } from 'lucide-react'

import { Logo } from './components/Logo'
import { ToastHost } from './components/ToastHost'
import { Button } from './components/ui'
import { AppLayout } from './features/app/AppLayout'
import { RequireAuth } from './features/app/RequireAuth'
import { Login } from './features/auth/Login'
import { Register } from './features/auth/Register'
import { Dashboard } from './features/dashboard/Dashboard'
import { Landing } from './features/landing/Landing'
import { Library } from './features/library/Library'
import { ProgressPage } from './features/progress/ProgressPage'
import { QuizPage } from './features/quiz/QuizPage'
import { Settings } from './features/settings/Settings'
import { Workspace } from './features/workspace/Workspace'
import { api } from './lib/api'
import type { User } from './lib/types'
import { useAuth } from './state/auth'
import { FocusProvider } from './state/focus'

function PreferenceEffects() {
  const prefs = useAuth((state) => state.prefs)

  useEffect(() => {
    const root = document.documentElement
    root.dataset.theme = prefs.theme
    root.dataset.motion = prefs.reduceMotion ? 'reduce' : 'full'
    root.dataset.lowStim = String(prefs.lowStimulation)
    root.dataset.readingFont = prefs.fontFamily
    root.style.setProperty('--reading-scale', String(prefs.fontSize))
    root.style.setProperty('--reading-lh', String(prefs.lineSpacing))
    root.style.setProperty('--reading-para', String(prefs.paragraphSpacing))
    root.style.colorScheme = prefs.theme === 'dark' ? 'dark' : 'light'
  }, [prefs])

  return null
}

function SessionRefresh() {
  const token = useAuth((state) => state.token)
  const setUser = useAuth((state) => state.setUser)

  useEffect(() => {
    if (!token) return
    let active = true
    api
      .get<User>('/auth/me')
      .then((user) => {
        if (active) setUser(user)
      })
      .catch(() => {
        /* token expiry is handled centrally by the API layer */
      })
    return () => {
      active = false
    }
  }, [token, setUser])

  return null
}

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    if (!window.location.hash) window.scrollTo({ top: 0, behavior: 'auto' })
  }, [pathname])
  return null
}

function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-bg px-5 text-center">
      <Logo />
      <h1 className="mt-8 font-display text-3xl tracking-tight">This page does not exist.</h1>
      <p className="mt-2 max-w-md text-sm text-muted">
        The link may be out of date. Head back to your learning space and everything will still be where you left it.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <Link to="/app/dashboard" className="btn-primary px-5 py-3">
          <Compass size={16} /> Go to dashboard
        </Link>
        <Link to="/" className="btn-secondary px-5 py-3">
          <ArrowLeft size={15} /> Home
        </Link>
      </div>
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <PreferenceEffects />
      <SessionRefresh />
      <ScrollToTop />
      <FocusProvider>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          <Route
            path="/app"
            element={
              <RequireAuth>
                <AppLayout />
              </RequireAuth>
            }
          >
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="library" element={<Library />} />
            <Route path="workspace/:unitId" element={<Workspace />} />
            <Route path="practice" element={<QuizPage />} />
            <Route path="practice/:unitId" element={<QuizPage />} />
            <Route path="progress" element={<ProgressPage />} />
            <Route path="settings" element={<Settings />} />
          </Route>

          <Route path="*" element={<NotFound />} />
        </Routes>
        <ToastHost />
      </FocusProvider>
    </BrowserRouter>
  )
}
