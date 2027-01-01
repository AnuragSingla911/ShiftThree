import { describe, expect, it } from 'vitest'
import { TURN_DURATION_MS } from './constants.ts'
import { isTurnExpired, isUrgent, remainingTurnMs, timerProgress } from './timer.ts'

describe('turn timer', () => {
  it('counts down from twenty seconds', () => {
    expect(remainingTurnMs(1000, 1000)).toBe(TURN_DURATION_MS)
    expect(remainingTurnMs(1000, 2500)).toBe(18500)
    expect(remainingTurnMs(1000, 22000)).toBe(0)
  })

  it('expires at exactly twenty seconds', () => {
    expect(isTurnExpired(0, 19999)).toBe(false)
    expect(isTurnExpired(0, 20000)).toBe(true)
    expect(isTurnExpired(0, 20001)).toBe(true)
  })

  it('marks the last two seconds as urgent', () => {
    expect(isUrgent(2001)).toBe(false)
    expect(isUrgent(2000)).toBe(true)
    expect(isUrgent(1)).toBe(true)
    expect(isUrgent(0)).toBe(false)
  })

  it('reports normalized progress', () => {
    expect(timerProgress(20000)).toBe(1)
    expect(timerProgress(10000)).toBe(0.5)
    expect(timerProgress(0)).toBe(0)
  })
})
