import { useEffect, useState } from 'react'
import { Coffee, Pause, Play, RotateCcw, Square, Target } from 'lucide-react'

import { Badge, Button, Card, Modal } from '../../components/ui'
import { cx, formatClock, formatDuration } from '../../lib/format'
import { useAuth } from '../../state/auth'
import { useFocus } from '../../state/focus'
import { useUi } from '../../state/ui'

const DURATIONS = [10, 15, 20, 25]

export function FocusWidget({ unitId, unitTitle }: { unitId: number; unitTitle: string }) {
  const prefs = useAuth((state) => state.prefs)
  const { session, remaining, elapsed, completed, start, pause, resume, end, loading } = useFocus()
  const toast = useUi((state) => state.toast)
  const [minutes, setMinutes] = useState(prefs.focusDuration || 20)
  const [breakUntil, setBreakUntil] = useState<number | null>(null)
  const [tick, setTick] = useState(Date.now())

  useEffect(() => {
    if (breakUntil === null) return
    const interval = window.setInterval(() => setTick(Date.now()), 500)
    return () => window.clearInterval(interval)
  }, [breakUntil])

  const active = session && (session.status === 'running' || session.status === 'paused')
  const duration = session?.duration_sec ?? minutes * 60
  const fraction = session ? Math.min(1, elapsed / Math.max(1, duration)) : 0
  const radius = 52
  const circumference = 2 * Math.PI * radius

  async function startSession(seconds: number) {
    const created = await start(seconds, unitId, unitTitle)
    if (created) toast('Focus session started. One unit, one goal.', 'success')
  }

  async function restart() {
    if (!session) return
    const previousDuration = session.duration_sec
    await end()
    await startSession(previousDuration)
  }

  if (!session) {
    return (
      <Card className="border-primary/30">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-soft text-primary"><Target size={17} /></span>
            <div>
              <h3 className="text-sm font-semibold">Focus session</h3>
              <p className="text-[11px] text-muted">Optional. Choose a duration that feels manageable.</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {DURATIONS.map((value) => (
              <button
                key={value}
                onClick={() => setMinutes(value)}
                className={cx(
                  'rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors',
                  minutes === value ? 'border-primary bg-primary-soft text-primary' : 'border-line text-muted hover:bg-surface-2',
                )}
              >
                {value} min
              </button>
            ))}
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-xs text-muted">
            Custom
            <input
              type="number"
              min={1}
              max={120}
              value={minutes}
              onChange={(event) => setMinutes(Math.max(1, Math.min(120, Number(event.target.value) || 1)))}
              className="field w-20 px-2 py-1.5 text-center text-xs"
              aria-label="Custom focus duration in minutes"
            />
            min
          </label>
          <Button size="sm" icon={Play} loading={loading} onClick={() => startSession(minutes * 60)}>
            Start focus session
          </Button>
          <span className="text-[11px] text-muted">
            Breaks are optional{prefs.breaksEnabled ? ` · suggested ${prefs.breakDuration} min` : ' · turned off in settings'}
          </span>
        </div>
      </Card>
    )
  }

  return (
    <>
      <Card className="border-primary/30">
        <div className="flex flex-col items-center gap-5 sm:flex-row">
          <div className="relative h-32 w-32 shrink-0">
            <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
              <circle cx="60" cy="60" r={radius} fill="none" stroke="var(--surface-2)" strokeWidth="8" />
              <circle
                cx="60"
                cy="60"
                r={radius}
                fill="none"
                stroke="var(--primary)"
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={circumference * (1 - fraction)}
                className="transition-[stroke-dashoffset] duration-500"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-mono text-2xl font-semibold tabular-nums">{formatClock(remaining)}</span>
              <span className="text-[10px] uppercase tracking-wider text-muted">
                {completed ? 'Complete' : session.status === 'paused' ? 'Paused' : 'Remaining'}
              </span>
              {session.unit_id && session.unit_id !== unitId ? (
                <span className="mt-0.5 max-w-[6rem] truncate text-[10px] text-muted">{session.goal}</span>
              ) : null}
            </div>
          </div>

          <div className="flex-1 text-center sm:text-left">
            <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
              <Badge tone="primary"><Target size={11} /> {session.goal || unitTitle}</Badge>
              <Badge>{formatDuration(Math.round(elapsed / 60))} studied</Badge>
            </div>
            <p className="mt-2 text-sm text-muted">
              {completed
                ? 'Timer complete. You can take a break, keep studying or finish here. Nothing stops automatically.'
                : session.status === 'paused'
                  ? 'Paused. Your remaining time is preserved.'
                  : 'Stay with this unit. You can pause, resume or end at any time.'}
            </p>
            <div className="mt-3 flex flex-wrap justify-center gap-2 sm:justify-start">
              {completed ? (
                <>
                  {prefs.breaksEnabled ? (
                    <Button size="sm" variant="secondary" icon={Coffee} onClick={() => setBreakUntil(Date.now() + prefs.breakDuration * 60000)}>
                      Take a {prefs.breakDuration} min break
                    </Button>
                  ) : null}
                  <Button size="sm" icon={Play} onClick={() => startSession(session.duration_sec)}>Continue studying</Button>
                  <Button size="sm" variant="ghost" onClick={() => end()}>Finish</Button>
                </>
              ) : (
                <>
                  <Button
                    size="sm"
                    icon={session.status === 'paused' ? Play : Pause}
                    onClick={() => (session.status === 'paused' ? resume() : pause())}
                  >
                    {session.status === 'paused' ? 'Resume' : 'Pause'}
                  </Button>
                  <Button size="sm" variant="secondary" icon={RotateCcw} onClick={restart}>Restart</Button>
                  <Button size="sm" variant="ghost" icon={Square} onClick={() => end()}>End session</Button>
                </>
              )}
            </div>
          </div>
        </div>
      </Card>

      <Modal
        open={breakUntil !== null}
        onClose={() => setBreakUntil(null)}
        title="Break time"
        footer={
          <>
            <Button variant="ghost" onClick={() => setBreakUntil(null)}>Skip break</Button>
            <Button onClick={() => setBreakUntil(null)}>Back to learning</Button>
          </>
        }
      >
        <p className="text-sm text-muted">Stand up, stretch, get some water. The break is yours to take or skip.</p>
        <p className="mt-4 text-center font-mono text-4xl font-semibold tabular-nums">
          {breakUntil ? formatClock(Math.max(0, (breakUntil - tick) / 1000)) : '00:00'}
        </p>
      </Modal>
    </>
  )
}
