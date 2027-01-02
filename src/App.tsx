import { useEffect } from 'react'
import { Board } from './components/Board.tsx'
import { Celebration } from './components/Celebration.tsx'
import { HowToPlay } from './components/HowToPlay.tsx'
import { Pawn } from './components/Pawn.tsx'
import { TimerRing } from './components/TimerRing.tsx'
import { TURN_LIMIT_OPTIONS } from './game/constants.ts'
import { playerName, useShiftThree } from './hooks/useShiftThree.ts'
import type { Difficulty, PlayMode, Player, TurnLimit } from './game/types.ts'

function turnLimitLabel(limit: TurnLimit): string {
  return limit === 0 ? 'Unlimited' : `${limit}s`
}

function difficultyLabel(difficulty: Difficulty): string {
  if (difficulty === 'easy') return 'Easy'
  if (difficulty === 'expert') return 'Expert'
  return 'Standard'
}

function PlayerCard({
  player,
  active,
  remaining,
  wins,
  role,
}: {
  player: Player
  active: boolean
  remaining: number
  wins: number
  role: string
}) {
  return (
    <section className={`player-card ${player === 'X' ? 'player-blue' : 'player-red'} ${active ? 'player-active' : ''}`}>
      <div className="player-card-top">
        <Pawn player={player} />
        <div>
          <p className="player-kicker">{role}</p>
          <h2>{playerName(player)}</h2>
        </div>
      </div>
      <div className="player-meta">
        <span>{remaining} pawn{remaining === 1 ? '' : 's'} left</span>
        <span>{wins} wins</span>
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
    playMode,
    difficulty,
    turnLimit,
    unlimited,
    durationMs,
    boardLocked,
    remainingBlue,
    remainingRed,
    setHowToOpen,
    setPlayMode,
    setDifficulty,
    setTurnLimit,
    startGame,
    playAgain,
    restartMatch,
    returnToMenu,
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
      if (howToOpen || boardLocked) {
        return
      }
      const numeric = Number(event.key)
      if (numeric >= 1 && numeric <= 9) {
        handleCellClick(numeric - 1)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [boardLocked, handleCellClick, howToOpen, setHowToOpen])

  const playing = game.status === 'playing'
  const inMatch = game.status !== 'idle'
  const phaseLabel =
    game.status === 'idle' ? 'Lobby' : game.status === 'gameover' ? 'Match over' : game.phase === 'placement' ? 'Placement' : 'Movement'
  const blueRole = playMode === 'computer' ? 'You' : 'Player 1'
  const redRole = playMode === 'computer' ? 'Computer' : 'Player 2'

  return (
    <div className="app-shell">
      <Celebration game={game} />
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <div>
            <p className="eyebrow">Shift Three</p>
            <h1>{inMatch ? (playMode === 'computer' ? 'Vs Computer' : 'Local Match') : 'Play'}</h1>
          </div>
        </div>
        <div className="topbar-actions">
          <button type="button" className="btn btn-ghost" onClick={() => setHowToOpen(true)}>
            How to Play
          </button>
          <button type="button" className="icon-toggle" onClick={toggleSound} aria-pressed={soundEnabled} aria-label={soundEnabled ? 'Sound on' : 'Sound off'}>
            {soundEnabled ? 'Sound' : 'Muted'}
          </button>
        </div>
      </header>

      {game.status === 'idle' ? (
        <main className="lobby">
          <section className="lobby-hero">
            <p className="eyebrow">Three pawns. Then shift.</p>
            <h2>Choose a match</h2>
            <p className="lobby-copy">
              Place three pawns, then move one piece to any empty cell. Line up three to win. Each turn uses the clock you select.
            </p>
          </section>

          <section className="mode-grid" aria-label="Game mode">
            {([
              ['computer', 'Play vs Computer', 'You play Blue. The computer plays Red.'],
              ['local', '2 Players', 'Share this device and take turns.'],
            ] as const).map(([mode, title, copy]) => (
              <button
                key={mode}
                type="button"
                className={`mode-card ${playMode === mode ? 'mode-card-active' : ''}`}
                onClick={() => setPlayMode(mode as PlayMode)}
              >
                <strong>{title}</strong>
                <span>{copy}</span>
              </button>
            ))}
          </section>

          {playMode === 'computer' ? (
            <section className="option-block">
              <p className="option-label">Difficulty</p>
              <div className="chip-row">
                {(['easy', 'standard', 'expert'] as const).map((level) => (
                  <button
                    key={level}
                    type="button"
                    className={`chip ${difficulty === level ? 'chip-active' : ''}`}
                    onClick={() => setDifficulty(level)}
                  >
                    {difficultyLabel(level)}
                  </button>
                ))}
              </div>
            </section>
          ) : null}

          <section className="option-block">
            <p className="option-label">Turn clock</p>
            <div className="chip-row">
              {TURN_LIMIT_OPTIONS.map((limit) => (
                <button
                  key={limit}
                  type="button"
                  className={`chip ${turnLimit === limit ? 'chip-active' : ''}`}
                  onClick={() => setTurnLimit(limit)}
                >
                  {turnLimitLabel(limit)}
                </button>
              ))}
            </div>
          </section>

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

          <div className="lobby-actions">
            <button type="button" className="btn btn-primary btn-lg" onClick={startGame}>
              Start Match
            </button>
            <button type="button" className="btn" onClick={resetScoreboard}>
              Reset Scoreboard
            </button>
          </div>
        </main>
      ) : (
        <main className="stage">
          <PlayerCard
            player="X"
            active={playing && game.currentPlayer === 'X'}
            remaining={remainingBlue}
            wins={scoreboard.X}
            role={blueRole}
          />

          <section className="play-column">
            <div className="status-row">
              <span className="phase-pill">{phaseLabel}</span>
              <span className={`turn-pill ${game.currentPlayer === 'X' ? 'turn-blue' : 'turn-red'}`}>
                {playing
                  ? playMode === 'computer' && game.currentPlayer === 'O'
                    ? 'Computer to move'
                    : `${playerName(game.currentPlayer)} to move`
                  : 'Turn clock stopped'}
              </span>
            </div>

            <TimerRing
              remainingMs={remainingMs}
              active={playing}
              urgent={urgent}
              unlimited={unlimited}
              durationMs={durationMs}
            />

            <p className="instruction" aria-live="polite">
              {instruction}
            </p>

            <Board
              game={game}
              validDestinations={validDestinations}
              onCellClick={handleCellClick}
              locked={boardLocked}
            />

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
                <div className="result-actions">
                  <button type="button" className="btn btn-primary" onClick={playAgain}>
                    Play Again
                  </button>
                  <button type="button" className="btn" onClick={returnToMenu}>
                    Main Menu
                  </button>
                </div>
              </div>
            ) : (
              <div className="match-actions">
                <button type="button" className="btn" onClick={restartMatch}>
                  Restart Match
                </button>
                <button type="button" className="btn" onClick={returnToMenu}>
                  Main Menu
                </button>
              </div>
            )}
          </section>

          <PlayerCard
            player="O"
            active={playing && game.currentPlayer === 'O'}
            remaining={remainingRed}
            wins={scoreboard.O}
            role={redRole}
          />
        </main>
      )}

      <HowToPlay open={howToOpen} onClose={() => setHowToOpen(false)} />
    </div>
  )
}
