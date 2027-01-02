import { TURN_DURATION_MS } from '../game/constants.ts'
import { displaySeconds, timerProgress } from '../game/timer.ts'

interface TimerRingProps {
  remainingMs: number
  active: boolean
  urgent: boolean
  unlimited?: boolean
  durationMs?: number
}

const RADIUS = 54
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

export function TimerRing({
  remainingMs,
  active,
  urgent,
  unlimited = false,
  durationMs = TURN_DURATION_MS,
}: TimerRingProps) {
  const progress = active && !unlimited ? timerProgress(remainingMs, durationMs) : unlimited && active ? 1 : 0
  const seconds = active && !unlimited ? displaySeconds(remainingMs) : unlimited && active ? '∞' : '—'
  const offset = CIRCUMFERENCE * (1 - progress)

  return (
    <div className={`timer-ring ${urgent ? 'timer-urgent' : ''} ${active ? 'timer-active' : ''}`}>
      <svg viewBox="0 0 128 128" className="timer-svg" aria-hidden="true">
        <circle className="timer-track" cx="64" cy="64" r={RADIUS} />
        <circle
          className="timer-progress"
          cx="64"
          cy="64"
          r={RADIUS}
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={offset}
        />
      </svg>
      <div className="timer-readout">
        <span className="timer-value">{seconds}</span>
        <span className="timer-label">{active ? (unlimited ? 'unlimited' : 'seconds') : 'ready'}</span>
      </div>
      <span className="sr-only">
        {active
          ? unlimited
            ? 'Unlimited turn time'
            : `${seconds} seconds remaining of ${durationMs / 1000}`
          : 'Timer idle'}
      </span>
    </div>
  )
}
