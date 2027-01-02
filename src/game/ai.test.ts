import { describe, expect, it } from 'vitest'
import { applyComputerAction, chooseComputerAction, listComputerActions, previewComputerAction } from './ai.ts'
import { applyCellClick, startMatch } from './engine.ts'
import type { Board, GameState, Player } from './types.ts'

function play(cells: number[]): GameState {
  return cells.reduce((state, cell) => applyCellClick(state, cell), startMatch('X'))
}

function movementState(board: Board, currentPlayer: Player): GameState {
  return {
    ...startMatch('X'),
    phase: 'movement',
    board,
    currentPlayer,
    pawnsPlaced: { X: 3, O: 3 },
  }
}

describe('computer opponent', () => {
  it('lists only legal placement cells', () => {
    const state = applyCellClick(startMatch('O'), 4)
    const actions = listComputerActions(state)
    expect(actions.every((action) => action.kind === 'place')).toBe(true)
    expect(actions.map((action) => (action.kind === 'place' ? action.index : -1))).not.toContain(4)
    expect(actions).toHaveLength(8)
  })

  it('takes an immediate winning placement', () => {
    // O to move, O already has 3 and 4, so 5 wins.
    const state = play([0, 3, 1, 4, 8])
    expect(state.currentPlayer).toBe('O')
    const action = chooseComputerAction(state, 'expert', () => 0.99)
    expect(action).toEqual({ kind: 'place', index: 5 })
  })

  it('blocks an immediate opponent win', () => {
    // X has 0 and 1, O to move, must block 2.
    const state = play([0, 4, 1])
    expect(state.currentPlayer).toBe('O')
    const action = chooseComputerAction(state, 'standard', () => 0.99)
    expect(action).toEqual({ kind: 'place', index: 2 })
  })

  it('takes a winning movement', () => {
    const board: Board = ['O', 'O', null, 'X', 'X', 'O', null, null, 'X']
    const state = movementState(board, 'O')
    const action = chooseComputerAction(state, 'expert', () => 0)
    expect(action?.kind).toBe('move')
    const next = applyComputerAction(state, action!)
    expect(next.winner).toBe('O')
  })

  it('completes a movement after the pawn is already selected', () => {
    const board: Board = ['X', 'O', 'X', 'O', null, 'X', 'O', null, null]
    const state = { ...movementState(board, 'O'), selectedIndex: 3 }
    const next = previewComputerAction(state, { kind: 'move', from: 3, to: 8 })
    expect(next.board[3]).toBeNull()
    expect(next.board[8]).toBe('O')
    expect(next.currentPlayer).toBe('X')
    expect(next.selectedIndex).toBeNull()
  })

  it('never returns an illegal action', () => {
    const state = play([0, 1, 2, 3, 6, 5])
    expect(state.phase).toBe('movement')
    const action = chooseComputerAction(state, 'standard', () => 0.3)
    expect(action).not.toBeNull()
    const next = applyComputerAction(state, action!)
    expect(next).not.toBe(state)
    expect(next.board.filter(Boolean)).toHaveLength(6)
  })
})
