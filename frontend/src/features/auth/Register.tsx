import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowRight, Check, Eye, EyeOff, KeyRound, Mail, UserRound } from 'lucide-react'

import { api, ApiError } from '../../lib/api'
import { PROFILES, PROFILE_ORDER } from '../../lib/profile'
import type { Profile, User } from '../../lib/types'
import { useAuth } from '../../state/auth'
import { useUi } from '../../state/ui'
import { Button } from '../../components/ui'
import { AuthLayout, FormError } from './AuthLayout'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function Register() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const setAuth = useAuth((state) => state.setAuth)
  const toast = useUi((state) => state.toast)

  const initialProfile = (searchParams.get('profile') as Profile | null) ?? null
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [profile, setProfile] = useState<Profile | null>(
    initialProfile && PROFILE_ORDER.includes(initialProfile) ? initialProfile : null,
  )
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    setError(null)

    if (!username.trim() || username.trim().length < 2) return setError('Please enter a username of at least 2 characters.')
    if (!EMAIL_RE.test(email.trim())) return setError('Please enter a valid email address.')
    if (password.length < 8) return setError('Your password must be at least 8 characters long.')
    if (password !== confirmPassword) return setError('The two passwords do not match.')
    if (!profile) return setError('Choose one learning profile to personalise your experience.')

    setLoading(true)
    try {
      const result = await api.post<{ token: string; user: User }>('/auth/register', {
        username: username.trim(),
        email: email.trim(),
        password,
        confirm_password: confirmPassword,
        profile,
      })
      setAuth(result.token, result.user)
      toast('Your learning space is ready.', 'success')
      navigate('/app/dashboard')
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not create your account. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout
      title="Create your learning space"
      subtitle="Choose how you learn best. This is a preference — not a diagnosis — and you can change it at any time."
      footer={
        <span>
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-primary hover:underline">
            Log in
          </Link>
        </span>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <FormError message={error} />

        <div>
          <label htmlFor="username" className="label">Username</label>
          <div className="relative">
            <UserRound size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input
              id="username"
              className="field pl-9"
              placeholder="How should we address you?"
              autoComplete="username"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
            />
          </div>
        </div>

        <div>
          <label htmlFor="email" className="label">Email address</label>
          <div className="relative">
            <Mail size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input
              id="email"
              type="email"
              className="field pl-9"
              placeholder="you@example.com"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="password" className="label">Password</label>
            <div className="relative">
              <KeyRound size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                className="field pl-9 pr-9"
                placeholder="At least 8 characters"
                autoComplete="new-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-md text-muted hover:text-ink"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
              </button>
            </div>
          </div>
          <div>
            <label htmlFor="confirm" className="label">Confirm password</label>
            <input
              id="confirm"
              type={showPassword ? 'text' : 'password'}
              className="field"
              placeholder="Repeat password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
            />
          </div>
        </div>

        <fieldset>
          <legend className="label">Learning profile</legend>
          <div className="grid gap-2 sm:grid-cols-3">
            {PROFILE_ORDER.map((key) => {
              const meta = PROFILES[key]
              const selected = profile === key
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setProfile(key)}
                  aria-pressed={selected}
                  className={`relative rounded-xl border p-3 text-left transition-all ${
                    selected ? 'border-primary bg-primary-soft' : 'border-line bg-surface hover:bg-surface-2'
                  }`}
                >
                  <span className="flex items-center justify-between">
                    <span className="text-sm font-semibold">{meta.label}</span>
                    <span
                      className={`flex h-4 w-4 items-center justify-center rounded-full border ${
                        selected ? 'border-primary bg-primary text-primary-ink' : 'border-line'
                      }`}
                    >
                      {selected ? <Check size={10} /> : null}
                    </span>
                  </span>
                  <span className="mt-1 block text-[11px] leading-snug text-muted">{meta.tagline}</span>
                </button>
              )
            })}
          </div>
          <p className="mt-2 text-[11px] text-muted">Select exactly one. This only configures your learning environment.</p>
        </fieldset>

        <Button type="submit" className="w-full" loading={loading} iconRight={ArrowRight}>
          Create account
        </Button>
      </form>
    </AuthLayout>
  )
}
