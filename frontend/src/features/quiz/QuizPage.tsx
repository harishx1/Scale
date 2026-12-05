import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ClipboardCheck,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react'

import { Badge, Button, Card, EmptyState, ProgressBar, Spinner } from '../../components/ui'
import { api, ApiError } from '../../lib/api'
import { cx } from '../../lib/format'
import type {
  DocumentSummary,
  QuestionFeedback,
  QuizQuestion,
  QuizResult,
  QuizRun,
  UnitDetail,
  UnitSummary,
} from '../../lib/types'
import { useUi } from '../../state/ui'

const DIFFICULTIES = ['basic', 'intermediate', 'advanced'] as const
const TYPE_OPTIONS = [
  { id: 'mcq' as const, label: 'Multiple choice' },
  { id: 'tf' as const, label: 'True / false' },
  { id: 'fill' as const, label: 'Fill in the blank' },
]

/** Answers may carry accepted alternatives separated by "|". Show the primary one. */
function prettyAnswer(value: string | undefined): string {
  if (!value) return '—'
  return value.split('|')[0].trim()
}

export function QuizPage() {
  const { unitId } = useParams()
  const id = unitId ? Number(unitId) : null
  const navigate = useNavigate()
  const toast = useUi((state) => state.toast)

  const [unit, setUnit] = useState<UnitDetail | null>(null)
  const [loadingUnit, setLoadingUnit] = useState(Boolean(id))
  const [documents, setDocuments] = useState<DocumentSummary[]>([])
  const [unitLists, setUnitLists] = useState<Record<number, UnitSummary[]>>({})
  const [loadingDocs, setLoadingDocs] = useState(!id)

  const [difficulty, setDifficulty] = useState<(typeof DIFFICULTIES)[number]>('intermediate')
  const [count, setCount] = useState(5)
  const [types, setTypes] = useState<Array<'mcq' | 'tf' | 'fill'>>(['mcq', 'tf', 'fill'])

  const [run, setRun] = useState<QuizRun | null>(null)
  const [step, setStep] = useState<'config' | 'quiz' | 'results'>('config')
  const [index, setIndex] = useState(0)
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [draft, setDraft] = useState('')
  const [feedback, setFeedback] = useState<QuestionFeedback | null>(null)
  const [generating, setGenerating] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [result, setResult] = useState<QuizResult | null>(null)

  useEffect(() => {
    setStep('config')
    setRun(null)
    setResult(null)
    setAnswers({})
    setFeedback(null)
    setDraft('')
    if (!id) {
      setLoadingDocs(true)
      api.get<DocumentSummary[]>('/documents').then(setDocuments).catch(() => {}).finally(() => setLoadingDocs(false))
      return
    }
    setLoadingUnit(true)
    api.get<UnitDetail>(`/units/${id}`)
      .then(setUnit)
      .catch((error) => toast(error instanceof ApiError ? error.message : 'Could not load this unit.', 'error'))
      .finally(() => setLoadingUnit(false))
  }, [id, toast])

  async function loadUnits(docId: number) {
    if (unitLists[docId]) return
    try {
      const data = await api.get<{ units: UnitSummary[] }>(`/documents/${docId}`)
      setUnitLists((current) => ({ ...current, [docId]: data.units }))
    } catch {
      toast('Could not load units for this material.', 'error')
    }
  }

  async function generate() {
    if (!id) return
    setGenerating(true)
    try {
      const data = await api.post<QuizRun>('/quiz/generate', {
        unit_id: id,
        difficulty,
        count,
        types,
      })
      setRun(data)
      setIndex(0)
      setAnswers({})
      setDraft('')
      setFeedback(null)
      setStep('quiz')
      window.scrollTo({ top: 0 })
    } catch (error) {
      toast(error instanceof ApiError ? error.message : 'Could not generate the quiz.', 'error')
    } finally {
      setGenerating(false)
    }
  }

  async function submitAnswer(question: QuizQuestion) {
    const answer = draft.trim()
    if (!answer) {
      toast('Choose or type an answer first.', 'info')
      return
    }
    if (!run) return
    setSubmitting(true)
    try {
      const data = await api.post<QuestionFeedback>(`/quiz/${run.quiz.id}/answer`, {
        question_id: question.id,
        answer,
      })
      setAnswers((current) => ({ ...current, [question.id]: answer }))
      setFeedback(data)
    } catch (error) {
      toast(error instanceof ApiError ? error.message : 'Could not check that answer.', 'error')
    } finally {
      setSubmitting(false)
    }
  }

  async function next() {
    if (!run) return
    if (index + 1 < run.questions.length) {
      setIndex(index + 1)
      setDraft('')
      setFeedback(null)
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }
    setSubmitting(true)
    try {
      const data = await api.post<QuizResult>(`/quiz/${run.quiz.id}/finish`, { answers })
      setResult(data)
      setStep('results')
      window.scrollTo({ top: 0 })
    } catch (error) {
      toast(error instanceof ApiError ? error.message : 'Could not finish the quiz.', 'error')
    } finally {
      setSubmitting(false)
    }
  }

  function restart() {
    setStep('config')
    setRun(null)
    setResult(null)
    setAnswers({})
    setFeedback(null)
    setDraft('')
  }

  if (id && loadingUnit) {
    return <div className="mx-auto max-w-2xl space-y-4"><div className="h-10 w-2/3 rounded shimmer" /><div className="h-72 rounded-2xl shimmer" /></div>
  }

  if (!id) {
    return (
      <div className="mx-auto max-w-3xl space-y-5">
        <div>
          <h2 className="font-display text-2xl tracking-tight sm:text-3xl">Practice and assessment</h2>
          <p className="mt-1 text-sm text-muted">Choose a learning unit. Questions are generated only from that unit's material.</p>
        </div>
        {loadingDocs ? (
          <div className="h-64 rounded-2xl shimmer" />
        ) : documents.length === 0 ? (
          <Card><EmptyState icon={ClipboardCheck} title="No material to practise yet" description="Upload a document or open the sample chapter, then return here to test your understanding." action={<Button onClick={() => navigate('/app/library')}>Go to my learning</Button>} /></Card>
        ) : (
          <div className="space-y-3">
            {documents.map((doc) => (
              <Card key={doc.id}>
                <button onClick={() => loadUnits(doc.id)} className="flex w-full items-center justify-between gap-3 text-left">
                  <div>
                    <h3 className="text-sm font-semibold">{doc.title}</h3>
                    <p className="text-[11px] text-muted">{doc.unit_count} units · {doc.completed_count} completed</p>
                  </div>
                  <Badge>Choose a unit</Badge>
                </button>
                {unitLists[doc.id] ? (
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    {unitLists[doc.id].map((unit) => (
                      <Link
                        key={unit.id}
                        to={`/app/practice/${unit.id}`}
                        className="flex items-center justify-between gap-2 rounded-xl border border-line px-3 py-2.5 text-sm transition-colors hover:bg-surface-2"
                      >
                        <span className="min-w-0 truncate">{unit.title}</span>
                        <ArrowRight size={14} className="shrink-0 text-muted" />
                      </Link>
                    ))}
                  </div>
                ) : null}
              </Card>
            ))}
          </div>
        )}
      </div>
    )
  }

  if (!unit) {
    return (
      <Card>
        <EmptyState icon={ClipboardCheck} title="Unit not available" description="Return to your library and choose a learning unit." action={<Button onClick={() => navigate('/app/library')}>My learning</Button>} />
      </Card>
    )
  }

  if (step === 'results' && result) {
    return (
      <div className="mx-auto max-w-2xl space-y-5">
        <div className="flex items-center justify-between">
          <Link to={`/app/workspace/${unit.id}`} className="inline-flex items-center gap-1 text-xs font-medium text-muted hover:text-ink">
            <ArrowLeft size={13} /> Back to lesson
          </Link>
          <Badge>Attempt saved</Badge>
        </div>
        <Card className="text-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">{result.unit_title}</p>
          <div className="relative mx-auto mt-4 h-36 w-36">
            <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
              <circle cx="60" cy="60" r="52" fill="none" stroke="var(--surface-2)" strokeWidth="9" />
              <circle
                cx="60" cy="60" r="52" fill="none" stroke="var(--primary)" strokeWidth="9" strokeLinecap="round"
                strokeDasharray={2 * Math.PI * 52}
                strokeDashoffset={2 * Math.PI * 52 * (1 - result.accuracy / 100)}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-3xl font-semibold tabular-nums">{result.accuracy}%</span>
              <span className="text-[10px] uppercase tracking-wider text-muted">Accuracy</span>
            </div>
          </div>
          <p className="mt-3 text-sm text-muted">{result.score} of {result.total} correct</p>
          <p className="mt-1 text-[11px] text-muted">This is a practice result, not a measure of ability or a clinical assessment.</p>
        </Card>

        {result.revision.length ? (
          <Card>
            <h3 className="text-sm font-semibold">Concepts to revisit</h3>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {result.revision.map((concept) => <span key={concept} className="chip">{concept}</span>)}
            </div>
            <p className="mt-2 text-[11px] text-muted">These appeared in answers that were not correct this time.</p>
          </Card>
        ) : (
          <Card className="flex items-center gap-2 border-primary/30 bg-primary-soft/40 text-sm">
            <CheckCircle2 size={17} className="text-primary" /> Every concept was answered correctly.
          </Card>
        )}

        <Card className="divide-y divide-line p-0">
          {result.results.map((entry, entryIndex) => (
            <div key={entry.question_id} className="p-4">
              <div className="flex items-start gap-2.5">
                <span className={cx('mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full', entry.correct ? 'bg-primary text-primary-ink' : 'bg-accent-soft text-accent')}>
                  {entry.correct ? <Check size={11} /> : <X size={11} />}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-medium">{entryIndex + 1}. {entry.prompt}</p>
                  <p className="mt-1 text-xs text-muted">Your answer: {entry.your_answer || '—'}</p>
                  {!entry.correct ? <p className="text-xs font-medium text-primary">Correct answer: {prettyAnswer(entry.correct_answer)}</p> : null}
                  <p className="mt-1 text-xs text-muted">{entry.explanation}</p>
                </div>
              </div>
            </div>
          ))}
        </Card>

        <div className="flex flex-wrap gap-2">
          <Button icon={RotateCcw} onClick={restart}>Try another quiz</Button>
          <Button variant="secondary" onClick={() => navigate(`/app/workspace/${unit.id}`)}>Return to lesson</Button>
        </div>
      </div>
    )
  }

  if (step === 'quiz' && run) {
    const question = run.questions[index]
    const answered = Boolean(feedback)
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs text-muted">
            <ClipboardCheck size={14} className="text-primary" />
            <span className="max-w-[16rem] truncate">{run.quiz.unit_title}</span>
            <Badge>{run.quiz.difficulty}</Badge>
          </div>
          <span className="text-xs text-muted">Question {index + 1} of {run.questions.length}</span>
        </div>
        <ProgressBar value={((index + (answered ? 1 : 0)) / run.questions.length) * 100} />

        <Card>
          <Badge>{question.type === 'mcq' ? 'Multiple choice' : question.type === 'tf' ? 'True or false' : 'Fill in the blank'}</Badge>
          <h2 className="mt-3 text-lg font-semibold leading-snug">{question.prompt}</h2>

          {question.type === 'fill' ? (
            <input
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              disabled={answered}
              className="field mt-4"
              placeholder="Type your answer…"
              aria-label="Your answer"
            />
          ) : (
            <div className={cx('mt-4 grid gap-2', question.type === 'tf' ? 'grid-cols-2' : '')}>
              {question.options.map((option) => {
                const selected = draft === option
                const isCorrectOption = answered && option === feedback?.correct_answer
                const isWrongSelection = answered && selected && !feedback?.correct
                return (
                  <button
                    key={option}
                    onClick={() => !answered && setDraft(option)}
                    disabled={answered}
                    className={cx(
                      'rounded-xl border px-3.5 py-3 text-left text-sm transition-colors',
                      isCorrectOption
                        ? 'border-primary bg-primary-soft'
                        : isWrongSelection
                          ? 'border-red-400/60 bg-red-500/10'
                          : selected
                            ? 'border-primary bg-primary-soft'
                            : 'border-line text-muted hover:bg-surface-2 hover:text-ink',
                    )}
                  >
                    {option}
                  </button>
                )
              })}
            </div>
          )}

          {feedback ? (
            <div className={cx('mt-4 rounded-xl border px-3.5 py-3', feedback.correct ? 'border-primary/40 bg-primary-soft' : 'border-accent/40 bg-accent-soft')}>
              <p className="flex items-center gap-1.5 text-sm font-semibold">
                {feedback.correct ? <><CheckCircle2 size={15} className="text-primary" /> Correct</> : <><X size={15} className="text-accent" /> Not quite</>}
              </p>
              {!feedback.correct ? <p className="mt-1 text-xs text-muted">Correct answer: <span className="font-medium text-ink">{prettyAnswer(feedback.correct_answer)}</span></p> : null}
              <p className="mt-1 text-sm text-muted">{feedback.explanation}</p>
              {feedback.concept ? <p className="mt-1 text-[11px] text-muted">Concept: {feedback.concept}</p> : null}
            </div>
          ) : null}

          <div className="mt-5 flex justify-end gap-2">
            {!answered ? (
              <Button loading={submitting} onClick={() => submitAnswer(question)}>Submit answer</Button>
            ) : (
              <Button onClick={next} loading={submitting} iconRight={ArrowRight}>
                {index + 1 < run.questions.length ? 'Next question' : 'See results'}
              </Button>
            )}
          </div>
        </Card>
        <button onClick={restart} className="text-xs font-medium text-muted hover:text-ink">Cancel and change settings</button>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="flex items-center justify-between">
        <Link to={`/app/workspace/${unit.id}`} className="inline-flex items-center gap-1 text-xs font-medium text-muted hover:text-ink">
          <ArrowLeft size={13} /> Back to lesson
        </Link>
        <Badge><Sparkles size={11} /> AI practice</Badge>
      </div>
      <Card>
        <h2 className="font-display text-2xl tracking-tight">Test your understanding</h2>
        <p className="mt-1 text-sm text-muted">
          {unit.title} · questions stay within this unit's material.
        </p>

        <div className="mt-5 space-y-4">
          <div>
            <p className="label">Difficulty</p>
            <div className="grid grid-cols-3 gap-2">
              {DIFFICULTIES.map((level) => (
                <button
                  key={level}
                  onClick={() => setDifficulty(level)}
                  className={cx(
                    'rounded-xl border px-2 py-2 text-xs font-medium capitalize transition-colors',
                    difficulty === level ? 'border-primary bg-primary-soft text-primary' : 'border-line text-muted hover:bg-surface-2',
                  )}
                >
                  {level}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="label">Number of questions</p>
            <div className="flex flex-wrap gap-1.5">
              {[3, 4, 5, 6, 8].map((value) => (
                <button
                  key={value}
                  onClick={() => setCount(value)}
                  className={cx(
                    'rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors',
                    count === value ? 'border-primary bg-primary-soft text-primary' : 'border-line text-muted hover:bg-surface-2',
                  )}
                >
                  {value}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="label">Question types</p>
            <div className="flex flex-wrap gap-1.5">
              {TYPE_OPTIONS.map((option) => {
                const active = types.includes(option.id)
                return (
                  <button
                    key={option.id}
                    onClick={() => {
                      const nextTypes = active ? types.filter((type) => type !== option.id) : [...types, option.id]
                      setTypes(nextTypes.length ? nextTypes : [option.id])
                    }}
                    className={cx(
                      'rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors',
                      active ? 'border-primary bg-primary-soft text-primary' : 'border-line text-muted hover:bg-surface-2',
                    )}
                  >
                    {option.label}
                  </button>
                )
              })}
            </div>
          </div>
        </div>

        <Button className="mt-5 w-full" icon={ClipboardCheck} loading={generating} onClick={generate}>
          Generate quiz
        </Button>
      </Card>
      <p className="text-center text-[11px] text-muted">
        Quiz performance is feedback for revision only. It is never used to judge ability or diagnose a condition.
      </p>
    </div>
  )
}
