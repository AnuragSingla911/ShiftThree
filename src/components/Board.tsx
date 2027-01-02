import { Pawn } from './Pawn.tsx'
import type { GameState } from '../game/types.ts'

interface BoardProps {
  game: GameState
  validDestinations: number[]
  onCellClick: (index: number) => void
  locked?: boolean
}

function slideOffset(from: number, to: number): { x: number; y: number } {
  const fromRow = Math.floor(from / 3)
  const fromCol = from % 3
  const toRow = Math.floor(to / 3)
  const toCol = to % 3
  return {
    x: (fromCol - toCol) * 100,
    y: (fromRow - toRow) * 100,
  }
}

function lineGeometry(line: readonly [number, number, number]) {
  const point = (index: number) => ({
    x: ((index % 3) + 0.5) * (100 / 3),
    y: (Math.floor(index / 3) + 0.5) * (100 / 3),
  })
  return { start: point(line[0]), end: point(line[2]) }
}

export function Board({ game, validDestinations, onCellClick, locked = false }: BoardProps) {
  const winning = new Set(game.winningLine ?? [])
  const destinations = new Set(validDestinations)
  const line = game.winningLine ? lineGeometry(game.winningLine) : null

  return (
    <div className="board-shell">
      <div className="board" role="grid" aria-label="Shift Three board">
        {game.board.map((cell, index) => {
          const selected = game.selectedIndex === index
          const isDestination = destinations.has(index)
          const isLastTarget = game.lastMove?.to === index
          const moving = Boolean(isLastTarget && game.lastMove?.from !== null)
          const entering = Boolean(isLastTarget && game.lastMove?.from === null)
          const slideFrom =
            moving && game.lastMove?.from !== null && game.lastMove
              ? slideOffset(game.lastMove.from, index)
              : null
          const row = Math.floor(index / 3) + 1
          const col = (index % 3) + 1
          const label = cell
            ? `Row ${row}, column ${col}, ${cell === 'X' ? 'Blue' : 'Red'} pawn`
            : `Row ${row}, column ${col}, empty`

          return (
            <button
              key={index}
              type="button"
              className={[
                'cell',
                selected ? 'cell-selected' : '',
                isDestination ? 'cell-destination' : '',
                winning.has(index) ? 'cell-winning' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              onClick={() => onCellClick(index)}
              disabled={game.status !== 'playing' || locked}
              aria-label={label}
            >
              {cell ? (
                <Pawn
                  player={cell}
                  selected={selected}
                  winning={winning.has(index)}
                  entering={entering}
                  moving={moving}
                  slideFrom={slideFrom}
                />
              ) : isDestination ? (
                <span className="destination-dot" />
              ) : null}
            </button>
          )
        })}
        {line ? (
          <svg className="win-line" viewBox="0 0 100 100" aria-hidden="true">
            <line
              x1={line.start.x}
              y1={line.start.y}
              x2={line.end.x}
              y2={line.end.y}
              className={game.winner === 'X' ? 'win-line-blue' : 'win-line-red'}
            />
          </svg>
        ) : null}
      </div>
    </div>
  )
}
