import { describe, expect, it } from 'vitest'
import { WIN_LINES } from './constants.ts'
import {
  applyCellClick,
  applyTimeout,
  createIdleState,
  emptyBoard,
  findWinner,
  getInstruction,
  getValidDestinations,
  movePawn,
  opponent,
  placePawn,
  remainingUnplaced,
  selectOrMove,
  startMatch,
} from './engine.ts'
import type { Board, GameState, Player } from './types.ts'

function playPlacements(state: GameState, cells: number[]): GameState {
  return cells.reduce((current, cell) => applyCellClick(current, cell), state)
}

function boardFrom(values: Array<Player | null>): Board {
  return values as Board
}

function movementState(board: Board, currentPlayer: Player = 'X'): GameState {
  const started = startMatch('X')
  return {
    ...started,
    phase: 'movement',
    board,
    currentPlayer,
    pawnsPlaced: { X: 3, O: 3 },
    selectedIndex: null,
  }
}

describe('winning combinations', () => {
  it.each(WIN_LINES.map((line) => ({ line })))('detects a win on line $line for both players', ({ line }) => {
    for (const player of ['X', 'O'] as const) {
      const board = emptyBoard()
      for (const index of line) {
        board[index] = player
      }
      const result = findWinner(board)
      expect(result).toEqual({ winner: player, line })
    }
  })

  it('returns null when no player has three in a row', () => {
    const board = boardFrom(['X', 'O', 'X', 'O', 'X', 'O', 'O', 'X', null])
    expect(findWinner(board)).toBeNull()
  })
})

describe('placement phase', () => {
  it('lets Player 1 start and place on an empty cell', () => {
    const state = startMatch('X')
    expect(state.currentPlayer).toBe('X')
    expect(state.phase).toBe('placement')
    const next = placePawn(state, 4)
    expect(next.board[4]).toBe('X')
    expect(next.currentPlayer).toBe('O')
    expect(next.pawnsPlaced.X).toBe(1)
    expect(remainingUnplaced(next, 'X')).toBe(2)
  })

  it('rejects placement on an occupied cell', () => {
    const afterFirst = placePawn(startMatch('X'), 0)
    const rejected = placePawn(afterFirst, 0)
    expect(rejected).toBe(afterFirst)
    expect(rejected.board[0]).toBe('X')
    expect(rejected.currentPlayer).toBe('O')
  })

  it('declares a winner during placement', () => {
    // X: 0,1,2  O: 3,4
    const state = playPlacements(startMatch('X'), [0, 3, 1, 4, 2])
    expect(state.status).toBe('gameover')
    expect(state.winner).toBe('X')
    expect(state.endReason).toBe('alignment')
    expect(state.winningLine).toEqual([0, 1, 2])
  })

  it('lets Player 2 win on the sixth placement', () => {
    // X: 0,1,5  O: 3,4,2? wait O needs a line.
    // X: 0, 1, 8   O: 3, 4, 5  -> O wins after 6th
    const state = playPlacements(startMatch('X'), [0, 3, 1, 4, 8, 5])
    expect(state.status).toBe('gameover')
    expect(state.winner).toBe('O')
    expect(state.winningLine).toEqual([3, 4, 5])
  })

  it('transitions to movement after six placements with no winner', () => {
    // X: 0, 2, 6  O: 1, 3, 5
    const state = playPlacements(startMatch('X'), [0, 1, 2, 3, 6, 5])
    expect(state.status).toBe('playing')
    expect(state.phase).toBe('movement')
    expect(state.currentPlayer).toBe('X')
    expect(state.pawnsPlaced).toEqual({ X: 3, O: 3 })
    expect(state.board.filter(Boolean)).toHaveLength(6)
    expect(getInstruction(state)).toBe('Select a pawn')
  })

  it('ignores placement clicks after the game ends', () => {
    const won = playPlacements(startMatch('X'), [0, 3, 1, 4, 2])
    const ignored = applyCellClick(won, 8)
    expect(ignored).toBe(won)
  })
})

describe('movement rules', () => {
  const openBoard = boardFrom(['X', 'O', 'X', 'O', null, 'O', 'X', null, null])

  it('requires selecting an owned pawn before moving', () => {
    const state = movementState(openBoard, 'X')
    const ignoredEmpty = applyCellClick(state, 4)
    expect(ignoredEmpty.selectedIndex).toBeNull()
    expect(ignoredEmpty.board).toEqual(openBoard)

    const ignoredOpponent = applyCellClick(state, 1)
    expect(ignoredOpponent.selectedIndex).toBeNull()
  })

  it('selects a pawn and highlights every empty destination', () => {
    const selected = applyCellClick(movementState(openBoard, 'X'), 0)
    expect(selected.selectedIndex).toBe(0)
    expect(getValidDestinations(selected)).toEqual([4, 7, 8])
    expect(getInstruction(selected)).toBe('Choose a destination')
  })

  it('allows changing or clearing the selection without moving', () => {
    const selected = applyCellClick(movementState(openBoard, 'X'), 0)
    const changed = applyCellClick(selected, 2)
    expect(changed.selectedIndex).toBe(2)
    expect(changed.board).toEqual(openBoard)
    expect(changed.currentPlayer).toBe('X')

    const cleared = applyCellClick(changed, 2)
    expect(cleared.selectedIndex).toBeNull()
    expect(cleared.board).toEqual(openBoard)
  })

  it('moves a pawn to any empty cell, including non-adjacent cells', () => {
    const selected = applyCellClick(movementState(openBoard, 'X'), 0)
    const moved = applyCellClick(selected, 8)
    expect(moved.board[0]).toBeNull()
    expect(moved.board[8]).toBe('X')
    expect(moved.currentPlayer).toBe('O')
    expect(moved.selectedIndex).toBeNull()
    expect(moved.lastMove).toEqual({ from: 0, to: 8, player: 'X' })
  })

  it('cannot move opponent pawns, capture, or swap', () => {
    const state = movementState(openBoard, 'X')
    expect(movePawn(state, 1, 4)).toBe(state)
    expect(movePawn(state, 0, 1)).toBe(state)
    expect(movePawn(state, 0, 2)).toBe(state)

    const selected = selectOrMove(state, 0)
    const blocked = applyCellClick(selected, 1)
    expect(blocked.board).toEqual(openBoard)
    expect(blocked.currentPlayer).toBe('X')
    expect(blocked.selectedIndex).toBe(0)
  })

  it('declares a winner during movement', () => {
    const board = boardFrom(['X', 'X', null, 'O', 'O', 'X', null, null, 'O'])
    const selected = applyCellClick(movementState(board, 'X'), 5)
    const moved = applyCellClick(selected, 2)
    expect(moved.status).toBe('gameover')
    expect(moved.winner).toBe('X')
    expect(moved.winningLine).toEqual([0, 1, 2])
  })
})

describe('phase transitions and match flow', () => {
  it('starts idle until a match begins', () => {
    const idle = createIdleState('O')
    expect(idle.status).toBe('idle')
    expect(applyCellClick(idle, 0)).toBe(idle)
  })

  it('honors the starting player for a match', () => {
    const state = startMatch('O')
    expect(state.currentPlayer).toBe('O')
    const next = applyCellClick(state, 4)
    expect(next.board[4]).toBe('O')
    expect(next.currentPlayer).toBe('X')
  })

  it('does not reset selection-only actions as completed turns', () => {
    const board = boardFrom(['X', 'O', 'X', 'O', null, 'O', 'X', null, null])
    const started = movementState(board, 'X')
    const selected = applyCellClick(started, 0)
    expect(selected.turnId).toBe(started.turnId)
    expect(selected.currentPlayer).toBe('X')
  })
})

describe('timeout handling', () => {
  it('awards the win to the opponent when the current player times out', () => {
    const state = startMatch('X')
    const timedOut = applyTimeout(state, state.turnId)
    expect(timedOut.status).toBe('gameover')
    expect(timedOut.winner).toBe('O')
    expect(timedOut.timedOutPlayer).toBe('X')
    expect(timedOut.endReason).toBe('timeout')
  })

  it('ignores a stale timeout from a previous turn', () => {
    const afterMove = applyCellClick(startMatch('X'), 0)
    const stale = applyTimeout(afterMove, 1)
    expect(stale).toBe(afterMove)
    expect(stale.status).toBe('playing')
  })

  it('prevents moves after timeout', () => {
    const timedOut = applyTimeout(startMatch('X'))
    const ignored = applyCellClick(timedOut, 4)
    expect(ignored).toBe(timedOut)
    expect(ignored.board[4]).toBeNull()
  })

  it('does not time out an idle or finished match', () => {
    const idle = createIdleState()
    expect(applyTimeout(idle)).toBe(idle)
    const won = playPlacements(startMatch('X'), [0, 3, 1, 4, 2])
    expect(applyTimeout(won)).toBe(won)
  })
})

describe('draw by threefold repetition', () => {
  it('declares a draw when the same board and player-to-move occurs three times', () => {
    // Reach:
    // X O X
    // O _ O
    // X _ _
    let state = playPlacements(startMatch('X'), [0, 1, 2, 3, 6, 5])
    expect(state.phase).toBe('movement')
    expect(state.currentPlayer).toBe('X')

    const cycle = () => {
      state = applyCellClick(state, 6)
      state = applyCellClick(state, 7) // X 6 -> 7
      state = applyCellClick(state, 5)
      state = applyCellClick(state, 8) // O 5 -> 8
      state = applyCellClick(state, 7)
      state = applyCellClick(state, 6) // X 7 -> 6
      state = applyCellClick(state, 8)
      state = applyCellClick(state, 5) // O 8 -> 5, back to start
    }

    cycle()
    expect(state.status).toBe('playing')
    cycle()
    expect(state.status).toBe('gameover')
    expect(state.endReason).toBe('repetition')
    expect(state.winner).toBeNull()
  })

  it('lets a winning move take priority over repetition', () => {
    const board = boardFrom(['X', 'X', null, 'O', 'O', 'X', null, null, 'O'])
    let state = movementState(board, 'X')
    const winningKeyBoard = boardFrom(['X', 'X', 'X', 'O', 'O', null, null, null, 'O'])
    state = {
      ...state,
      positionCounts: {
        ...state.positionCounts,
        [`${winningKeyBoard.map((cell) => cell ?? '-').join('')}|O`]: 2,
      },
    }
    state = applyCellClick(state, 5)
    state = applyCellClick(state, 2)
    expect(state.status).toBe('gameover')
    expect(state.endReason).toBe('alignment')
    expect(state.winner).toBe('X')
  })
})

describe('helpers', () => {
  it('returns the opposing player', () => {
    expect(opponent('X')).toBe('O')
    expect(opponent('O')).toBe('X')
  })
})
