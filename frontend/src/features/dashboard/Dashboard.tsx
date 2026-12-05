import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  BookOpen,
  ClipboardCheck,
  Clock3,
  Flame,
  Headphones,
  LayoutGrid,
  ListChecks,
  Play,
  RefreshCw,
  Settings2,
  Sparkles,
  Target,
  TrendingUp,
  Upload,
  Waves,
} from 'lucide-react'

import { Badge, Button, Card, EmptyState, ProgressBar, Spinner } from '../../components/ui'
import { api } from '../../lib/api'
import { cx, formatDuration, relativeTime } from '../../lib/format'
import { PROFILES, THEMES, profileInk } from '../../lib/profile'
import { persistPrefs } from '../../lib/prefs'
import type { DocumentSummary, ResumeInfo, Stats, UpNextItem } from '../../lib/types'
import { useAuth } from '../../state/auth'

export function Dashboard() {
  const navigate = useNavigate()
  const user = useAuth((state) => state.user)
  const prefs = useAuth((state) => state.prefs)
  const [resume, setResume] = useState<ResumeInfo | null>(null)
  const [stats, setStats] = useState<Stats | null>(null)
  const [upNext, setUpNext] = useState<UpNextItem[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    Promise.all([
      api.get<{ resume: ResumeInfo | null }>('/progress/resume').catch(() => ({ resume: null })),
      api.get<Stats>('/progress/stats').catch(() => null),
      api.get<UpNextItem[]>('/progress/up-next').catch(() => []),
    ])
      .then(([resumeResult, statsResult, nextItems]) => {
        if (!active) return
        setResume(resumeResult.resume)
        setStats(statsResult)
        setUpNext(nextItems)
      })
      .finally(() => active && setLoading(false))
    return () => {
      active = false
    }
  }, [])

  const profile = user ? PROFILES[user.profile] : PROFILES.adhd
  const firstName = user?.username.split('—')[0].trim() || user?.username || 'learner'
  const nextItem = upNext[0] ?? null
  const nextUnitId = resume?.next_unit_id ?? resume?.unit_id ?? nextItem?.unit_id ?? null

  const openUnit = (unitId: number | null | undefined, suffix = '') => {
    if (unitId) navigate(`/app/workspace/${unitId}${suffix}`)
    else navigate('/app/library')
  }

  const widgets: Record<string, ReactNode> = {
    continue: (
      <ContinueCard
        key="continue"
        resume={resume}
        nextItem={nextItem}
        loading={loading}
        profileColor={profileInk(user?.profile ?? 'adhd', prefs.theme)}
        onOpen={(unitId) => openUnit(unitId)}
        onUpload={() => navigate('/app/library')}
      />
    ),
    tasks: (
      <TasksCard key="tasks" items={upNext} loading={loading} onOpen={(unitId) => openUnit(unitId)} />
    ),
    focus: (
      <FocusCard
        key="focus"
        unitId={nextUnitId}
        minutes={prefs.focusDuration}
        onStart={() => {
          if (nextUnitId) navigate(`/app/workspace/${nextUnitId}?focus=1`)
          else navigate('/app/library')
        }}
      />
    ),
    progress: (
      <ProgressCard key="progress" stats={stats} onOpen={() => navigate('/app/progress')} />
    ),
    recent: (
      <RecentCard
        key="recent"
        documents={stats?.documents ?? []}
        loading={loading}
        onOpen={() => navigate('/app/library')}
      />
    ),
    quick: <QuickCard key="quick" navigate={navigate} />,
    schedule: (
      <ScheduleCard key="schedule" items={upNext} loading={loading} onOpen={(unitId) => openUnit(unitId)} />
    ),
    upcoming: (
      <UpcomingCard key="upcoming" items={upNext.slice(1)} onOpen={(unitId) => openUnit(unitId)} />
    ),
    audio: (
      <AudioCard
        key="audio"
        unitId={nextUnitId}
        onOpen={(unitId) => openUnit(unitId, '?read=1')}
      />
    ),
    reading: <ReadingCard key="reading" />,
    revision: (
      <RevisionCard
        key="revision"
        concepts={stats?.revision ?? []}
        onPractice={() => navigate('/app/practice')}
      />
    ),
    sensory: <SensoryCard key="sensory" />,
  }

  const spans: Record<string, string> = {
    continue: 'lg:col-span-8',
    tasks: 'lg:col-span-4',
    focus: 'lg:col-span-4',
    progress: 'lg:col-span-4',
    recent: 'lg:col-span-4',
    quick: 'lg:col-span-4',
    schedule: 'lg:col-span-8',
    upcoming: 'lg:col-span-4',
    audio: 'lg:col-span-4',
    reading: 'lg:col-span-4',
    revision: 'lg:col-span-4',
    sensory: 'lg:col-span-4',
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="flex items-center gap-2">
            <span className="chip" style={{ borderColor: profile.color, color: profileInk(user?.profile ?? 'adhd', prefs.theme) }}>
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: profile.color }} />
              {profile.label} · {profile.short}
            </span>
          </div>
          <h2 className="mt-3 font-display text-2xl tracking-tight sm:text-3xl">
            Welcome back, {firstName}.
          </h2>
          <p className="mt-1 text-sm text-muted">{profile.tagline}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" icon={Upload} onClick={() => navigate('/app/library')}>
            Add material
          </Button>
          <Button size="sm" icon={Sparkles} onClick={() => navigate('/app/practice')}>
            Practice
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {profile.widgets.map((key) => (
          <div key={key} className={spans[key] ?? 'lg:col-span-4'}>
            {widgets[key]}
          </div>
        ))}
      </div>

      <p className="px-1 text-[11px] leading-relaxed text-muted">
        Scale supports your learning; it does not diagnose or treat any condition. All statistics are based on your own
        activity on this account.
      </p>
    </div>
  )
}

function ContinueCard({
  resume,
  nextItem,
  loading,
  profileColor,
  onOpen,
  onUpload,
}: {
  resume: ResumeInfo | null
  nextItem: UpNextItem | null
  loading: boolean
  profileColor: string
  onOpen: (unitId: number | null | undefined) => void
  onUpload: () => void
}) {
  if (loading) {
    return (
      <Card className="flex min-h-[15rem] items-center justify-center">
        <Spinner />
      </Card>
    )
  }
  if (!resume) {
    if (nextItem) {
      return (
        <Card className="relative overflow-hidden">
          <div className="pointer-events-none absolute -right-10 -top-16 h-52 w-52 rounded-full opacity-60" style={{ background: 'var(--primary-soft)' }} aria-hidden />
          <div className="relative">
            <Badge tone="primary"><Sparkles size={11} /> Start here</Badge>
            <h3 className="mt-3 font-display text-2xl tracking-tight text-ink">{nextItem.document_title}</h3>
            <p className="mt-2 max-w-lg text-sm text-muted">
              Your first unit is ready when you are. It takes about {nextItem.est_minutes} minutes, and you can stop
              and return at any point.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-2">
              <Button icon={Play} onClick={() => onOpen(nextItem.unit_id)}>
                Start {nextItem.unit_title}
              </Button>
              <Button variant="secondary" icon={Upload} onClick={onUpload}>Add material</Button>
            </div>
          </div>
        </Card>
      )
    }
    return (
      <Card className="relative overflow-hidden">
        <div className="pointer-events-none absolute -right-10 -top-16 h-52 w-52 rounded-full opacity-60" style={{ background: 'var(--primary-soft)' }} aria-hidden />
        <div className="relative">
          <Badge tone="primary"><Sparkles size={11} /> Let’s begin</Badge>
          <h3 className="mt-3 font-display text-2xl tracking-tight text-ink">Your learning space is ready.</h3>
          <p className="mt-2 max-w-lg text-sm text-muted">
            Add a chapter, PDF or text file and Scale will organise it into short, focused learning units.
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            <Button icon={Upload} onClick={onUpload}>Add your first material</Button>
            <Button variant="secondary" icon={BookOpen} onClick={onUpload}>Browse library</Button>
          </div>
        </div>
      </Card>
    )
  }
  const percent = resume.unit_count ? (resume.completed_count / resume.unit_count) * 100 : 0
  return (
    <Card className="relative overflow-hidden">
      <div
        className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full opacity-50"
        style={{ background: 'var(--primary-soft)' }}
        aria-hidden
      />
      <div className="relative">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider" style={{ color: profileColor }}>
            <RefreshCw size={13} /> Continue learning
          </div>
          <span className="text-[11px] text-muted">Last studied {relativeTime(resume.last_viewed_at)}</span>
        </div>
        <h3 className="mt-3 font-display text-2xl tracking-tight text-ink">{resume.document_title}</h3>
        <p className="mt-1 text-sm text-muted">
          {resume.last_completed_title ? (
            <>Covered: <span className="font-medium text-ink">{resume.last_completed_title}</span></>
          ) : (
            <>You started <span className="font-medium text-ink">{resume.unit_title}</span>.</>
          )}
        </p>

        <div className="mt-4">
          <div className="mb-1.5 flex items-center justify-between text-xs text-muted">
            <span>{resume.completed_count} of {resume.unit_count} learning units completed</span>
            <span>{Math.round(percent)}%</span>
          </div>
          <ProgressBar value={percent} />
        </div>

        {resume.concepts.length ? (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {resume.concepts.slice(0, 4).map((concept) => (
              <span key={concept} className="chip">{concept}</span>
            ))}
          </div>
        ) : null}

        <div className="mt-5 flex flex-wrap items-center gap-2">
          <Button icon={Play} onClick={() => onOpen(resume.next_unit_id ?? resume.unit_id)}>
            {resume.next_action}
          </Button>
          <span className="text-xs text-muted">
            Next: {resume.next_unit_title ?? 'Review or practise'}
          </span>
        </div>
      </div>
    </Card>
  )
}

function TasksCard({ items, loading, onOpen }: { items: UpNextItem[]; loading: boolean; onOpen: (id: number) => void }) {
  return (
    <Card className="flex h-full flex-col">
      <div className="flex items-center justify-between">
        <h3 className="flex items-center gap-2 text-sm font-semibold"><ListChecks size={16} className="text-primary" /> Today’s tasks</h3>
        <span className="text-[11px] text-muted">{items.length} open</span>
      </div>
      {loading ? (
        <div className="mt-4 space-y-2">
          {[0, 1, 2].map((i) => <div key={i} className="h-12 rounded-lg shimmer" />)}
        </div>
      ) : items.length === 0 ? (
        <div className="flex flex-1 items-center py-6 text-sm text-muted">
          Everything is complete. Pick a new chapter to keep going.
        </div>
      ) : (
        <ul className="mt-3 space-y-1.5">
          {items.slice(0, 3).map((item) => (
            <li key={item.unit_id}>
              <button
                onClick={() => onOpen(item.unit_id)}
                className="flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-left transition-colors hover:bg-surface-2"
              >
                <span className="flex h-5 w-5 items-center justify-center rounded-full border border-line text-muted">
                  <Clock3 size={11} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-ink">{item.unit_title}</span>
                  <span className="block truncate text-[11px] text-muted">{item.document_title} · {item.est_minutes} min</span>
                </span>
                <ArrowRight size={14} className="text-muted" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}

function FocusCard({ unitId, minutes, onStart }: { unitId: number | null; minutes: number; onStart: () => void }) {
  return (
    <Card className="flex h-full flex-col justify-between border-primary/30 bg-primary-soft/40">
      <div>
        <div className="flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-sm font-semibold"><Target size={16} className="text-primary" /> Focus session</h3>
          <Badge tone="primary">{minutes} min</Badge>
        </div>
        <p className="mt-3 text-sm text-muted">
          One goal, one timer. Breaks stay optional and your time is restored if you step away.
        </p>
      </div>
      <Button className="mt-4 w-full" icon={Play} onClick={onStart}>
        {unitId ? 'Start a focus session' : 'Choose material first'}
      </Button>
    </Card>
  )
}

function ProgressCard({ stats, onOpen }: { stats: Stats | null; onOpen: () => void }) {
  const items = [
    { label: 'Units done', value: stats ? `${stats.units_completed}/${stats.units_total}` : '—' },
    { label: 'Study time', value: stats ? formatDuration(stats.study_minutes) : '—' },
    { label: 'Quiz accuracy', value: stats?.avg_accuracy != null ? `${stats.avg_accuracy}%` : '—' },
  ]
  return (
    <Card className="flex h-full flex-col">
      <div className="flex items-center justify-between">
        <h3 className="flex items-center gap-2 text-sm font-semibold"><TrendingUp size={16} className="text-primary" /> Learning progress</h3>
        <button onClick={onOpen} className="text-[11px] font-semibold text-primary hover:underline">View all</button>
      </div>
      <div className="mt-4 grid grid-cols-3 gap-2">
        {items.map((item) => (
          <div key={item.label} className="rounded-xl bg-surface-2 px-2.5 py-3">
            <p className="text-lg font-semibold tabular-nums text-ink">{item.value}</p>
            <p className="mt-0.5 text-[10px] leading-tight text-muted">{item.label}</p>
          </div>
        ))}
      </div>
      <div className="mt-4 flex-1">
        <div className="mb-1.5 flex items-center justify-between text-[11px] text-muted">
          <span>Overall completion</span>
          <span>{stats && stats.units_total ? Math.round((stats.units_completed / stats.units_total) * 100) : 0}%</span>
        </div>
        <ProgressBar value={stats && stats.units_total ? (stats.units_completed / stats.units_total) * 100 : 0} />
      </div>
    </Card>
  )
}

function RecentCard({ documents, loading, onOpen }: { documents: DocumentSummary[]; loading: boolean; onOpen: () => void }) {
  return (
    <Card className="flex h-full flex-col">
      <div className="flex items-center justify-between">
        <h3 className="flex items-center gap-2 text-sm font-semibold"><BookOpen size={16} className="text-primary" /> Recent materials</h3>
        <button onClick={onOpen} className="text-[11px] font-semibold text-primary hover:underline">Library</button>
      </div>
      {loading ? (
        <div className="mt-4 h-20 rounded-xl shimmer" />
      ) : documents.length === 0 ? (
        <p className="mt-4 flex-1 text-sm text-muted">No materials yet. Add a chapter to get started.</p>
      ) : (
        <ul className="mt-3 flex-1 space-y-2">
          {documents.slice(0, 3).map((doc) => (
            <li key={doc.id}>
              <button onClick={onOpen} className="flex w-full items-center gap-2.5 rounded-lg px-1.5 py-1.5 text-left hover:bg-surface-2">
                <span className="h-9 w-9 shrink-0 overflow-hidden rounded-lg border border-line bg-surface-2">
                  {doc.cover ? <img src={doc.cover} alt="" className="h-full w-full object-cover" /> : null}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-ink">{doc.title}</span>
                  <span className="block text-[11px] text-muted">{doc.completed_count}/{doc.unit_count} units · {relativeTime(doc.last_studied)}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}

function QuickCard({ navigate }: { navigate: (path: string) => void }) {
  const actions = [
    { icon: Upload, label: 'Upload material', to: '/app/library' },
    { icon: Sparkles, label: 'Practice quiz', to: '/app/practice' },
    { icon: TrendingUp, label: 'Progress', to: '/app/progress' },
    { icon: Settings2, label: 'Settings', to: '/app/settings' },
  ]
  return (
    <Card className="flex h-full flex-col">
      <h3 className="flex items-center gap-2 text-sm font-semibold"><LayoutGrid size={16} className="text-primary" /> Quick actions</h3>
      <div className="mt-3 grid flex-1 grid-cols-2 gap-2">
        {actions.map((action) => (
          <button
            key={action.label}
            onClick={() => navigate(action.to)}
            className="flex flex-col items-start gap-2 rounded-xl border border-line bg-surface px-3 py-3 text-left text-xs font-medium transition-colors hover:bg-surface-2"
          >
            <action.icon size={16} className="text-primary" />
            {action.label}
          </button>
        ))}
      </div>
    </Card>
  )
}

function ScheduleCard({ items, loading, onOpen }: { items: UpNextItem[]; loading: boolean; onOpen: (id: number) => void }) {
  return (
    <Card className="flex h-full flex-col">
      <div className="flex items-center justify-between">
        <h3 className="flex items-center gap-2 text-sm font-semibold"><ListChecks size={16} className="text-primary" /> Today’s learning schedule</h3>
        <span className="text-[11px] text-muted">{items.length} activities</span>
      </div>
      <p className="mt-1 text-[11px] text-muted">A predictable sequence. Nothing appears without warning.</p>
      {loading ? (
        <div className="mt-4 h-24 rounded-xl shimmer" />
      ) : items.length === 0 ? (
        <p className="mt-4 flex-1 text-sm text-muted">No activities scheduled. Add material to plan a lesson.</p>
      ) : (
        <ol className="mt-4 space-y-2">
          {items.map((item, index) => (
            <li key={item.unit_id}>
              <button onClick={() => onOpen(item.unit_id)} className="flex w-full items-center gap-3 rounded-xl border border-line px-3 py-2.5 text-left hover:bg-surface-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-surface-2 text-xs font-semibold text-muted">{index + 1}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{item.unit_title}</span>
                  <span className="block text-[11px] text-muted">{item.document_title} · about {item.est_minutes} min</span>
                </span>
                <ArrowRight size={14} className="text-muted" />
              </button>
            </li>
          ))}
        </ol>
      )}
    </Card>
  )
}

function UpcomingCard({ items, onOpen }: { items: UpNextItem[]; onOpen: (id: number) => void }) {
  return (
    <Card className="flex h-full flex-col">
      <h3 className="flex items-center gap-2 text-sm font-semibold"><Clock3 size={16} className="text-primary" /> Upcoming activities</h3>
      {items.length === 0 ? (
        <p className="mt-3 flex-1 text-sm text-muted">Nothing else is queued. You are up to date.</p>
      ) : (
        <ul className="mt-3 space-y-2">
          {items.slice(0, 3).map((item) => (
            <li key={item.unit_id}>
              <button onClick={() => onOpen(item.unit_id)} className="w-full rounded-lg px-2 py-2 text-left hover:bg-surface-2">
                <span className="block truncate text-sm font-medium">{item.unit_title}</span>
                <span className="block text-[11px] text-muted">About {item.est_minutes} min</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}

function AudioCard({ unitId, onOpen }: { unitId: number | null; onOpen: (id: number) => void }) {
  return (
    <Card className="flex h-full flex-col">
      <h3 className="flex items-center gap-2 text-sm font-semibold"><Headphones size={16} className="text-primary" /> Read aloud</h3>
      <p className="mt-2 flex-1 text-sm text-muted">
        Listen with word highlighting and paragraph controls. Audio never starts on its own — you press play.
      </p>
      <Button
        variant="secondary"
        className="mt-4 w-full"
        disabled={!unitId}
        onClick={() => unitId && onOpen(unitId)}
      >
        Open read-aloud lesson
      </Button>
    </Card>
  )
}

function ReadingCard() {
  const prefs = useAuth((state) => state.prefs)
  return (
    <Card className="flex h-full flex-col">
      <h3 className="flex items-center gap-2 text-sm font-semibold"><BookOpen size={16} className="text-primary" /> Reading preferences</h3>
      <p className="mt-1 text-[11px] text-muted">Changes apply immediately to your lessons.</p>
      <div className="mt-3 flex items-center gap-2">
        {THEMES.map((theme) => (
          <button
            key={theme.id}
            onClick={() => persistPrefs({ theme: theme.id })}
            className={cx(
              'h-7 w-7 rounded-full border-2 transition-transform hover:scale-105',
              prefs.theme === theme.id ? 'border-primary' : 'border-line',
            )}
            style={{ background: theme.swatch }}
            aria-label={`${theme.label} theme`}
            title={theme.label}
          />
        ))}
      </div>
      <div className="mt-3 flex items-center gap-2">
        <Button variant="secondary" size="sm" onClick={() => persistPrefs({ fontSize: Math.max(0.85, Number((prefs.fontSize - 0.1).toFixed(2))) })}>A−</Button>
        <span className="text-xs text-muted">{Math.round(prefs.fontSize * 100)}%</span>
        <Button variant="secondary" size="sm" onClick={() => persistPrefs({ fontSize: Math.min(1.6, Number((prefs.fontSize + 0.1).toFixed(2))) })}>A+</Button>
        <button
          onClick={() => persistPrefs({ readingRuler: !prefs.readingRuler })}
          className={cx('ml-auto rounded-lg border px-2.5 py-1.5 text-xs font-medium', prefs.readingRuler ? 'border-primary bg-primary-soft text-primary' : 'border-line text-muted')}
        >
          Reading ruler {prefs.readingRuler ? 'on' : 'off'}
        </button>
      </div>
    </Card>
  )
}

function RevisionCard({ concepts, onPractice }: { concepts: string[]; onPractice: () => void }) {
  return (
    <Card className="flex h-full flex-col">
      <h3 className="flex items-center gap-2 text-sm font-semibold"><Flame size={16} className="text-accent" /> Revision suggestions</h3>
      {concepts.length === 0 ? (
        <p className="mt-3 flex-1 text-sm text-muted">Finish a practice quiz and Scale will point out concepts worth revisiting.</p>
      ) : (
        <>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {concepts.slice(0, 5).map((concept) => <span key={concept} className="chip">{concept}</span>)}
          </div>
          <Button variant="secondary" size="sm" className="mt-4 w-full" onClick={onPractice}>
            Practise these concepts
          </Button>
        </>
      )}
    </Card>
  )
}

function SensoryCard() {
  const prefs = useAuth((state) => state.prefs)
  const rows = [
    { key: 'reduceMotion' as const, label: 'Reduce motion', description: 'Remove decorative animation' },
    { key: 'lowStimulation' as const, label: 'Low-stimulation visuals', description: 'Calmer, restrained colours' },
    { key: 'sounds' as const, label: 'Optional sounds', description: 'Interface feedback sounds' },
  ]
  return (
    <Card className="flex h-full flex-col">
      <h3 className="flex items-center gap-2 text-sm font-semibold"><Waves size={16} className="text-primary" /> Sensory preferences</h3>
      <div className="mt-3 flex-1 space-y-2">
        {rows.map((row) => (
          <div key={row.key} className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium">{row.label}</p>
              <p className="text-[11px] text-muted">{row.description}</p>
            </div>
            <Toggle checked={prefs[row.key]} onChange={(value) => persistPrefs({ [row.key]: value })} label={row.label} />
          </div>
        ))}
      </div>
    </Card>
  )
}

function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (value: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cx('relative h-6 w-11 shrink-0 rounded-full border transition-colors', checked ? 'border-primary bg-primary' : 'border-line bg-surface-2')}
    >
      <span className={cx('absolute top-0.5 h-4.5 w-4.5 rounded-full bg-white shadow transition-all', checked ? 'left-[1.35rem]' : 'left-0.5')} style={{ height: 18, width: 18 }} />
    </button>
  )
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-4">
      <div className="h-10 w-64 rounded-lg shimmer" />
      <div className="grid gap-4 lg:grid-cols-12">
        <div className="h-64 rounded-2xl shimmer lg:col-span-8" />
        <div className="h-64 rounded-2xl shimmer lg:col-span-4" />
      </div>
    </div>
  )
}

export { ClipboardCheck }
