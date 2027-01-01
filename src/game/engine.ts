import {
  EMPTY_BOARD,
  PAWNS_PER_PLAYER,
  REPETITION_LIMIT,
  WIN_LINES,
} from './constants.ts'
import type {
  Board,
  CellValue,
  EndReason,
  GameState,
  Phase,
  Player,
} from './types.ts'

export function opponent(player: Player): Player {
  return player === 'X' ? 'O' : 'X'
}

export function emptyBoard(): Board {
  return [...EMPTY_BOARD]
}

export function cloneBoard(board: Board): Board {
  return [...board]
}

export function positionKey(board: Board, playerToMove: Player): string {
  return `${board.map((cell) => cell ?? '-').join('')}|${playerToMove}`
}

export function findWinningLine(
  board: Board,
  player: Player,
): readonly [number, number, number] | null {
  for (const line of WIN_LINES) {
    if (line.every((index) => board[index] === player)) {
      return line
    }
  }
  return null
}

export function findWinner(
  board: Board,
): { winner: Player; line: readonly [number, number, number] } | null {
  for (const player of ['X', 'O'] as const) {
    const line = findWinningLine(board, player)
    if (line) {
      return { winner: player, line }
    }
  }
  return null
}

export function emptyCells(board: Board): number[] {
  const cells: number[] = []
  for (let index = 0; index < board.length; index += 1) {
    if (board[index] === null) {
      cells.push(index)
    }
  }
  return cells
}

export function ownedCells(board: Board, player: Player): number[] {
  const cells: number[] = []
  for (let index = 0; index < board.length; index += 1) {
    if (board[index] === player) {
      cells.push(index)
    }
  }
  return cells
}

export function remainingUnplaced(state: GameState, player: Player): number {
  return Math.max(0, PAWNS_PER_PLAYER - state.pawnsPlaced[player])
}

export function isValidIndex(index: number): boolean {
  return Number.isInteger(index) && index >= 0 && index < 9
}

export function createIdleState(startingPlayer: Player = 'X'): GameState {
  return {
    status: 'idle',
    phase: null,
    board: emptyBoard(),
    currentPlayer: startingPlayer,
    startingPlayer,
    selectedIndex: null,
    pawnsPlaced: { X: 0, O: 0 },
    winner: null,
    winningLine: null,
    endReason: null,
    timedOutPlayer: null,
    positionCounts: {},
    turnId: 0,
    lastMove: null,
  }
}

export function startMatch(startingPlayer: Player = 'X'): GameState {
  const board = emptyBoard()
  const key = positionKey(board, startingPlayer)
  return {
    status: 'playing',
    phase: 'placement',
    board,
    currentPlayer: startingPlayer,
    startingPlayer,
    selectedIndex: null,
    pawnsPlaced: { X: 0, O: 0 },
    winner: null,
    winningLine: null,
    endReason: null,
    timedOutPlayer: null,
    positionCounts: { [key]: 1 },
    turnId: 1,
    lastMove: null,
  }
}

export function getValidDestinations(state: GameState): number[] {
  if (state.status !== 'playing' || state.phase !== 'movement' || state.selectedIndex === null) {
    return []
  }
  return emptyCells(state.board)
}

export function getInstruction(state: GameState): string {
  if (state.status === 'idle') {
    return 'Start a match to play'
  }
  if (state.status === 'gameover') {
    if (state.endReason === 'timeout' && state.timedOutPlayer) {
      return `${state.timedOutPlayer === 'X' ? 'Blue' : 'Red'} ran out of time`
    }
    if (state.endReason === 'repetition') {
      return 'Draw — board repeated three times'
    }
    if (state.winner) {
      return `${state.winner === 'X' ? 'Blue' : 'Red'} wins`
    }
    return 'Game over'
  }
  if (state.phase === 'placement') {
    return 'Place your pawn'
  }
  if (state.selectedIndex === null) {
    return 'Select a pawn'
  }
  return 'Choose a destination'
}

function finishGame(
  state: GameState,
  winner: Player | null,
  endReason: EndReason,
  winningLine: readonly [number, number, number] | null,
  timedOutPlayer: Player | null = null,
): GameState {
  return {
    ...state,
    status: 'gameover',
    phase: state.phase,
    selectedIndex: null,
    winner,
    winningLine,
    endReason,
    timedOutPlayer,
  }
}

function recordPosition(state: GameState): GameState {
  const key = positionKey(state.board, state.currentPlayer)
  const nextCount = (state.positionCounts[key] ?? 0) + 1
  const positionCounts = { ...state.positionCounts, [key]: nextCount }
  const nextState = { ...state, positionCounts }
  if (nextCount >= REPETITION_LIMIT) {
    return finishGame(nextState, null, 'repetition', null)
  }
  return nextState
}

function advanceTurn(state: GameState, nextPhase: Phase): GameState {
  const advanced: GameState = {
    ...state,
    currentPlayer: opponent(state.currentPlayer),
    selectedIndex: null,
    phase: nextPhase,
    turnId: state.turnId + 1,
  }
  return recordPosition(advanced)
}

function resolveAfterBoardChange(state: GameState): GameState {
  const result = findWinner(state.board)
  if (result) {
    return finishGame(state, result.winner, 'alignment', result.line)
  }

  const placedTotal = state.pawnsPlaced.X + state.pawnsPlaced.O
  const nextPhase: Phase =
    state.phase === 'placement' && placedTotal >= PAWNS_PER_PLAYER * 2
      ? 'movement'
      : (state.phase ?? 'placement')

  return advanceTurn(state, nextPhase)
}

export function placePawn(state: GameState, index: number): GameState {
  if (state.status !== 'playing' || state.phase !== 'placement') {
    return state
  }
  if (!isValidIndex(index) || state.board[index] !== null) {
    return state
  }
  if (state.pawnsPlaced[state.currentPlayer] >= PAWNS_PER_PLAYER) {
    return state
  }

  const board = cloneBoard(state.board)
  board[index] = state.currentPlayer
  const nextState: GameState = {
    ...state,
    board,
    pawnsPlaced: {
      ...state.pawnsPlaced,
      [state.currentPlayer]: state.pawnsPlaced[state.currentPlayer] + 1,
    },
    lastMove: { from: null, to: index, player: state.currentPlayer },
  }
  return resolveAfterBoardChange(nextState)
}

export function selectOrMove(state: GameState, index: number): GameState {
  if (state.status !== 'playing' || state.phase !== 'movement') {
    return state
  }
  if (!isValidIndex(index)) {
    return state
  }

  const cell = state.board[index]

  if (state.selectedIndex === null) {
    if (cell === state.currentPlayer) {
      return { ...state, selectedIndex: index }
    }
    return state
  }

  if (index === state.selectedIndex) {
    return { ...state, selectedIndex: null }
  }

  if (cell === state.currentPlayer) {
    return { ...state, selectedIndex: index }
  }

  if (cell !== null) {
    return state
  }

  return movePawn(state, state.selectedIndex, index)
}

export function movePawn(state: GameState, from: number, to: number): GameState {
  if (state.status !== 'playing' || state.phase !== 'movement') {
    return state
  }
  if (!isValidIndex(from) || !isValidIndex(to) || from === to) {
    return state
  }
  if (state.board[from] !== state.currentPlayer) {
    return state
  }
  if (state.board[to] !== null) {
    return state
  }

  const board = cloneBoard(state.board)
  board[to] = state.currentPlayer
  board[from] = null

  const nextState: GameState = {
    ...state,
    board,
    selectedIndex: null,
    lastMove: { from, to, player: state.currentPlayer },
  }
  return resolveAfterBoardChange(nextState)
}

export function applyCellClick(state: GameState, index: number): GameState {
  if (state.status !== 'playing') {
    return state
  }
  if (state.phase === 'placement') {
    return placePawn(state, index)
  }
  if (state.phase === 'movement') {
    return selectOrMove(state, index)
  }
  return state
}

export function applyTimeout(state: GameState, turnId?: number): GameState {
  if (state.status !== 'playing') {
    return state
  }
  if (turnId !== undefined && turnId !== state.turnId) {
    return state
  }
  return finishGame(state, opponent(state.currentPlayer), 'timeout', null, state.currentPlayer)
}

export function cellOwner(board: Board, index: number): CellValue {
  return board[index] ?? null
}
