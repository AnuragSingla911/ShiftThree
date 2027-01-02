import type { Board, Player } from './types.ts'

export const BOARD_SIZE = 9
export const PAWNS_PER_PLAYER = 3
export const TURN_DURATION_MS = 20000
export const TURN_LIMIT_OPTIONS: ReadonlyArray<5 | 10 | 20 | 0> = [5, 10, 20, 0]
export const URGENT_THRESHOLD_MS = 2000
export const REPETITION_LIMIT = 3

export const WIN_LINES: ReadonlyArray<readonly [number, number, number]> = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
]

export const EMPTY_BOARD: Board = [null, null, null, null, null, null, null, null, null]

export const PLAYER_LABEL: Record<Player, string> = {
  X: 'Blue',
  O: 'Red',
}

export const PREFS_STORAGE_KEY = 'shiftthree.prefs.v1'
