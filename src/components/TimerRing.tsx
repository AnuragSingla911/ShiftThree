import { TURN_DURATION_MS } from '../game/constants.ts'
import { timerProgress } from '../game/timer.ts'

interface TimerRingProps {
  remainingMs: number
  active: boolean
  urgent: boolean
}

const RADIUS = 54
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

export function TimerRing({ remainingMs, active, urgent }: TimerRingProps) {
  const progress = active ? timerProgress(remainingMs) : 0
  const seconds = active ? Math.max(0, remainingMs / 1000) : 0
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
        <span className="timer-value">{active ? seconds.toFixed(1) : '—'}</span>
        <span className="timer-label">{active ? 'seconds' : 'ready'}</span>
      </div>
      <span className="sr-only">
        {active ? `${seconds.toFixed(1)} seconds remaining of ${TURN_DURATION_MS / 1000}` : 'Timer idle'}
      </span>
    </div>
  )
}
