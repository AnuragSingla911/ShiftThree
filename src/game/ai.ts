import {
  applyCellClick,
  emptyCells,
  findWinner,
  movePawn,
  opponent,
  ownedCells,
  placePawn,
} from './engine.ts'
import type { Board, GameState, Player } from './types.ts'

export type Difficulty = 'easy' | 'standard' | 'expert'

export type ComputerAction =
  | { kind: 'place'; index: number }
  | { kind: 'move'; from: number; to: number }

const WIN_SCORE = 100_000

export function listComputerActions(state: GameState): ComputerAction[] {
  if (state.status !== 'playing') {
    return []
  }

  if (state.phase === 'placement') {
    return emptyCells(state.board).map((index) => ({ kind: 'place', index }))
  }

  if (state.phase === 'movement') {
    const actions: ComputerAction[] = []
    for (const from of ownedCells(state.board, state.currentPlayer)) {
      for (const to of emptyCells(state.board)) {
        actions.push({ kind: 'move', from, to })
      }
    }
    return actions
  }

  return []
}

export function applyComputerAction(state: GameState, action: ComputerAction): GameState {
  if (action.kind === 'place') {
    return placePawn(state, action.index)
  }
  return movePawn(state, action.from, action.to)
}

function actionKey(action: ComputerAction): string {
  return action.kind === 'place' ? `p${action.index}` : `m${action.from}-${action.to}`
}

function findImmediateWin(state: GameState, player: Player): ComputerAction | null {
  if (state.currentPlayer !== player) {
    return null
  }
  for (const action of listComputerActions(state)) {
    const next = applyComputerAction(state, action)
    if (next.winner === player) {
      return action
    }
  }
  return null
}

function evaluateBoard(board: Board, aiPlayer: Player): number {
  const winner = findWinner(board)
  if (winner?.winner === aiPlayer) {
    return WIN_SCORE
  }
  if (winner) {
    return -WIN_SCORE
  }

  const rival = opponent(aiPlayer)
  let score = 0
  if (board[4] === aiPlayer) score += 18
  if (board[4] === rival) score -= 18

  for (const line of [
    [0, 1, 2],
    [3, 4, 5],
    [6, 7, 8],
    [0, 3, 6],
    [1, 4, 7],
    [2, 5, 8],
    [0, 4, 8],
    [2, 4, 6],
  ] as const) {
    const values = line.map((index) => board[index])
    const mine = values.filter((value) => value === aiPlayer).length
    const theirs = values.filter((value) => value === rival).length
    if (mine === 2 && theirs === 0) score += 28
    if (theirs === 2 && mine === 0) score -= 32
    if (mine === 1 && theirs === 0) score += 4
    if (theirs === 1 && mine === 0) score -= 4
  }

  return score
}

function evaluateState(state: GameState, aiPlayer: Player, depth: number): number {
  if (state.status === 'gameover') {
    if (state.winner === aiPlayer) return WIN_SCORE - depth
    if (state.winner) return -WIN_SCORE + depth
    return 0
  }
  return evaluateBoard(state.board, aiPlayer)
}

function search(
  state: GameState,
  aiPlayer: Player,
  depth: number,
  alpha: number,
  beta: number,
): number {
  if (state.status !== 'playing' || depth === 0) {
    return evaluateState(state, aiPlayer, depth)
  }

  const actions = listComputerActions(state)
  if (actions.length === 0) {
    return evaluateState(state, aiPlayer, depth)
  }

  const maximizing = state.currentPlayer === aiPlayer
  if (maximizing) {
    let best = -Infinity
    for (const action of actions) {
      best = Math.max(best, search(applyComputerAction(state, action), aiPlayer, depth - 1, alpha, beta))
      alpha = Math.max(alpha, best)
      if (beta <= alpha) break
    }
    return best
  }

  let best = Infinity
  for (const action of actions) {
    best = Math.min(best, search(applyComputerAction(state, action), aiPlayer, depth - 1, alpha, beta))
    beta = Math.min(beta, best)
    if (beta <= alpha) break
  }
  return best
}

function depthFor(difficulty: Difficulty): number {
  if (difficulty === 'easy') return 1
  if (difficulty === 'standard') return 4
  return 7
}

export function chooseComputerAction(
  state: GameState,
  difficulty: Difficulty = 'standard',
  random: () => number = Math.random,
): ComputerAction | null {
  const actions = listComputerActions(state)
  if (actions.length === 0) {
    return null
  }

  const winning = findImmediateWin(state, state.currentPlayer)
  if (winning && (difficulty !== 'easy' || random() > 0.25)) {
    return winning
  }

  const rival = opponent(state.currentPlayer)
  const threat = findImmediateWin(
    { ...state, currentPlayer: rival, selectedIndex: null },
    rival,
  )
  if (threat && difficulty !== 'easy') {
    const blocking = actions.find((action) => {
      const next = applyComputerAction(state, action)
      return !findImmediateWin({ ...next, currentPlayer: rival, selectedIndex: null }, rival)
    })
    if (blocking) {
      return blocking
    }
  }

  if (difficulty === 'easy' && random() < 0.55) {
    return actions[Math.floor(random() * actions.length)] ?? actions[0]
  }

  const depth = depthFor(difficulty)
  let bestScore = -Infinity
  let bestActions: ComputerAction[] = []

  for (const action of actions) {
    const score = search(applyComputerAction(state, action), state.currentPlayer, depth - 1, -Infinity, Infinity)
    if (score > bestScore) {
      bestScore = score
      bestActions = [action]
    } else if (score === bestScore) {
      bestActions.push(action)
    }
  }

  bestActions.sort((left, right) => actionKey(left).localeCompare(actionKey(right)))
  return bestActions[Math.floor(random() * bestActions.length)] ?? bestActions[0] ?? actions[0]
}

export function previewComputerAction(state: GameState, action: ComputerAction): GameState {
  if (action.kind === 'place') {
    return applyCellClick(state, action.index)
  }
  const selected = applyCellClick(state, action.from)
  return applyCellClick(selected, action.to)
}
