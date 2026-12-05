import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Activity,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Clock3,
  Flame,
  RefreshCw,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react'

import { Badge, Button, Card, EmptyState, ProgressBar, Spinner } from '../../components/ui'
import { api } from '../../lib/api'
import { cx, formatDuration, relativeTime } from '../../lib/format'
import { PROFILES } from '../../lib/profile'
import type { ActivityItem, Stats } from '../../lib/types'
import { useAuth } from '../../state/auth'

export function ProgressPage() {
  const navigate = useNavigate()
  const user = useAuth((state) => state.user)
  const profile = user ? PROFILES[user.profile] : PROFILES.adhd

  const [stats, setStats] = useState<Stats | null>(null)
  const [activity, setActivity] = useState<ActivityItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  useEffect(() => {
    let active = true
    setLoading(true)
    setError(false)
    Promise.all([
      api.get<Stats>('/progress/stats'),
      api.get<ActivityItem[]>('/progress/activity').catch(() => []),
    ])
      .then(([statsResult, activityResult]) => {
        if (!active) return
        setStats(statsResult)
        setActivity(activityResult)
      })
      .catch(() => active && setError(true))
      .finally(() => active && setLoading(false))
    return () => {
      active = false
    }
  }, [])

  const overall = stats && stats.units_total ? Math.round((stats.units_completed / stats.units_total) * 100) : 0
  const mostRecent = useMemo(() => {
    if (!stats?.documents.length) return null
    return [...stats.documents].sort((a, b) => {
      const aTime = a.last_studied ? Date.parse(a.last_studied) : 0
      const bTime = b.last_studied ? Date.parse(b.last_studied) : 0
      return bTime - aTime
    })[0]
  }, [stats])

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-10 w-52 rounded-lg shimmer" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((index) => (
            <div key={index} className="h-28 rounded-2xl shimmer" />
          ))}
        </div>
        <div className="h-72 rounded-2xl shimmer" />
      </div>
    )
  }

  if (error || !stats) {
    return (
      <Card>
        <EmptyState
          icon={BarChart3}
          title="Progress is unavailable"
          description="We could not load your learning statistics. Check that the Scale server is running and try again."
          action={<Button icon={RefreshCw} onClick={() => window.location.reload()}>Try again</Button>}
        />
      </Card>
    )
  }

  const cards = [
    {
      icon: CheckCircle2,
      label: 'Learning units completed',
      value: `${stats.units_completed}/${stats.units_total}`,
      note: stats.units_total ? `${overall}% of all material` : 'No material yet',
    },
    {
      icon: Clock3,
      label: 'Time in focus sessions',
      value: formatDuration(stats.study_minutes),
      note: stats.sessions ? `${stats.sessions} session${stats.sessions === 1 ? '' : 's'} recorded` : 'No sessions yet',
    },
    {
      icon: Target,
      label: 'Practice accuracy',
      value: stats.avg_accuracy != null ? `${stats.avg_accuracy}%` : '—',
      note: stats.quiz_attempts ? `Across ${stats.quiz_attempts} quiz${stats.quiz_attempts === 1 ? '' : 'zes'}` : 'No quizzes yet',
    },
    {
      icon: Sparkles,
      label: 'Quiz attempts',
      value: String(stats.quiz_attempts),
      note: stats.quiz_attempts ? 'Practice results are saved' : 'Try a practice quiz',
    },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h2 className="font-display text-2xl tracking-tight sm:text-3xl">Learning progress</h2>
          <p className="mt-1 text-sm text-muted">
            Everything here is based on your own activity on this account. Nothing is estimated or fabricated.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {mostRecent ? (
            <Button variant="secondary" size="sm" icon={BookOpen} onClick={() => navigate('/app/library')}>
              Continue learning
            </Button>
          ) : null}
          <Button size="sm" icon={Sparkles} onClick={() => navigate('/app/practice')}>
            Practice
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => (
          <Card key={card.label} className="flex flex-col">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-soft text-primary">
              <card.icon size={17} />
            </div>
            <p className="mt-3 text-2xl font-semibold tabular-nums text-ink">{card.value}</p>
            <p className="mt-0.5 text-xs font-medium text-ink">{card.label}</p>
            <p className="mt-0.5 text-[11px] leading-snug text-muted">{card.note}</p>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-sm font-semibold">
              <TrendingUp size={16} className="text-primary" /> Completion by material
            </h3>
            <Badge>{stats.documents.length} document{stats.documents.length === 1 ? '' : 's'}</Badge>
          </div>

          {stats.documents.length === 0 ? (
            <div className="py-8">
              <EmptyState
                icon={BookOpen}
                title="No material yet"
                description="Upload a chapter or open the sample Human Digestive System lesson to start building real progress."
                action={<Button onClick={() => navigate('/app/library')}>Go to my learning</Button>}
              />
            </div>
          ) : (
            <ul className="mt-4 space-y-4">
              {stats.documents.map((doc) => {
                const percent = doc.unit_count ? (doc.completed_count / doc.unit_count) * 100 : 0
                return (
                  <li key={doc.id}>
                    <div className="flex items-center gap-3">
                      <div className="h-11 w-16 shrink-0 overflow-hidden rounded-lg border border-line bg-surface-2">
                        {doc.cover ? <img src={doc.cover} alt="" className="h-full w-full object-cover" /> : null}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="truncate text-sm font-medium text-ink">{doc.title}</p>
                          <span className="shrink-0 text-[11px] tabular-nums text-muted">
                            {doc.completed_count}/{doc.unit_count}
                          </span>
                        </div>
                        <ProgressBar value={percent} className="mt-2" />
                        <p className="mt-1 text-[11px] text-muted">
                          {doc.last_studied ? `Last studied ${relativeTime(doc.last_studied)}` : 'Not started yet'}
                        </p>
                      </div>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </Card>

        <div className="space-y-4 lg:col-span-4">
          <Card>
            <h3 className="flex items-center gap-2 text-sm font-semibold">
              <Flame size={16} className="text-accent" /> Concepts to revisit
            </h3>
            {stats.revision.length === 0 ? (
              <p className="mt-3 text-sm text-muted">
                {stats.quiz_attempts
                  ? 'No revision suggestions right now. Your recent answers did not miss a tracked concept.'
                  : 'Finish a practice quiz and Scale will point to concepts worth revisiting.'}
              </p>
            ) : (
              <>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {stats.revision.map((concept) => (
                    <span key={concept} className="chip">{concept}</span>
                  ))}
                </div>
                <Button variant="secondary" size="sm" className="mt-4 w-full" icon={Sparkles} onClick={() => navigate('/app/practice')}>
                  Practise these concepts
                </Button>
              </>
            )}
          </Card>

          <Card>
            <h3 className="flex items-center gap-2 text-sm font-semibold">
              <BarChart3 size={16} className="text-primary" /> Overall completion
            </h3>
            <div className="mt-4 flex items-end justify-between">
              <span className="text-3xl font-semibold tabular-nums text-ink">{overall}%</span>
              <span className="text-[11px] text-muted">{profile.label} profile</span>
            </div>
            <ProgressBar value={overall} className="mt-3" />
            <p className="mt-2 text-[11px] leading-relaxed text-muted">
              Completion counts units you marked complete. Reading a unit without marking it complete does not count.
            </p>
          </Card>
        </div>
      </div>

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 text-sm font-semibold">
            <Activity size={16} className="text-primary" /> Recent activity
          </h3>
          <span className="text-[11px] text-muted">Latest events on this account</span>
        </div>
        {activity.length === 0 ? (
          <p className="mt-3 text-sm text-muted">No activity recorded yet. Your actions will appear here as you learn.</p>
        ) : (
          <ol className="mt-4 space-y-0">
            {activity.map((item, index) => (
              <li key={item.id} className="flex gap-3">
                <div className="flex flex-col items-center">
                  <span
                    className={cx(
                      'mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border',
                      index === 0 ? 'border-primary bg-primary text-primary-ink' : 'border-line bg-surface text-muted',
                    )}
                  >
                    <CheckCircle2 size={12} />
                  </span>
                  {index < activity.length - 1 ? <span className="my-1 w-px flex-1 bg-line" /> : null}
                </div>
                <div className="pb-4">
                  <p className="text-sm text-ink">{item.description}</p>
                  <p className="text-[11px] text-muted">{relativeTime(item.created_at)}</p>
                </div>
              </li>
            ))}
          </ol>
        )}
      </Card>

      <p className="px-1 text-[11px] leading-relaxed text-muted">
        Progress figures are a record of your own study sessions, completed units and practice answers. They are not a
        clinical assessment and should not be used to diagnose or evaluate a learning difference.
      </p>
    </div>
  )
}
