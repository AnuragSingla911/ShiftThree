import type { Player } from '../game/types.ts'

interface PawnProps {
  player: Player
  selected?: boolean
  winning?: boolean
  entering?: boolean
  moving?: boolean
  slideFrom?: { x: number; y: number } | null
}

export function Pawn({ player, selected, winning, entering, moving, slideFrom }: PawnProps) {
  const style = slideFrom
    ? ({
        ['--slide-x' as string]: `${slideFrom.x}%`,
        ['--slide-y' as string]: `${slideFrom.y}%`,
      } as const)
    : undefined

  return (
    <span
      className={[
        'pawn',
        player === 'X' ? 'pawn-blue' : 'pawn-red',
        selected ? 'pawn-selected' : '',
        winning ? 'pawn-winning' : '',
        entering ? 'pawn-enter' : '',
        moving ? 'pawn-move' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      style={style}
      aria-hidden="true"
    >
      <span className="pawn-mark">{player}</span>
    </span>
  )
}
