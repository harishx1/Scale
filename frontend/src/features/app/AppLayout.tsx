import { useEffect } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  BarChart3,
  BookOpen,
  LayoutDashboard,
  LogOut,
  Moon,
  Pause,
  Play,
  Settings,
  Sparkles,
  Sun,
  Waves,
  X,
} from 'lucide-react'

import { Avatar } from '../../components/ui'
import { Logo } from '../../components/Logo'
import { formatClock } from '../../lib/format'
import { cx, greetLabel } from './layoutUtils'
import { PROFILES } from '../../lib/profile'
import { useAuth } from '../../state/auth'
import { useFocus } from '../../state/focus'
import { useUi } from '../../state/ui'
import { persistPrefs } from '../../lib/prefs'

const navItems = [
  { to: '/app/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/app/library', label: 'My learning', icon: BookOpen },
  { to: '/app/practice', label: 'Practice', icon: Sparkles },
  { to: '/app/progress', label: 'Progress', icon: BarChart3 },
  { to: '/app/settings', label: 'Settings', icon: Settings },
]

const titles: Record<string, string> = {
  '/app/dashboard': 'Dashboard',
  '/app/library': 'My learning',
  '/app/practice': 'Practice',
  '/app/progress': 'Learning progress',
  '/app/settings': 'Settings',
}

export function AppLayout() {
  const user = useAuth((state) => state.user)
  const prefs = useAuth((state) => state.prefs)
  const logout = useAuth((state) => state.logout)
  const { session, remaining, pause, resume } = useFocus()
  const focusMode = useUi((state) => state.focusMode)
  const setFocusMode = useUi((state) => state.setFocusMode)
  const navigate = useNavigate()
  const location = useLocation()

  useEffect(() => {
    if (!location.pathname.startsWith('/app/workspace')) setFocusMode(false)
  }, [location.pathname, setFocusMode])

  const profile = user ? PROFILES[user.profile] : null
  const title = location.pathname.startsWith('/app/workspace')
    ? 'Learning workspace'
    : location.pathname.startsWith('/app/practice')
      ? 'Practice'
      : titles[location.pathname] ?? 'Scale'

  const isDark = prefs.theme === 'dark'
  const timerActive = session && (session.status === 'running' || session.status === 'paused') && remaining > 0

  if (focusMode) {
    return (
      <div className="min-h-screen bg-bg">
        <div className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-surface px-4 py-3">
          <div className="flex items-center gap-2 text-sm font-medium">
            <span className="h-2 w-2 rounded-full bg-primary pulse-soft" />
            Distraction-free mode
          </div>
          <button className="btn-secondary btn-sm" onClick={() => setFocusMode(false)}>
            <X size={14} /> Exit focus mode
          </button>
        </div>
        <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
          <Outlet />
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-bg">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-line bg-surface lg:flex">
        <div className="flex h-16 items-center px-5">
          <NavLink to="/app/dashboard" aria-label="Scale dashboard">
            <Logo />
          </NavLink>
        </div>
        <nav className="flex-1 space-y-1 px-3 py-3" aria-label="Application">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/app/dashboard'}
              className={({ isActive }) =>
                cx(
                  'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
                  isActive ? 'bg-primary-soft text-primary' : 'text-muted hover:bg-surface-2 hover:text-ink',
                )
              }
            >
              <item.icon size={17} />
              {item.label}
            </NavLink>
          ))}
        </nav>

        {profile && user ? (
          <div className="border-t border-line p-3">
            <div className="flex items-center gap-3 rounded-xl bg-surface-2 px-3 py-2.5">
              <Avatar name={user.username} color={profile.color} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-ink">{user.username}</p>
                <p className="text-[11px] text-muted">{profile.label} profile</p>
              </div>
              <button
                className="rounded-lg p-1.5 text-muted transition-colors hover:bg-surface hover:text-ink"
                onClick={() => {
                  logout()
                  navigate('/')
                }}
                aria-label="Log out"
                title="Log out"
              >
                <LogOut size={16} />
              </button>
            </div>
            <p className="mt-2 px-1 text-[10px] leading-relaxed text-muted">
              Learning preferences can be changed any time in settings.
            </p>
          </div>
        ) : null}
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 border-b border-line glass">
          <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6">
            <div className="flex items-center gap-3">
              <NavLink to="/app/dashboard" className="lg:hidden" aria-label="Scale dashboard">
                <Logo compact />
              </NavLink>
              <div>
                <p className="text-[11px] font-medium uppercase tracking-wider text-muted">
                  {greetLabel()} {user ? `· ${user.username.split('—')[0].trim()}` : ''}
                </p>
                <h1 className="text-base font-semibold text-ink">{title}</h1>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                className="rounded-lg p-2 text-muted transition-colors hover:bg-surface-2 hover:text-ink"
                onClick={() => persistPrefs({ theme: isDark ? 'light' : 'dark' })}
                aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
                title={isDark ? 'Light theme' : 'Dark theme'}
              >
                {isDark ? <Sun size={17} /> : <Moon size={17} />}
              </button>
              <button
                className={cx(
                  'rounded-lg p-2 transition-colors hover:bg-surface-2',
                  prefs.reduceMotion ? 'bg-primary-soft text-primary' : 'text-muted hover:text-ink',
                )}
                onClick={() => persistPrefs({ reduceMotion: !prefs.reduceMotion })}
                aria-pressed={prefs.reduceMotion}
                aria-label="Toggle reduced motion"
                title={prefs.reduceMotion ? 'Reduced motion on' : 'Reduced motion off'}
              >
                <Waves size={17} />
              </button>
              {user ? <Avatar name={user.username} color={profile?.color} size={32} /> : null}
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-6xl px-4 pb-28 pt-6 sm:px-6 lg:pb-12">
          <Outlet />
        </main>
      </div>

      {/* Mobile navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface px-2 pb-[env(safe-area-inset-bottom)] lg:hidden" aria-label="Mobile">
        <div className="flex items-center justify-between">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/app/dashboard'}
              className={({ isActive }) =>
                cx(
                  'flex flex-1 flex-col items-center gap-1 py-2.5 text-[10px] font-medium',
                  isActive ? 'text-primary' : 'text-muted',
                )
              }
            >
              <item.icon size={19} />
              {item.label}
            </NavLink>
          ))}
        </div>
      </nav>

      {/* Floating focus timer */}
      {timerActive && session ? (
        <div className="fixed bottom-20 right-4 z-40 lg:bottom-6 lg:right-6">
          <div className="flex items-center gap-2 rounded-full border border-line bg-surface px-2 py-1.5 shadow-lift">
            <button
              onClick={() => navigate(session.unit_id ? `/app/workspace/${session.unit_id}` : '/app/dashboard')}
              className="flex items-center gap-2 rounded-full px-2.5 py-1 text-left"
              aria-label="Open focus session"
            >
              <span className={cx('h-2 w-2 rounded-full', session.status === 'paused' ? 'bg-accent' : 'bg-primary pulse-soft')} />
              <span className="font-mono text-sm font-semibold tabular-nums">{formatClock(remaining)}</span>
              <span className="hidden max-w-[9rem] truncate text-[11px] text-muted sm:block">{session.goal}</span>
            </button>
            <button
              className="rounded-full p-1.5 text-muted hover:bg-surface-2 hover:text-ink"
              onClick={() => (session.status === 'paused' ? resume() : pause())}
              aria-label={session.status === 'paused' ? 'Resume focus timer' : 'Pause focus timer'}
            >
              {session.status === 'paused' ? <Play size={14} /> : <Pause size={14} />}
            </button>
          </div>
        </div>
      ) : null}
    </div>
  )
}
