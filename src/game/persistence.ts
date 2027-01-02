import { PREFS_STORAGE_KEY } from './constants.ts'
import type { Difficulty, PlayMode, Player, Preferences, Scoreboard, TurnLimit } from './types.ts'

export const DEFAULT_SCOREBOARD: Scoreboard = { X: 0, O: 0, draws: 0 }

export const DEFAULT_PREFERENCES: Preferences = {
  scoreboard: { ...DEFAULT_SCOREBOARD },
  soundEnabled: true,
  nextStarter: 'X',
  playMode: 'computer',
  difficulty: 'standard',
  turnLimit: 20,
}

function isPlayer(value: unknown): value is Player {
  return value === 'X' || value === 'O'
}

function isPlayMode(value: unknown): value is PlayMode {
  return value === 'local' || value === 'computer'
}

function isDifficulty(value: unknown): value is Difficulty {
  return value === 'easy' || value === 'standard' || value === 'expert'
}

function isTurnLimit(value: unknown): value is TurnLimit {
  return value === 5 || value === 10 || value === 20 || value === 0
}

function isScoreboard(value: unknown): value is Scoreboard {
  if (!value || typeof value !== 'object') {
    return false
  }
  const board = value as Record<string, unknown>
  return (
    typeof board.X === 'number' &&
    typeof board.O === 'number' &&
    typeof board.draws === 'number' &&
    Number.isFinite(board.X) &&
    Number.isFinite(board.O) &&
    Number.isFinite(board.draws)
  )
}

export function parsePreferences(raw: string | null): Preferences {
  if (!raw) {
    return { ...DEFAULT_PREFERENCES, scoreboard: { ...DEFAULT_SCOREBOARD } }
  }

  try {
    const parsed: unknown = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') {
      return { ...DEFAULT_PREFERENCES, scoreboard: { ...DEFAULT_SCOREBOARD } }
    }
    const data = parsed as Record<string, unknown>
    return {
      scoreboard: isScoreboard(data.scoreboard)
        ? {
            X: Math.max(0, Math.floor(data.scoreboard.X)),
            O: Math.max(0, Math.floor(data.scoreboard.O)),
            draws: Math.max(0, Math.floor(data.scoreboard.draws)),
          }
        : { ...DEFAULT_SCOREBOARD },
      soundEnabled: typeof data.soundEnabled === 'boolean' ? data.soundEnabled : true,
      nextStarter: isPlayer(data.nextStarter) ? data.nextStarter : 'X',
      playMode: isPlayMode(data.playMode) ? data.playMode : 'computer',
      difficulty: isDifficulty(data.difficulty) ? data.difficulty : 'standard',
      turnLimit: isTurnLimit(data.turnLimit) ? data.turnLimit : 20,
    }
  } catch {
    return { ...DEFAULT_PREFERENCES, scoreboard: { ...DEFAULT_SCOREBOARD } }
  }
}

export function loadPreferences(storage: Pick<Storage, 'getItem'> | null = getDefaultStorage()): Preferences {
  if (!storage) {
    return { ...DEFAULT_PREFERENCES, scoreboard: { ...DEFAULT_SCOREBOARD } }
  }
  try {
    return parsePreferences(storage.getItem(PREFS_STORAGE_KEY))
  } catch {
    return { ...DEFAULT_PREFERENCES, scoreboard: { ...DEFAULT_SCOREBOARD } }
  }
}

export function savePreferences(
  prefs: Preferences,
  storage: Pick<Storage, 'setItem'> | null = getDefaultStorage(),
): void {
  if (!storage) {
    return
  }
  try {
    storage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs))
  } catch {
    // Keep the match playable when storage is blocked or full.
  }
}

function getDefaultStorage(): Storage | null {
  try {
    if (typeof localStorage === 'undefined') {
      return null
    }
    return localStorage
  } catch {
    return null
  }
}
