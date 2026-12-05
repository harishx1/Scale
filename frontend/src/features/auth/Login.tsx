import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, Eye, EyeOff, KeyRound, Mail } from 'lucide-react'

import { api, ApiError } from '../../lib/api'
import { PROFILES } from '../../lib/profile'
import type { Profile, User } from '../../lib/types'
import { useAuth } from '../../state/auth'
import { useUi } from '../../state/ui'
import { Button, Modal } from '../../components/ui'
import { AuthLayout, FormError } from './AuthLayout'

const DEMO_ACCOUNTS: Array<{ profile: Profile; email: string }> = [
  { profile: 'adhd', email: 'adhd@scale.demo' },
  { profile: 'dyslexia', email: 'dyslexia@scale.demo' },
  { profile: 'autism', email: 'autism@scale.demo' },
]

export function Login() {
  const navigate = useNavigate()
  const setAuth = useAuth((state) => state.setAuth)
  const toast = useUi((state) => state.toast)

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [demoLoading, setDemoLoading] = useState<Profile | null>(null)
  const [resetOpen, setResetOpen] = useState(false)
  const [resetEmail, setResetEmail] = useState('')

  async function signIn(withEmail: string, withPassword: string) {
    setError(null)
    setLoading(true)
    try {
      const result = await api.post<{ token: string; user: User }>('/auth/login', {
        email: withEmail,
        password: withPassword,
      })
      setAuth(result.token, result.user)
      toast(`Welcome back, ${result.user.username.split('—')[0].trim() || result.user.username}`, 'success')
      navigate('/app/dashboard')
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not log in. Please try again.')
    } finally {
      setLoading(false)
      setDemoLoading(null)
    }
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    if (!email.trim() || !password) {
      setError('Enter your email address and password.')
      return
    }
    await signIn(email.trim(), password)
  }

  async function demoLogin(profile: Profile) {
    const account = DEMO_ACCOUNTS.find((item) => item.profile === profile)
    if (!account) return
    setDemoLoading(profile)
    await signIn(account.email, 'scale1234')
  }

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Log in to continue where you left off. Your profile, preferences and progress are waiting."
      footer={
        <span>
          New to Scale?{' '}
          <Link to="/register" className="font-semibold text-primary hover:underline">
            Create an account
          </Link>
        </span>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <FormError message={error} />
        <div>
          <label htmlFor="email" className="label">Email address</label>
          <div className="relative">
            <Mail size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input
              id="email"
              type="email"
              autoComplete="email"
              className="field pl-9"
              placeholder="you@example.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </div>
        </div>
        <div>
          <div className="flex items-center justify-between">
            <label htmlFor="password" className="label">Password</label>
            <button type="button" onClick={() => setResetOpen(true)} className="mb-1.5 text-xs font-medium text-primary hover:underline">
              Forgot password?
            </button>
          </div>
          <div className="relative">
            <KeyRound size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input
              id="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              className="field pl-9 pr-10"
              placeholder="Your password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-md text-muted hover:text-ink"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
            </button>
          </div>
        </div>
        <Button type="submit" className="w-full" loading={loading} iconRight={ArrowRight}>
          Log in
        </Button>
      </form>

      <div className="mt-7">
        <div className="mb-3 flex items-center gap-3 text-[11px] font-medium uppercase tracking-wider text-muted">
          <span className="h-px flex-1 bg-line" /> Try a demo account <span className="h-px flex-1 bg-line" />
        </div>
        <div className="grid gap-2 sm:grid-cols-3">
          {DEMO_ACCOUNTS.map(({ profile }) => (
            <button
              key={profile}
              type="button"
              onClick={() => demoLogin(profile)}
              disabled={demoLoading !== null}
              className="group flex items-center justify-center gap-2 rounded-xl border border-line bg-surface px-3 py-2.5 text-xs font-semibold transition-colors hover:bg-surface-2 disabled:opacity-60"
            >
              <span className="h-2 w-2 rounded-full" style={{ background: PROFILES[profile].color }} />
              {demoLoading === profile ? 'Opening…' : PROFILES[profile].label}
            </button>
          ))}
        </div>
        <p className="mt-2 text-center text-[11px] text-muted">
          Demo password: <span className="font-mono">scale1234</span>
        </p>
      </div>

      <Modal
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        title="Password reset"
        footer={
          <>
            <Button variant="ghost" onClick={() => setResetOpen(false)}>Cancel</Button>
            <Button
              onClick={() => {
                toast(
                  resetEmail.trim()
                    ? 'If an account exists for that email, a reset link would be sent. This demo uses local accounts.'
                    : 'Enter the email address linked to your account.',
                  'info',
                )
                if (resetEmail.trim()) setResetOpen(false)
              }}
            >
              Send reset link
            </Button>
          </>
        }
      >
        <p className="text-sm text-muted">
          Enter your email address. In this demo build, password resets are handled locally rather than by email.
        </p>
        <input
          type="email"
          className="field mt-4"
          placeholder="you@example.com"
          value={resetEmail}
          onChange={(event) => setResetEmail(event.target.value)}
          aria-label="Email address for password reset"
        />
      </Modal>
    </AuthLayout>
  )
}
