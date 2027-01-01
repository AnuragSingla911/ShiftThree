import { TURN_DURATION_MS, URGENT_THRESHOLD_MS } from './constants.ts'

export function remainingTurnMs(startedAt: number, now: number, durationMs = TURN_DURATION_MS): number {
  return Math.max(0, durationMs - (now - startedAt))
}

export function isTurnExpired(startedAt: number, now: number, durationMs = TURN_DURATION_MS): boolean {
  return now - startedAt >= durationMs
}

export function isUrgent(remainingMs: number, thresholdMs = URGENT_THRESHOLD_MS): boolean {
  return remainingMs <= thresholdMs && remainingMs > 0
}

export function timerProgress(remainingMs: number, durationMs = TURN_DURATION_MS): number {
  if (durationMs <= 0) {
    return 0
  }
  return Math.min(1, Math.max(0, remainingMs / durationMs))
}
