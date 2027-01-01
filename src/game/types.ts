export type Player = 'X' | 'O'

export type CellValue = Player | null

export type Board = [
  CellValue,
  CellValue,
  CellValue,
  CellValue,
  CellValue,
  CellValue,
  CellValue,
  CellValue,
  CellValue,
]

export type MatchStatus = 'idle' | 'playing' | 'gameover'

export type Phase = 'placement' | 'movement'

export type EndReason = 'alignment' | 'timeout' | 'repetition'

export interface LastMove {
  from: number | null
  to: number
  player: Player
}

export interface GameState {
  status: MatchStatus
  phase: Phase | null
  board: Board
  currentPlayer: Player
  startingPlayer: Player
  selectedIndex: number | null
  pawnsPlaced: Record<Player, number>
  winner: Player | null
  winningLine: readonly [number, number, number] | null
  endReason: EndReason | null
  timedOutPlayer: Player | null
  positionCounts: Record<string, number>
  turnId: number
  lastMove: LastMove | null
}

export interface Scoreboard {
  X: number
  O: number
  draws: number
}

export interface Preferences {
  scoreboard: Scoreboard
  soundEnabled: boolean
  nextStarter: Player
}
