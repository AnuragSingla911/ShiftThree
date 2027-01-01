import { describe, expect, it } from 'vitest'
import { DEFAULT_PREFERENCES, parsePreferences } from './persistence.ts'

describe('preference persistence', () => {
  it('returns defaults for missing or invalid data', () => {
    expect(parsePreferences(null)).toEqual(DEFAULT_PREFERENCES)
    expect(parsePreferences('not-json')).toEqual(DEFAULT_PREFERENCES)
    expect(parsePreferences('{"scoreboard":{"X":"nope"}}').scoreboard).toEqual({
      X: 0,
      O: 0,
      draws: 0,
    })
  })

  it('restores scoreboard, sound, and next starter', () => {
    const parsed = parsePreferences(
      JSON.stringify({
        scoreboard: { X: 4, O: 2, draws: 1 },
        soundEnabled: false,
        nextStarter: 'O',
      }),
    )
    expect(parsed).toEqual({
      scoreboard: { X: 4, O: 2, draws: 1 },
      soundEnabled: false,
      nextStarter: 'O',
    })
  })
})
