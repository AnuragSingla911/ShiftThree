import type { GameState } from '../game/types.ts'

interface CelebrationProps {
  game: GameState
}

const PIECES = Array.from({ length: 28 }, (_, index) => index)

export function Celebration({ game }: CelebrationProps) {
  if (game.status !== 'gameover' || game.endReason !== 'alignment') {
    return null
  }

  const tone = game.winner === 'X' ? 'celebrate-blue' : 'celebrate-red'

  return (
    <div className={`celebration ${tone}`} aria-hidden="true">
      {PIECES.map((piece) => (
        <span
          key={piece}
          className="confetti"
          style={{
            left: `${(piece * 17) % 100}%`,
            animationDelay: `${(piece % 8) * 0.08}s`,
            animationDuration: `${1.6 + (piece % 5) * 0.18}s`,
          }}
        />
      ))}
    </div>
  )
}
