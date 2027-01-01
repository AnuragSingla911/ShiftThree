import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { TURN_DURATION_MS } from '../game/constants.ts'
import {
  applyCellClick,
  applyTimeout,
  createIdleState,
  getInstruction,
  getValidDestinations,
  opponent,
  remainingUnplaced,
  startMatch,
} from '../game/engine.ts'
import { loadPreferences, savePreferences } from '../game/persistence.ts'
import { soundEngine } from '../game/sounds.ts'
import { isTurnExpired, isUrgent, remainingTurnMs } from '../game/timer.ts'
import type { GameState, Player, Preferences, Scoreboard } from '../game/types.ts'

function nextScoreboard(scoreboard: Scoreboard, state: GameState): Scoreboard {
  if (state.endReason === 'repetition') {
    return { ...scoreboard, draws: scoreboard.draws + 1 }
  }
  if (state.winner) {
    return { ...scoreboard, [state.winner]: scoreboard[state.winner] + 1 }
  }
  return scoreboard
}

export function useShiftThree() {
  const initialPrefs = useMemo(() => loadPreferences(), [])
  const [prefs, setPrefs] = useState<Preferences>(initialPrefs)
  const [game, setGame] = useState<GameState>(() => createIdleState(initialPrefs.nextStarter))
  const [remainingMs, setRemainingMs] = useState(TURN_DURATION_MS)
  const [howToOpen, setHowToOpen] = useState(false)

  const gameRef = useRef(game)
  const prefsRef = useRef(prefs)
  const turnStartedAtRef = useRef<number | null>(null)
  const recordedTurnRef = useRef<number | null>(null)
  const lastTickSecondRef = useRef<number | null>(null)
  const clickLockRef = useRef(false)

  useEffect(() => {
    gameRef.current = game
  }, [game])

  useEffect(() => {
    prefsRef.current = prefs
  }, [prefs])

  useEffect(() => {
    soundEngine.setEnabled(prefs.soundEnabled)
  }, [prefs.soundEnabled])

  useEffect(() => {
    savePreferences(prefs)
  }, [prefs])

  const persistPrefs = useCallback((updater: (current: Preferences) => Preferences) => {
    setPrefs((current) => {
      const next = updater(current)
      prefsRef.current = next
      return next
    })
  }, [])

  const beginTurnClock = useCallback(() => {
    turnStartedAtRef.current = performance.now()
    lastTickSecondRef.current = null
    setRemainingMs(TURN_DURATION_MS)
  }, [])

  const stopTurnClock = useCallback(() => {
    turnStartedAtRef.current = null
  }, [])

  const recordResult = useCallback((finished: GameState) => {
    if (finished.status !== 'gameover') {
      return
    }
    if (recordedTurnRef.current === finished.turnId) {
      return
    }
    recordedTurnRef.current = finished.turnId
    persistPrefs((current) => ({
      ...current,
      scoreboard: nextScoreboard(current.scoreboard, finished),
      nextStarter: opponent(finished.startingPlayer),
    }))
  }, [persistPrefs])

  const commitGame = useCallback((next: GameState, previous: GameState) => {
    gameRef.current = next
    setGame(next)

    if (next.status === 'gameover' && previous.status === 'playing') {
      stopTurnClock()
      setRemainingMs(0)
      recordResult(next)
      if (next.endReason === 'timeout') {
        soundEngine.play('timeout')
      } else if (next.endReason === 'repetition') {
        soundEngine.play('draw')
      } else {
        soundEngine.play('win')
      }
      return
    }

    if (next.status === 'playing' && next.turnId !== previous.turnId) {
      beginTurnClock()
    }
  }, [beginTurnClock, recordResult, stopTurnClock])

  const startGame = useCallback(() => {
    soundEngine.unlock()
    recordedTurnRef.current = null
    const starter = prefsRef.current.nextStarter
    const next = startMatch(starter)
    gameRef.current = next
    setGame(next)
    beginTurnClock()
  }, [beginTurnClock])

  const playAgain = useCallback(() => {
    startGame()
  }, [startGame])

  const restartMatch = useCallback(() => {
    soundEngine.unlock()
    const current = gameRef.current
    if (current.status === 'idle') {
      startGame()
      return
    }
    recordedTurnRef.current = null
    const next = startMatch(current.startingPlayer)
    gameRef.current = next
    setGame(next)
    beginTurnClock()
  }, [beginTurnClock, startGame])

  const resetScoreboard = useCallback(() => {
    persistPrefs((current) => ({
      ...current,
      scoreboard: { X: 0, O: 0, draws: 0 },
    }))
  }, [persistPrefs])

  const toggleSound = useCallback(() => {
    soundEngine.unlock()
    persistPrefs((current) => {
      const soundEnabled = !current.soundEnabled
      soundEngine.setEnabled(soundEnabled)
      return { ...current, soundEnabled }
    })
  }, [persistPrefs])

  const handleTimeout = useCallback((turnId: number) => {
    const current = gameRef.current
    const next = applyTimeout(current, turnId)
    if (next === current) {
      return
    }
    commitGame(next, current)
  }, [commitGame])

  const handleCellClick = useCallback((index: number) => {
    if (clickLockRef.current) {
      return
    }
    clickLockRef.current = true
    queueMicrotask(() => {
      clickLockRef.current = false
    })

    const current = gameRef.current
    if (current.status !== 'playing') {
      return
    }

    const startedAt = turnStartedAtRef.current
    if (startedAt !== null && isTurnExpired(startedAt, performance.now())) {
      handleTimeout(current.turnId)
      return
    }

    const next = applyCellClick(current, index)
    if (next === current) {
      soundEngine.play('invalid')
      return
    }

    if (next.selectedIndex !== current.selectedIndex && next.board === current.board) {
      soundEngine.play('select')
      gameRef.current = next
      setGame(next)
      return
    }

    if (current.phase === 'placement') {
      soundEngine.play('place')
    } else {
      soundEngine.play('move')
    }

    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(12)
    }

    commitGame(next, current)
  }, [commitGame, handleTimeout])

  useEffect(() => {
    if (game.status !== 'playing') {
      return
    }

    let frame = 0
    const turnId = game.turnId

    const tick = () => {
      const startedAt = turnStartedAtRef.current
      if (startedAt === null) {
        return
      }
      const now = performance.now()
      const remaining = remainingTurnMs(startedAt, now)
      setRemainingMs(remaining)

      const wholeSeconds = Math.ceil(remaining / 1000)
      if (remaining > 0 && lastTickSecondRef.current !== wholeSeconds) {
        lastTickSecondRef.current = wholeSeconds
        soundEngine.play(isUrgent(remaining) ? 'urgent' : 'tick')
      }

      if (isTurnExpired(startedAt, now)) {
        handleTimeout(turnId)
        return
      }
      frame = requestAnimationFrame(tick)
    }

    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [game.status, game.turnId, handleTimeout])

  const validDestinations = useMemo(() => getValidDestinations(game), [game])
  const instruction = useMemo(() => getInstruction(game), [game])
  const urgent = game.status === 'playing' && isUrgent(remainingMs)

  return {
    game,
    remainingMs,
    urgent,
    instruction,
    validDestinations,
    howToOpen,
    soundEnabled: prefs.soundEnabled,
    scoreboard: prefs.scoreboard,
    remainingBlue: remainingUnplaced(game, 'X'),
    remainingRed: remainingUnplaced(game, 'O'),
    setHowToOpen,
    startGame,
    playAgain,
    restartMatch,
    resetScoreboard,
    toggleSound,
    handleCellClick,
  }
}

export function playerName(player: Player): string {
  return player === 'X' ? 'Blue' : 'Red'
}
