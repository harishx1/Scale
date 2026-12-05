import { useLayoutEffect, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import {
  ArrowRight,
  AudioLines,
  BookOpenCheck,
  Brain,
  CalendarCheck2,
  Check,
  Compass,
  Focus,
  HeartHandshake,
  Layers,
  Play,
  Sparkles,
  Volume2,
  Waves,
} from 'lucide-react'

import { HeroScene } from '../../components/HeroScene'
import { Logo } from '../../components/Logo'
import { PROFILES, PROFILE_ORDER, profileInk } from '../../lib/profile'
import { useAuth } from '../../state/auth'

gsap.registerPlugin(ScrollTrigger)

const features = [
  {
    icon: Layers,
    title: 'Smart content breakdown',
    body: 'Upload a chapter and Scale turns it into a clear sequence of short learning units — without dropping definitions or key facts.',
  },
  {
    icon: Focus,
    title: 'Focus sessions',
    body: 'Start a calm, timestamp-based focus timer that keeps your progress even if you navigate away or close the tab.',
  },
  {
    icon: Compass,
    title: 'Learning continuity',
    body: 'Every unit remembers where you stopped, what you covered and what comes next. Pick up without rebuilding context.',
  },
  {
    icon: Brain,
    title: 'AI knowledge checks',
    body: 'Practise with multiple choice, true/false and fill-in questions, get explanations, and see which concepts to revise.',
  },
  {
    icon: AudioLines,
    title: 'Synchronised read aloud',
    body: 'Listen to your material with word highlighting, adjustable speed and paragraph navigation — right in the browser.',
  },
  {
    icon: Waves,
    title: 'Sensory control',
    body: 'Reduce motion, turn off sounds, switch to a low-stimulation theme. The interface adapts to how you learn best.',
  },
]

const experiences = {
  adhd: {
    label: 'Focus',
    lines: ['One unit. One goal.', '10 min · 5 min break', 'Progress 2 of 6'],
    bar: 'w-2/5',
  },
  dyslexia: {
    label: 'Read',
    lines: ['Read aloud · 1.25×', 'Atkinson Hyperlegible', 'Reading ruler on'],
    bar: 'w-3/5',
  },
  autism: {
    label: 'Structure',
    lines: ['1 · Introduction', '2 · Mouth and oesophagus', '3 · Stomach'],
    bar: 'w-1/2',
  },
} as const

export function Landing() {
  const root = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()
  const user = useAuth((state) => state.user)
  const reduceMotion = useAuth((state) => state.prefs.reduceMotion)
  const theme = useAuth((state) => state.prefs.theme)

  useLayoutEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduceMotion || prefersReduced) return
    const context = gsap.context(() => {
      gsap.from('.hero-reveal', {
        y: 28,
        opacity: 0,
        duration: 0.85,
        stagger: 0.09,
        ease: 'power3.out',
      })
      gsap.utils.toArray<HTMLElement>('.reveal').forEach((element) => {
        gsap.from(element, {
          y: 34,
          opacity: 0,
          duration: 0.75,
          ease: 'power3.out',
          scrollTrigger: { trigger: element, start: 'top 88%', once: true },
        })
      })
    }, root)
    return () => context.revert()
  }, [reduceMotion])

  return (
    <div ref={root} className="min-h-screen bg-bg text-ink">
      <header className="sticky top-0 z-40 border-b border-line/60 glass">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 sm:px-8">
          <Link to="/" aria-label="Scale home">
            <Logo />
          </Link>
          <nav className="hidden items-center gap-7 text-sm text-muted md:flex" aria-label="Main">
            <a href="#profiles" className="link-underline hover:text-ink">Profiles</a>
            <a href="#experiences" className="link-underline hover:text-ink">Experiences</a>
            <a href="#features" className="link-underline hover:text-ink">Features</a>
            <a href="#how" className="link-underline hover:text-ink">How it works</a>
          </nav>
          <div className="flex items-center gap-2">
            {user ? (
              <button className="btn-primary btn-sm sm:px-4 sm:py-2" onClick={() => navigate('/app/dashboard')}>
                Open dashboard <ArrowRight size={14} />
              </button>
            ) : (
              <>
                <Link to="/login" className="btn-ghost btn-sm hidden sm:inline-flex">Log in</Link>
                <Link to="/register" className="btn-primary btn-sm sm:px-4 sm:py-2">
                  Get started <ArrowRight size={14} />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div className="aurora absolute inset-0 -z-10" aria-hidden />
          <div className="mx-auto grid max-w-7xl items-center gap-8 px-5 pb-16 pt-14 sm:px-8 lg:grid-cols-[1.05fr_0.95fr] lg:pb-24 lg:pt-20">
            <div>
              <span className="hero-reveal inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3.5 py-1.5 text-xs font-medium text-muted">
                <Sparkles size={14} className="text-primary" />
                Inclusive learning, designed around you
              </span>
              <h1 className="hero-reveal mt-6 font-display text-[2.7rem] font-semibold leading-[1.05] tracking-[-0.02em] sm:text-6xl lg:text-[4.2rem]">
                Learning should <span className="italic text-primary">adapt</span> to you.
              </h1>
              <p className="hero-reveal mt-6 max-w-xl text-base leading-relaxed text-muted sm:text-lg">
                Scale makes learning more accessible through personalised educational experiences designed around
                different learning needs. Same academic content — a learning experience shaped for how you think.
              </p>
              <div className="hero-reveal mt-8 flex flex-wrap items-center gap-3">
                <Link to="/register" className="btn-primary px-5 py-3 text-sm">
                  Start learning free <ArrowRight size={16} />
                </Link>
                <a href="#experiences" className="btn-secondary px-5 py-3 text-sm">
                  <Play size={15} /> See the three experiences
                </a>
              </div>
              <p className="hero-reveal mt-4 text-xs text-muted">
                No diagnosis. Just a learning profile you choose, and full control over every accessibility setting.
              </p>
              <div className="hero-reveal mt-8 flex flex-wrap gap-2">
                {PROFILE_ORDER.map((key) => (
                  <span key={key} className="chip">
                    <span className="h-2 w-2 rounded-full" style={{ background: PROFILES[key].color }} />
                    {PROFILES[key].label}
                  </span>
                ))}
                <span className="chip"><Check size={12} className="text-primary" /> One platform, three experiences</span>
              </div>
            </div>
            <div className="relative">
              <div className="decor pointer-events-none absolute left-1/2 top-1/2 -z-10 h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary-soft blur-3xl sm:h-96 sm:w-96" aria-hidden />
              <HeroScene animate={!reduceMotion} />
            </div>
          </div>
        </section>

        {/* Profiles */}
        <section id="profiles" className="border-y border-line bg-surface/40">
          <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 lg:py-24">
            <div className="reveal max-w-2xl">
              <p className="section-eyebrow">Three learning profiles</p>
              <h2 className="mt-3 font-display text-3xl tracking-tight sm:text-4xl">
                One platform. Three personalised ways to learn.
              </h2>
              <p className="mt-4 text-muted">
                Every profile uses the same four core features. What changes is the dashboard priorities, the learning
                workspace and the accessibility tools that are ready by default.
              </p>
            </div>
            <div className="mt-10 grid gap-5 md:grid-cols-3">
              {PROFILE_ORDER.map((key) => {
                const profile = PROFILES[key]
                return (
                  <article
                    key={key}
                    className="reveal card card-hover group flex flex-col p-6"
                    style={{ borderTopColor: profile.color, borderTopWidth: 3 }}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-sm font-semibold"
                        style={{ background: profile.soft, color: profile.color }}
                      >
                        {profile.label.slice(0, 2)}
                      </span>
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-muted">{profile.short}</span>
                    </div>
                    <h3 className="mt-5 text-lg font-semibold">{profile.label}</h3>
                    <p className="mt-1 text-sm font-medium" style={{ color: profileInk(key, theme) }}>{profile.tagline}</p>
                    <p className="mt-3 flex-1 text-sm leading-relaxed text-muted">{profile.description}</p>
                    <ul className="mt-4 space-y-1.5 text-xs text-muted">
                      {profile.workspacePriority.map((item) => (
                        <li key={item} className="flex items-center gap-2">
                          <Check size={13} style={{ color: profileInk(key, theme) }} /> {item}
                        </li>
                      ))}
                    </ul>
                    <Link
                      to={`/register?profile=${key}`}
                      className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold"
                      style={{ color: profileInk(key, theme) }}
                    >
                      Join as {profile.label} <ArrowRight size={14} className="transition-transform group-hover:translate-x-0.5" />
                    </Link>
                  </article>
                )
              })}
            </div>
          </div>
        </section>

        {/* Same content, different experiences */}
        <section id="experiences" className="mx-auto max-w-7xl px-5 py-16 sm:px-8 lg:py-24">
          <div className="reveal mx-auto max-w-2xl text-center">
            <p className="section-eyebrow">The central idea</p>
            <h2 className="mt-3 font-display text-3xl tracking-tight sm:text-4xl">Same chapter. Three different experiences.</h2>
            <p className="mt-4 text-muted">
              The academic objectives never change. Scale keeps every definition, fact and process — then presents the
              material in the way that helps each student engage with it.
            </p>
          </div>
          <div className="reveal mt-10 overflow-hidden rounded-3xl border border-line bg-surface shadow-soft">
            <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
              <div className="flex items-center gap-2 text-sm font-medium">
                <BookOpenCheck size={16} className="text-primary" />
                Human Digestive System
              </div>
              <span className="chip hidden sm:inline-flex">6 learning units · 26 min</span>
            </div>
            <div className="grid divide-y divide-line md:grid-cols-3 md:divide-x md:divide-y-0">
              {PROFILE_ORDER.map((key) => {
                const experience = experiences[key]
                const profile = PROFILES[key]
                return (
                  <div key={key} className="p-6">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold uppercase tracking-wider text-muted">{profile.label}</span>
                      <span className="rounded-full px-2 py-0.5 text-[10px] font-semibold" style={{ background: profile.soft, color: profile.color }}>
                        {experience.label} mode
                      </span>
                    </div>
                    <div className="mt-4 space-y-2.5">
                      {experience.lines.map((line) => (
                        <div key={line} className="rounded-lg border border-line bg-bg px-3 py-2 text-xs text-muted">
                          {line}
                        </div>
                      ))}
                    </div>
                    <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-surface-2">
                      <div className={`h-full rounded-full ${experience.bar}`} style={{ background: profile.color }} />
                    </div>
                    <p className="mt-2 text-[11px] text-muted">Progress and accessibility controls adapt to the profile.</p>
                  </div>
                )
              })}
            </div>
          </div>
        </section>

        {/* Features */}
        <section id="features" className="border-y border-line bg-surface/40">
          <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 lg:py-24">
            <div className="reveal max-w-2xl">
              <p className="section-eyebrow">Core features</p>
              <h2 className="mt-3 font-display text-3xl tracking-tight sm:text-4xl">Everything you need to actually finish a chapter.</h2>
            </div>
            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {features.map((feature) => (
                <div key={feature.title} className="reveal card card-hover p-6">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-soft text-primary">
                    <feature.icon size={19} />
                  </div>
                  <h3 className="mt-4 text-base font-semibold">{feature.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{feature.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how" className="mx-auto max-w-7xl px-5 py-16 sm:px-8 lg:py-24">
          <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
            <div className="reveal">
              <p className="section-eyebrow">How it works</p>
              <h2 className="mt-3 font-display text-3xl tracking-tight sm:text-4xl">From a long PDF to a lesson you can start.</h2>
              <p className="mt-4 text-muted">
                Upload your material and Scale extracts the readable content, identifies chapters and concepts, and
                organises them into focused learning units. Your progress is saved as you go.
              </p>
              <Link to="/register" className="btn-primary mt-6 px-5 py-3 text-sm">
                Try it with your own material <ArrowRight size={16} />
              </Link>
            </div>
            <ol className="reveal space-y-3">
              {[
                { icon: Layers, title: 'Upload a PDF, DOCX or text file', body: 'Scale validates the file and extracts the readable content. Scanned PDFs are flagged clearly.' },
                { icon: CalendarCheck2, title: 'Get a structured lesson plan', body: 'Chapters become short units with introductions, concepts, images and estimated times.' },
                { icon: HeartHandshake, title: 'Learn in your own mode', body: 'Use focus sessions, read aloud, simplified explanations or a fully predictable roadmap.' },
                { icon: Brain, title: 'Practise and see what to revise', body: 'Short assessments explain each answer and point to the concepts worth revisiting.' },
              ].map((step, index) => (
                <li key={step.title} className="flex gap-4 rounded-2xl border border-line bg-surface p-4">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-surface-2 text-sm font-semibold text-muted">
                    {index + 1}
                  </span>
                  <div>
                    <div className="flex items-center gap-2 text-sm font-semibold">
                      <step.icon size={15} className="text-primary" /> {step.title}
                    </div>
                    <p className="mt-1 text-sm text-muted">{step.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* CTA */}
        <section className="mx-auto max-w-7xl px-5 pb-20 sm:px-8">
          <div className="reveal relative overflow-hidden rounded-3xl border border-line bg-surface p-8 shadow-soft sm:p-12">
            <div className="aurora pointer-events-none absolute inset-0 opacity-70" aria-hidden />
            <div className="relative flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
              <div>
                <h2 className="font-display text-3xl tracking-tight sm:text-4xl">Ready to learn your way?</h2>
                <p className="mt-2 max-w-xl text-muted">
                  Create an account, choose a learning profile, and explore the same Human Digestive System chapter in
                  three genuinely different ways.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link to="/register" className="btn-primary px-5 py-3">Create your account</Link>
                <Link to="/login" className="btn-secondary px-5 py-3">
                  <Volume2 size={15} /> Log in
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-5 py-10 sm:flex-row sm:items-center sm:px-8">
          <div>
            <Logo />
            <p className="mt-2 text-xs text-muted">Learning should adapt to you.</p>
          </div>
          <p className="max-w-sm text-xs leading-relaxed text-muted">
            Scale is a learning support tool, not a medical or diagnostic service. Profile selection configures the
            learning environment and is never presented as a diagnosis.
          </p>
        </div>
      </footer>
    </div>
  )
}
