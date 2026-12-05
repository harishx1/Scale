import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Check, ShieldCheck } from 'lucide-react'

import { Logo } from '../../components/Logo'
import { PROFILES, PROFILE_ORDER } from '../../lib/profile'

export function AuthLayout({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string
  subtitle: string
  children: ReactNode
  footer: ReactNode
}) {
  return (
    <div className="grid min-h-screen bg-bg lg:grid-cols-[1.05fr_0.95fr]">
      <main className="flex flex-col px-5 py-6 sm:px-10 lg:px-16">
        <div className="flex items-center justify-between">
          <Link to="/" aria-label="Scale home">
            <Logo />
          </Link>
          <Link to="/" className="btn-ghost btn-sm">
            <ArrowLeft size={14} /> Back home
          </Link>
        </div>

        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-md">
            <h1 className="font-display text-3xl tracking-tight text-ink sm:text-[2.4rem]">{title}</h1>
            <p className="mt-2 text-sm leading-relaxed text-muted">{subtitle}</p>
            <div className="mt-8">{children}</div>
            <div className="mt-6 text-sm text-muted">{footer}</div>
          </div>
        </div>

        <p className="text-[11px] text-muted">
          Scale is a learning support tool, not a medical, diagnostic or therapeutic service.
        </p>
      </main>

      <aside className="relative hidden overflow-hidden bg-primary p-10 text-primary-ink lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute inset-0 opacity-[0.09]" aria-hidden>
          <svg width="100%" height="100%">
            <defs>
              <pattern id="auth-grid" width="42" height="42" patternUnits="userSpaceOnUse">
                <path d="M42 0H0v42" fill="none" stroke="currentColor" strokeWidth="1" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#auth-grid)" />
          </svg>
        </div>

        <div className="relative">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/25 px-3 py-1 text-xs font-medium">
            <ShieldCheck size={13} /> Private, personal learning
          </span>
          <blockquote className="mt-8 max-w-md font-display text-3xl leading-snug">
            “The educational content stays the same, but the learning experience adapts to the student.”
          </blockquote>
          <p className="mt-4 max-w-sm text-sm text-white/75">
            One account, one primary learning profile, and complete control over the accessibility settings that matter
            to you.
          </p>
        </div>

        <div className="relative mt-10 space-y-3">
          {PROFILE_ORDER.map((key) => {
            const profile = PROFILES[key]
            return (
              <div key={key} className="flex items-center gap-3 rounded-2xl border border-white/15 bg-white/10 px-4 py-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/15 text-xs font-semibold">
                  {profile.label.slice(0, 2)}
                </span>
                <div className="flex-1">
                  <p className="text-sm font-semibold">{profile.label}</p>
                  <p className="text-xs text-white/65">{profile.tagline}</p>
                </div>
                <Check size={15} className="text-white/70" />
              </div>
            )
          })}
          <p className="pt-2 text-[11px] text-white/60">
            Choose exactly one profile at sign-up. You can change it later in settings.
          </p>
        </div>
      </aside>
    </div>
  )
}

export function FormError({ message }: { message: string | null }) {
  if (!message) return null
  return (
    <div role="alert" className="alert-danger mb-4 rounded-xl border px-3.5 py-2.5 text-sm">
      {message}
    </div>
  )
}
