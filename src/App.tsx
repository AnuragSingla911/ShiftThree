import { useEffect } from 'react'
import { Board } from './components/Board.tsx'
import { Celebration } from './components/Celebration.tsx'
import { HowToPlay } from './components/HowToPlay.tsx'
import { Pawn } from './components/Pawn.tsx'
import { TimerRing } from './components/TimerRing.tsx'
import { TURN_DURATION_MS } from './game/constants.ts'
import { playerName, useShiftThree } from './hooks/useShiftThree.ts'
import type { Player } from './game/types.ts'

function PlayerCard({
  player,
  active,
  remaining,
  wins,
}: {
  player: Player
  active: boolean
  remaining: number
  wins: number
}) {
  return (
    <section className={`player-card ${player === 'X' ? 'player-blue' : 'player-red'} ${active ? 'player-active' : ''}`}>
      <div className="player-card-top">
        <Pawn player={player} />
        <div>
          <p className="player-kicker">{player === 'X' ? 'Player 1' : 'Player 2'}</p>
          <h2>{playerName(player)}</h2>
        </div>
      </div>
      <div className="player-meta">
        <span>{remaining} pawn{remaining === 1 ? '' : 's'} left</span>
        <span>{wins} win{wins === 1 ? '' : 's'}</span>
      </div>
    </section>
  )
}

export default function App() {
  const {
    game,
    remainingMs,
    urgent,
    instruction,
    validDestinations,
    howToOpen,
    soundEnabled,
    scoreboard,
    remainingBlue,
    remainingRed,
    setHowToOpen,
    startGame,
    playAgain,
    restartMatch,
    resetScoreboard,
    toggleSound,
    handleCellClick,
  } = useShiftThree()

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setHowToOpen(false)
        return
      }
      const numeric = Number(event.key)
      if (numeric >= 1 && numeric <= 9) {
        handleCellClick(numeric - 1)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [handleCellClick, setHowToOpen])

  const playing = game.status === 'playing'
  const phaseLabel =
    game.status === 'idle' ? 'Ready' : game.status === 'gameover' ? 'Match over' : game.phase === 'placement' ? 'Placement' : 'Movement'

  return (
    <div className="app-shell">
      <Celebration game={game} />
      <header className="topbar">
        <div>
          <p className="eyebrow">Local two-player</p>
          <h1>Shift Three</h1>
        </div>
        <button type="button" className="btn btn-ghost" onClick={toggleSound} aria-pressed={soundEnabled}>
          {soundEnabled ? 'Sound On' : 'Sound Off'}
        </button>
      </header>

      <section className="scoreboard" aria-label="Scoreboard">
        <div>
          <span>Blue</span>
          <strong>{scoreboard.X}</strong>
        </div>
        <div>
          <span>Draws</span>
          <strong>{scoreboard.draws}</strong>
        </div>
        <div>
          <span>Red</span>
          <strong>{scoreboard.O}</strong>
        </div>
      </section>

      <main className="stage">
        <PlayerCard
          player="X"
          active={playing && game.currentPlayer === 'X'}
          remaining={remainingBlue}
          wins={scoreboard.X}
        />

        <section className="play-column">
          <div className="status-row">
            <span className="phase-pill">{phaseLabel}</span>
            <span className={`turn-pill ${game.currentPlayer === 'X' ? 'turn-blue' : 'turn-red'}`}>
              {playing ? `${playerName(game.currentPlayer)} to move` : game.status === 'idle' ? `${playerName(game.startingPlayer)} starts` : 'Turn clock stopped'}
            </span>
          </div>

          <TimerRing remainingMs={remainingMs} active={playing} urgent={urgent} />

          <p className="instruction" aria-live="polite">
            {instruction}
          </p>

          {game.status === 'idle' ? (
            <div className="hero-board">
              <Board game={game} validDestinations={[]} onCellClick={() => undefined} />
              <div className="hero-copy">
                <p>Three pawns each. Place, then shift. Twenty seconds a turn.</p>
                <button type="button" className="btn btn-primary btn-lg" onClick={startGame}>
                  Start Game
                </button>
              </div>
            </div>
          ) : (
            <Board game={game} validDestinations={validDestinations} onCellClick={handleCellClick} />
          )}

          {game.status === 'gameover' ? (
            <div className={`result-banner ${game.winner === 'X' ? 'result-blue' : game.winner === 'O' ? 'result-red' : 'result-draw'}`}>
              <p className="result-kicker">
                {game.endReason === 'timeout' ? 'Time out' : game.endReason === 'repetition' ? 'Repetition' : 'Three in a row'}
              </p>
              <h2>
                {game.endReason === 'repetition'
                  ? 'Draw'
                  : `${playerName(game.winner ?? 'X')} wins`}
              </h2>
              <button type="button" className="btn btn-primary" onClick={playAgain}>
                Play Again
              </button>
            </div>
          ) : null}
        </section>

        <PlayerCard
          player="O"
          active={playing && game.currentPlayer === 'O'}
          remaining={remainingRed}
          wins={scoreboard.O}
        />
      </main>

      <footer className="controls">
        {game.status === 'idle' ? (
          <button type="button" className="btn btn-primary" onClick={startGame}>
            Start Game
          </button>
        ) : (
          <button type="button" className="btn btn-primary" onClick={playAgain} disabled={game.status !== 'gameover'}>
            Play Again
          </button>
        )}
        <button type="button" className="btn" onClick={restartMatch}>
          Restart Match
        </button>
        <button type="button" className="btn" onClick={resetScoreboard}>
          Reset Scoreboard
        </button>
        <button type="button" className="btn" onClick={() => setHowToOpen(true)}>
          How to Play
        </button>
        <button type="button" className="btn" onClick={toggleSound}>
          {soundEnabled ? 'Sound On' : 'Sound Off'}
        </button>
      </footer>

      <p className="footnote">Each turn lasts {TURN_DURATION_MS / 1000} seconds. Tap a cell or use keys 1–9.</p>

      <HowToPlay open={howToOpen} onClose={() => setHowToOpen(false)} />
    </div>
  )
}
