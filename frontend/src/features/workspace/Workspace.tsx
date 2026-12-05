import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import {
  ArrowLeft,
  AudioLines,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Clock3,
  Compass,
  EyeOff,
  Headphones,
  Images,
  ListChecks,
  Pause,
  Play,
  RotateCcw,
  ScrollText,
  Settings2,
  SkipBack,
  SkipForward,
  Sparkles,
  Target,
  Type,
  Wand2,
  X,
} from 'lucide-react'

import { Badge, Button, Card, EmptyState, Modal, ProgressBar, Spinner } from '../../components/ui'
import { ApiError, api } from '../../lib/api'
import { parseContent } from '../../lib/content'
import { cx } from '../../lib/format'
import { PROFILES, profileInk } from '../../lib/profile'
import type { UnitDetail, UnitImage, UnitSummary } from '../../lib/types'
import { useAuth } from '../../state/auth'
import { useUi } from '../../state/ui'
import { useReadAloud } from '../../hooks/useReadAloud'
import { AssistantPanel } from './AssistantPanel'
import { ContentRenderer } from './ContentRenderer'
import { FocusWidget } from './FocusWidget'
import { ReadingSettings } from './ReadingSettings'

const EMPTY = { blocks: [], segments: [] }

type ActionKey = 'simplify' | 'summary' | 'explain' | 'example'

const ACTION_LABELS: Record<ActionKey, string> = {
  simplify: 'Simplify',
  summary: 'Summarise',
  explain: 'Explain clearly',
  example: 'Give an example',
}

const SPEEDS = [0.75, 1, 1.25, 1.5, 1.75]

export function Workspace() {
  const { unitId } = useParams()
  const id = Number(unitId)
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const user = useAuth((state) => state.user)
  const prefs = useAuth((state) => state.prefs)
  const toast = useUi((state) => state.toast)
  const setFocusMode = useUi((state) => state.setFocusMode)

  const [unit, setUnit] = useState<UnitDetail | null>(null)
  const [roadmap, setRoadmap] = useState<UnitSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [focusOpen, setFocusOpen] = useState(false)
  const [assistantOpen, setAssistantOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [imageOpen, setImageOpen] = useState<UnitImage | null>(null)
  const [checkChoice, setCheckChoice] = useState<string | null>(null)
  const [checkSubmitted, setCheckSubmitted] = useState(false)
  const [completing, setCompleting] = useState(false)
  const [actionOpen, setActionOpen] = useState(false)
  const [actionLoading, setActionLoading] = useState(false)
  const [actionResult, setActionResult] = useState('')
  const [actionLabel, setActionLabel] = useState('Simplified explanation')
  const [activeAction, setActiveAction] = useState<ActionKey>('simplify')
  const [rulerTop, setRulerTop] = useState(64)
  const [voiceMode, setVoiceMode] = useState<'natural' | 'browser'>('natural')
  const [naturalAvailable, setNaturalAvailable] = useState(false)

  const articleRef = useRef<HTMLDivElement>(null)
  const readBarRef = useRef<HTMLDivElement>(null)

  const parsed = useMemo(() => (unit ? parseContent(unit.content) : EMPTY), [unit?.content])
  const read = useReadAloud(parsed.segments, voiceMode === 'natural')

  useEffect(() => {
    let active = true
    api
      .get<{ available: boolean }>('/tts/status')
      .then((result) => {
        if (!active) return
        setNaturalAvailable(Boolean(result.available))
        if (!result.available) setVoiceMode('browser')
      })
      .catch(() => {
        if (active) setNaturalAvailable(false)
      })
    return () => {
      active = false
    }
  }, [])

  const isAdhd = user?.profile === 'adhd'
  const isAutism = user?.profile === 'autism'
  const profile = user ? PROFILES[user.profile] : PROFILES.adhd

  useEffect(() => {
    let active = true
    setLoading(true)
    setError(null)
    setUnit(null)
    setRoadmap([])
    setCheckChoice(null)
    setCheckSubmitted(false)

    api
      .get<UnitDetail>(`/units/${id}`)
      .then((data) => {
        if (!active) return
        setUnit(data)
        api
          .get<{ units: UnitSummary[] }>(`/documents/${data.document_id}`)
          .then((result) => active && setRoadmap(result.units))
          .catch(() => {})
      })
      .catch((err) => {
        if (!active) return
        setError(err instanceof ApiError ? err.message : 'Could not load this learning unit.')
      })
      .finally(() => active && setLoading(false))

    return () => {
      active = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  // Restore the saved position and save reading progress while scrolling.
  useEffect(() => {
    if (!unit) return
    if (unit.position > 0.03 && articleRef.current) {
      const timer = window.setTimeout(() => {
        const article = articleRef.current
        if (!article) return
        const top = article.getBoundingClientRect().top + window.scrollY
        window.scrollTo({ top: Math.max(0, top + unit.position * article.offsetHeight - 120) })
      }, 140)
      return () => window.clearTimeout(timer)
    }
  }, [unit?.id])

  useEffect(() => {
    if (!unit) return
    let timeout: number | undefined
    const onScroll = () => {
      window.clearTimeout(timeout)
      timeout = window.setTimeout(() => {
        const article = articleRef.current
        if (!article) return
        const rect = article.getBoundingClientRect()
        const total = rect.height + window.innerHeight
        const progress = Math.min(1, Math.max(0, (window.innerHeight - rect.top) / Math.max(1, total)))
        api.post(`/units/${unit.id}/position`, { position: progress }).catch(() => {})
      }, 1400)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.clearTimeout(timeout)
    }
  }, [unit?.id])

  useEffect(() => {
    if (!unit) return
    setFocusOpen(isAdhd || searchParams.get('focus') === '1')
    if (searchParams.get('read') === '1') {
      requestAnimationFrame(() => readBarRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }))
      toast('Press play to start read aloud. Audio never starts automatically.', 'info')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unit?.id])
  async function markComplete() {
    if (!unit) return
    setCompleting(true)
    try {
      await api.post(`/units/${unit.id}/complete`)
      setUnit({ ...unit, completed: true })
      toast('Learning unit marked as complete.', 'success')
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Could not update progress.', 'error')
    } finally {
      setCompleting(false)
    }
  }

  async function runAction(action: ActionKey) {
    if (!unit) return
    setActionOpen(true)
    setActionLoading(true)
    setActionResult('')
    setActiveAction(action)
    try {
      const result = await api.post<{ label: string; result: string }>('/actions', { unit_id: unit.id, action })
      setActionResult(result.result)
      setActionLabel(result.label)
    } catch (err) {
      setActionResult(err instanceof ApiError ? err.message : 'Could not generate this explanation right now.')
      setActionLabel('Something went wrong')
    } finally {
      setActionLoading(false)
    }
  }

  function handleRulerMove(event: React.MouseEvent<HTMLDivElement>) {
    const rect = articleRef.current?.getBoundingClientRect()
    if (!rect) return
    const position = event.clientY - rect.top - 18
    setRulerTop(Math.max(0, Math.min(rect.height - 44, position)))
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <div className="h-5 w-40 rounded shimmer" />
        <div className="h-10 w-3/4 rounded-xl shimmer" />
        <div className="h-64 rounded-2xl shimmer" />
      </div>
    )
  }

  if (error || !unit) {
    return (
      <Card>
        <EmptyState
          icon={ScrollText}
          title="This unit could not be opened"
          description={error ?? 'The learning unit was not found.'}
          action={<Button onClick={() => navigate('/app/library')}>Back to my learning</Button>}
        />
      </Card>
    )
  }

  const percent = unit.document_unit_count
    ? Math.round((unit.document_completed_count / unit.document_unit_count) * 100)
    : 0
  const checkCorrect = checkChoice !== null && checkChoice === unit.check?.answer

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
        <div className="flex items-center gap-1.5">
          <Link to="/app/library" className="inline-flex items-center gap-1 hover:text-ink">
            <ArrowLeft size={13} /> My learning
          </Link>
          <span>/</span>
          <span className="max-w-[16rem] truncate">{unit.document_title}</span>
        </div>
        {unit.completed ? (
          <Badge tone="success"><CheckCircle2 size={11} /> Completed</Badge>
        ) : (
          <span>Unit {unit.unit_index} of {unit.document_unit_count}</span>
        )}
      </div>

      <header className="space-y-3">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: profileInk(user?.profile ?? 'adhd', prefs.theme) }}>
              {unit.chapter_title} · {profile.label} workspace
            </p>
            <h2 className="mt-1 font-display text-3xl tracking-tight text-ink sm:text-4xl">{unit.title}</h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">{unit.intro}</p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              <span className="chip"><Clock3 size={12} /> {unit.est_minutes} min</span>
              {unit.source_ref ? <span className="chip"><ScrollText size={12} /> {unit.source_ref}</span> : null}
              {unit.key_concepts.slice(0, 3).map((concept) => <span key={concept} className="chip">{concept}</span>)}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {!focusOpen ? (
              <Button variant="secondary" size="sm" icon={Target} onClick={() => setFocusOpen(true)}>
                Focus session
              </Button>
            ) : null}
            <Button size="sm" icon={ClipboardCheck} onClick={() => navigate(`/app/practice/${unit.id}`)}>
              Test understanding
            </Button>
            <Button variant="secondary" size="sm" icon={Sparkles} onClick={() => setAssistantOpen(true)}>
              Ask
            </Button>
          </div>
        </div>
        <div>
          <div className="mb-1.5 flex items-center justify-between text-[11px] text-muted">
            <span>{unit.document_completed_count} of {unit.document_unit_count} units complete in this chapter</span>
            <span>{percent}%</span>
          </div>
          <ProgressBar value={percent} />
        </div>
      </header>

      {focusOpen ? <FocusWidget unitId={unit.id} unitTitle={unit.title} /> : null}

      {isAutism ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <LessonPreview unit={unit} roadmap={roadmap} onOpen={(unitId) => navigate(`/app/workspace/${unitId}`)} />
          <ExplicitInstructions />
        </div>
      ) : null}

      <div className={cx(isAutism && 'grid gap-6 lg:grid-cols-[minmax(0,1fr)_290px]')}>
        <div className={cx('min-w-0 space-y-5')}>
          {/* Reading & accessibility toolbar */}
          <Card className="p-3 sm:p-4" >
            <div ref={readBarRef} className="flex flex-wrap items-center gap-2">
              <span className="flex items-center gap-2 text-sm font-semibold">
                <Headphones size={16} className="text-primary" /> Read aloud
              </span>
              <div className="flex items-center gap-0.5 rounded-lg border border-line p-0.5">
                <button
                  onClick={() => (read.status === 'playing' ? read.pause() : read.play())}
                  disabled={!read.supported || !read.segmentCount || read.status === 'loading'}
                  className="rounded-md p-1.5 text-ink transition-colors hover:bg-surface-2 disabled:opacity-40"
                  aria-label={
                    read.status === 'loading'
                      ? 'Preparing natural voice'
                      : read.status === 'playing'
                        ? 'Pause reading'
                        : 'Play reading'
                  }
                  title={read.status === 'loading' ? 'Preparing voice' : read.status === 'playing' ? 'Pause' : 'Play'}
                >
                  {read.status === 'loading' ? (
                    <Spinner className="h-[15px] w-[15px]" />
                  ) : read.status === 'playing' ? (
                    <Pause size={15} />
                  ) : (
                    <Play size={15} />
                  )}
                </button>
                <button
                  onClick={read.previous}
                  disabled={!read.supported}
                  className="rounded-md p-1.5 text-muted transition-colors hover:bg-surface-2 hover:text-ink disabled:opacity-40"
                  aria-label="Previous paragraph"
                  title="Previous paragraph"
                >
                  <SkipBack size={14} />
                </button>
                <button
                  onClick={read.replay}
                  disabled={!read.supported}
                  className="rounded-md p-1.5 text-muted transition-colors hover:bg-surface-2 hover:text-ink disabled:opacity-40"
                  aria-label="Replay paragraph"
                  title="Replay paragraph"
                >
                  <RotateCcw size={14} />
                </button>
                <button
                  onClick={read.next}
                  disabled={!read.supported}
                  className="rounded-md p-1.5 text-muted transition-colors hover:bg-surface-2 hover:text-ink disabled:opacity-40"
                  aria-label="Next paragraph"
                  title="Next paragraph"
                >
                  <SkipForward size={14} />
                </button>
              </div>
              <select
                value={read.rate}
                onChange={(event) => read.setRate(Number(event.target.value))}
                disabled={!read.supported}
                aria-label="Reading speed"
                className="rounded-lg border border-line bg-surface px-2 py-1.5 text-xs font-medium text-ink"
              >
                {SPEEDS.map((speed) => <option key={speed} value={speed}>{speed.toFixed(2).replace(/0$/, '')}×</option>)}
              </select>
              {naturalAvailable ? (
                <div className="flex items-center gap-0.5 rounded-lg border border-line p-0.5" role="group" aria-label="Voice type">
                  <button
                    onClick={() => setVoiceMode('natural')}
                    className={cx(
                      'inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium transition-colors',
                      voiceMode === 'natural' ? 'bg-primary-soft text-primary' : 'text-muted hover:text-ink',
                    )}
                    aria-pressed={voiceMode === 'natural'}
                    title="Natural voice"
                  >
                    <AudioLines size={12} /> Natural
                  </button>
                  <button
                    onClick={() => setVoiceMode('browser')}
                    className={cx(
                      'rounded-md px-2 py-1 text-[11px] font-medium transition-colors',
                      voiceMode === 'browser' ? 'bg-primary-soft text-primary' : 'text-muted hover:text-ink',
                    )}
                    aria-pressed={voiceMode === 'browser'}
                    title="Browser voice"
                  >
                    Browser
                  </button>
                </div>
              ) : null}
              <span className="hidden text-[11px] text-muted sm:inline">
                {read.segmentIndex >= 0 ? `Paragraph ${read.segmentIndex + 1}` : 'Paragraph 1'} of {read.segmentCount || '—'}
              </span>
              <div className="ml-auto flex items-center gap-1.5">
                <button
                  onClick={() => setSettingsOpen((value) => !value)}
                  className={cx(
                    'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors',
                    settingsOpen ? 'border-primary bg-primary-soft text-primary' : 'border-line text-muted hover:bg-surface-2 hover:text-ink',
                  )}
                  aria-expanded={settingsOpen}
                >
                  <Type size={13} /> Reading settings
                </button>
                <Button variant="secondary" size="sm" icon={Wand2} onClick={() => runAction('simplify')}>
                  Simplify
                </Button>
                <Button variant="ghost" size="sm" icon={EyeOff} onClick={() => { setFocusMode(true); window.scrollTo({ top: 0 }) }}>
                  Focus mode
                </Button>
              </div>
            </div>
            {!read.supported ? (
              <p className="mt-2 text-[11px] text-accent">
                Read aloud is unavailable in this browser. You can still use all reading and typography settings.
              </p>
            ) : (
              <p className="mt-2 text-[11px] text-muted" aria-live="polite">
                {read.status === 'loading'
                  ? 'Preparing the natural voice for this paragraph…'
                  : read.status === 'playing'
                    ? read.engine === 'natural'
                      ? 'Reading with the natural voice — the current paragraph is highlighted.'
                      : 'Reading now — the current word is highlighted when your browser supports word timing.'
                    : read.status === 'paused'
                      ? 'Paused. Press play to continue from this paragraph.'
                      : 'Playback starts only when you press play. Speed and paragraph position update instantly.'}
              </p>
            )}
            {settingsOpen ? (
              <div className="mt-4 border-t border-line pt-4">
                <ReadingSettings onClose={() => setSettingsOpen(false)} />
              </div>
            ) : null}
          </Card>

          {/* Lesson content */}
          <Card className="overflow-hidden p-0">
            <div
              ref={articleRef}
              onMouseMove={prefs.readingRuler ? handleRulerMove : undefined}
              className="relative px-5 py-6 sm:px-8 sm:py-8"
            >
              {prefs.readingRuler ? <div className="reading-ruler" style={{ top: rulerTop }} aria-hidden /> : null}
              <ContentRenderer
                blocks={parsed.blocks}
                activeSeg={read.segmentIndex}
                activeWord={read.wordIndex}
                onImage={setImageOpen}
              />
              <div className="mt-8 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4 text-[11px] text-muted">
                <span>{unit.source_ref || 'Source material'}</span>
                <span>Estimated {unit.est_minutes} min · Unit {unit.unit_index} of {unit.document_unit_count}</span>
              </div>
            </div>
          </Card>

          {/* Topic images sourced from Wikimedia Commons */}
          {unit.images.length ? (
            <Card>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="flex items-center gap-2 text-sm font-semibold">
                  <Images size={16} className="text-primary" /> Topic images
                </h3>
                <span className="text-[11px] text-muted">{unit.images.length} images · Wikimedia Commons</span>
              </div>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {unit.images.map((image) => (
                  <figure key={image.src} className="overflow-hidden rounded-xl border border-line bg-surface-2">
                    <button
                      type="button"
                      onClick={() => setImageOpen(image)}
                      className="block w-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                      aria-label={`Enlarge image: ${image.alt}`}
                    >
                      <img
                        src={image.src}
                        alt={image.alt}
                        loading="lazy"
                        className="h-52 w-full bg-white object-contain p-2"
                      />
                    </button>
                    <figcaption className="border-t border-line bg-surface px-3 py-2.5">
                      <p className="text-xs font-medium leading-snug text-ink">{image.caption}</p>
                      <p className="mt-1 text-[10px] leading-snug text-muted">
                        {image.credit || 'Wikimedia Commons'}
                        {image.license ? ` · ${image.license}` : ''}
                        {image.source ? (
                          <>
                            {' · '}
                            <a
                              href={image.source}
                              target="_blank"
                              rel="noreferrer"
                              className="underline decoration-line underline-offset-2 hover:text-primary"
                            >
                              Source
                            </a>
                          </>
                        ) : null}
                      </p>
                    </figcaption>
                  </figure>
                ))}
              </div>
            </Card>
          ) : null}

          {/* Quick check */}
          {unit.check ? (
            <Card>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="flex items-center gap-2 text-sm font-semibold"><CheckCircle2 size={16} className="text-primary" /> Quick check</h3>
                <Badge>Active learning</Badge>
              </div>
              <p className="mt-3 text-sm font-medium text-ink">{unit.check.prompt}</p>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {unit.check.options.map((option) => {
                  const selected = checkChoice === option
                  const showCorrect = checkSubmitted && option === unit.check?.answer
                  const showWrong = checkSubmitted && selected && option !== unit.check?.answer
                  return (
                    <button
                      key={option}
                      onClick={() => !checkSubmitted && setCheckChoice(option)}
                      disabled={checkSubmitted}
                      className={cx(
                        'rounded-xl border px-3 py-2.5 text-left text-sm transition-colors',
                        showCorrect
                          ? 'border-primary bg-primary-soft text-ink'
                          : showWrong
                            ? 'border-red-400/60 bg-red-500/10 text-ink'
                            : selected
                              ? 'border-primary bg-primary-soft text-ink'
                              : 'border-line text-muted hover:bg-surface-2 hover:text-ink',
                      )}
                    >
                      {option}
                    </button>
                  )
                })}
              </div>
              {!checkSubmitted ? (
                <Button
                  size="sm"
                  className="mt-3"
                  disabled={!checkChoice}
                  onClick={() => checkSubmitted || setCheckSubmitted(true)}
                >
                  Check answer
                </Button>
              ) : (
                <div className={cx('mt-3 rounded-xl border px-3.5 py-3 text-sm', checkCorrect ? 'border-primary/40 bg-primary-soft' : 'border-accent/40 bg-accent-soft')}>
                  <p className="font-semibold">{checkCorrect ? 'Correct.' : `Not quite — the answer is “${unit.check.answer}”.`}</p>
                  <p className="mt-1 text-muted">{unit.check.explanation}</p>
                  <button
                    className="mt-2 text-xs font-semibold text-primary hover:underline"
                    onClick={() => { setCheckSubmitted(false); setCheckChoice(null) }}
                  >
                    Try again
                  </button>
                </div>
              )}
            </Card>
          ) : null}

          {/* Navigation */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
            <Button
              variant="secondary"
              size="sm"
              disabled={!unit.previous}
              onClick={() => unit.previous && navigate(`/app/workspace/${unit.previous.id}`)}
            >
              <ChevronLeft size={15} /> Previous
            </Button>
            <Button
              size="sm"
              variant={unit.completed ? 'secondary' : 'primary'}
              icon={Check}
              loading={completing}
              onClick={markComplete}
              disabled={unit.completed}
            >
              {unit.completed ? 'Unit completed' : 'Mark unit complete'}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={!unit.next}
              onClick={() => (unit.next ? navigate(`/app/workspace/${unit.next.id}`) : navigate('/app/library'))}
            >
              Next <ChevronRight size={15} />
            </Button>
          </div>
        </div>

        {isAutism ? (
          <aside className="hidden lg:block">
            <div className="sticky top-24">
              <Roadmap units={roadmap} currentId={unit.id} onOpen={(unitId) => navigate(`/app/workspace/${unitId}`)} />
            </div>
          </aside>
        ) : null}
      </div>

      <AssistantPanel
        open={assistantOpen}
        onClose={() => setAssistantOpen(false)}
        unitId={unit.id}
        unitTitle={unit.title}
        profile={user?.profile ?? 'adhd'}
        sourceRef={unit.source_ref}
      />

      <Modal open={Boolean(imageOpen)} onClose={() => setImageOpen(null)} title={imageOpen?.alt || 'Educational image'} wide>
        {imageOpen ? (
          <figure>
            <img src={imageOpen.src} alt={imageOpen.alt} className="mx-auto max-h-[70vh] w-full rounded-xl border border-line bg-white object-contain" />
            <figcaption className="mt-3 text-sm text-muted">
              {imageOpen.caption}
              <span className="mt-1 block text-xs">
                {imageOpen.credit || 'Wikimedia Commons'}
                {imageOpen.license ? ` · ${imageOpen.license}` : ''}
                {imageOpen.source ? (
                  <>
                    {' · '}
                    <a
                      href={imageOpen.source}
                      target="_blank"
                      rel="noreferrer"
                      className="underline decoration-line underline-offset-2 hover:text-primary"
                    >
                      View on Wikimedia Commons
                    </a>
                  </>
                ) : null}
              </span>
            </figcaption>
          </figure>
        ) : null}
      </Modal>

      <Modal
        open={actionOpen}
        onClose={() => setActionOpen(false)}
        title="AI text tools"
        footer={<Button variant="secondary" onClick={() => setActionOpen(false)}>Close</Button>}
      >
        <div className="flex flex-wrap gap-1.5">
          {(Object.keys(ACTION_LABELS) as ActionKey[]).map((key) => (
            <button
              key={key}
              onClick={() => runAction(key)}
              className={cx(
                'rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors',
                activeAction === key ? 'border-primary bg-primary-soft text-primary' : 'border-line text-muted hover:bg-surface-2',
              )}
            >
              {ACTION_LABELS[key]}
            </button>
          ))}
        </div>
        <div className="mt-4 min-h-[8rem] rounded-xl border border-line bg-bg p-4 text-sm leading-relaxed text-ink">
          {actionLoading ? (
            <div className="flex items-center gap-2 text-muted"><Spinner className="h-4 w-4" /> Working with your material…</div>
          ) : (
            <div>
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted">{actionLabel}</p>
              <p className="whitespace-pre-wrap">{actionResult}</p>
            </div>
          )}
        </div>
        <p className="mt-2 flex items-center gap-1 text-[10px] text-muted">
          <CheckCircle2 size={11} className="text-primary" /> The original explanation stays available below — nothing is replaced.
        </p>
      </Modal>
    </div>
  )
}

function Roadmap({ units, currentId, onOpen }: { units: UnitSummary[]; currentId: number; onOpen: (id: number) => void }) {
  const completed = units.filter((unit) => unit.completed).length
  return (
    <Card className="p-4">
      <h3 className="flex items-center gap-2 text-sm font-semibold"><ListChecks size={16} className="text-primary" /> Lesson roadmap</h3>
      <p className="mt-1 text-[11px] text-muted">{completed} of {units.length} activities complete</p>
      <ol className="mt-3 space-y-1">
        {units.map((unit, index) => {
          const isCurrent = unit.id === currentId
          return (
            <li key={unit.id}>
              <button
                onClick={() => onOpen(unit.id)}
                aria-current={isCurrent ? 'step' : undefined}
                className={cx(
                  'flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-left transition-colors',
                  isCurrent ? 'bg-primary-soft' : 'hover:bg-surface-2',
                )}
              >
                <span
                  className={cx(
                    'flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-[10px] font-semibold',
                    unit.completed ? 'border-primary bg-primary text-primary-ink' : isCurrent ? 'border-primary text-primary' : 'border-line text-muted',
                  )}
                >
                  {unit.completed ? <Check size={11} /> : index + 1}
                </span>
                <span className="min-w-0 flex-1">
                  <span className={cx('block truncate text-xs', isCurrent ? 'font-semibold text-ink' : 'text-muted')}>{unit.title}</span>
                  <span className="block text-[10px] text-muted">{unit.est_minutes} min</span>
                </span>
              </button>
            </li>
          )
        })}
      </ol>
      <p className="mt-3 border-t border-line pt-2 text-[10px] leading-relaxed text-muted">
        Navigation stays in the same place on every unit. Nothing changes unexpectedly.
      </p>
    </Card>
  )
}

function LessonPreview({
  unit,
  roadmap,
  onOpen,
}: {
  unit: UnitDetail
  roadmap: UnitSummary[]
  onOpen: (id: number) => void
}) {
  const total = roadmap.reduce((sum, item) => sum + item.est_minutes, 0)
  return (
    <Card className="p-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-sm font-semibold"><Compass size={16} className="text-primary" /> Lesson preview</h3>
        <Badge>{roadmap.length || unit.document_unit_count} units · ~{total || unit.est_minutes * unit.document_unit_count} min</Badge>
      </div>
      <p className="mt-2 text-sm text-muted">
        <span className="font-medium text-ink">{unit.document_title}</span> contains reading sections, educational images,
        quick checks and a practice assessment.
      </p>
      <details className="mt-3">
        <summary className="cursor-pointer text-xs font-semibold text-primary">View the complete sequence</summary>
        <ol className="mt-2 ml-5 list-decimal space-y-1 text-sm text-muted">
          {roadmap.map((item) => (
            <li key={item.id}>
              <button onClick={() => onOpen(item.id)} className="hover:text-ink hover:underline">{item.title}</button>
            </li>
          ))}
          <li>Knowledge assessment</li>
        </ol>
      </details>
    </Card>
  )
}

function ExplicitInstructions() {
  return (
    <Card className="p-4">
      <h3 className="flex items-center gap-2 text-sm font-semibold"><ListChecks size={16} className="text-primary" /> What to do now</h3>
      <ol className="mt-2 ml-5 list-decimal space-y-1 text-sm text-muted">
        <li>Read the introduction under the unit title.</li>
        <li>Read each section below in order, from top to bottom.</li>
        <li>Look at the educational image and read its caption.</li>
        <li>Answer the quick check at the end of the content.</li>
        <li>Select “Mark unit complete”.</li>
        <li>Select “Next” to move to the following unit.</li>
      </ol>
      <p className="mt-3 border-t border-line pt-2 text-[10px] leading-relaxed text-muted">
        The same instructions appear on every unit. Previous and Next are always in the same position.
      </p>
    </Card>
  )
}
