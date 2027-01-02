import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { TURN_DURATION_MS } from '../game/constants.ts'
import { chooseComputerAction, previewComputerAction } from '../game/ai.ts'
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
import { isTurnExpired, isUrgent, remainingTurnMs, turnLimitToMs } from '../game/timer.ts'
import type { Difficulty, GameState, PlayMode, Player, Preferences, Scoreboard, TurnLimit } from '../game/types.ts'

const COMPUTER_PLAYER: Player = 'O'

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
  const [remainingMs, setRemainingMs] = useState(() => turnLimitToMs(initialPrefs.turnLimit) ?? TURN_DURATION_MS)
  const [howToOpen, setHowToOpenState] = useState(false)
  const [computerThinking, setComputerThinking] = useState(false)
  const [clockPaused, setClockPaused] = useState(false)

  const gameRef = useRef(game)
  const prefsRef = useRef(prefs)
  const turnStartedAtRef = useRef<number | null>(null)
  const recordedTurnRef = useRef<number | null>(null)
  const lastTickSecondRef = useRef<number | null>(null)
  const clickLockRef = useRef(false)
  const computerTimersRef = useRef<number[]>([])
  const pausedRemainingRef = useRef<number | null>(null)
  const howToOpenRef = useRef(false)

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

  const clearComputerTimers = useCallback(() => {
    for (const timer of computerTimersRef.current) {
      window.clearTimeout(timer)
    }
    computerTimersRef.current = []
    setComputerThinking(false)
  }, [])

  const currentDurationMs = useCallback(() => turnLimitToMs(prefsRef.current.turnLimit), [])

  const beginTurnClock = useCallback((remainingOverride?: number) => {
    const duration = currentDurationMs()
    lastTickSecondRef.current = null
    pausedRemainingRef.current = null
    setClockPaused(false)
    if (duration === null) {
      turnStartedAtRef.current = null
      setRemainingMs(0)
      return
    }
    const remaining = remainingOverride ?? duration
    turnStartedAtRef.current = performance.now() - (duration - remaining)
    setRemainingMs(remaining)
  }, [currentDurationMs])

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
    clearComputerTimers()
    recordedTurnRef.current = null
    const starter = prefsRef.current.nextStarter
    const next = startMatch(starter)
    gameRef.current = next
    setGame(next)
    beginTurnClock()
  }, [beginTurnClock, clearComputerTimers])

  const playAgain = useCallback(() => {
    startGame()
  }, [startGame])

  const restartMatch = useCallback(() => {
    soundEngine.unlock()
    const current = gameRef.current
    if (current.status !== 'playing') {
      return
    }
    clearComputerTimers()
    recordedTurnRef.current = null
    const next = startMatch(current.startingPlayer)
    gameRef.current = next
    setGame(next)
    beginTurnClock()
  }, [beginTurnClock, clearComputerTimers])

  const returnToMenu = useCallback(() => {
    clearComputerTimers()
    stopTurnClock()
    recordedTurnRef.current = null
    const next = createIdleState(prefsRef.current.nextStarter)
    gameRef.current = next
    setGame(next)
    setRemainingMs(turnLimitToMs(prefsRef.current.turnLimit) ?? 0)
    setClockPaused(false)
    pausedRemainingRef.current = null
  }, [clearComputerTimers, stopTurnClock])

  const resetScoreboard = useCallback(() => {
    persistPrefs((current) => ({
      ...current,
      scoreboard: { X: 0, O: 0, draws: 0 },
    }))
  }, [persistPrefs])

  const setPlayMode = useCallback((playMode: PlayMode) => {
    persistPrefs((current) => ({ ...current, playMode }))
  }, [persistPrefs])

  const setDifficulty = useCallback((difficulty: Difficulty) => {
    persistPrefs((current) => ({ ...current, difficulty }))
  }, [persistPrefs])

  const setTurnLimit = useCallback((turnLimit: TurnLimit) => {
    persistPrefs((current) => ({ ...current, turnLimit }))
  }, [persistPrefs])

  const setHowToOpen = useCallback((open: boolean) => {
    howToOpenRef.current = open
    setHowToOpenState(open)
    const current = gameRef.current
    const duration = turnLimitToMs(prefsRef.current.turnLimit)
    if (open) {
      if (current.status === 'playing' && duration !== null && turnStartedAtRef.current !== null) {
        pausedRemainingRef.current = remainingTurnMs(turnStartedAtRef.current, performance.now(), duration)
        turnStartedAtRef.current = null
        setRemainingMs(pausedRemainingRef.current)
        setClockPaused(true)
      }
      clearComputerTimers()
      return
    }
    if (pausedRemainingRef.current !== null && current.status === 'playing') {
      beginTurnClock(pausedRemainingRef.current)
    }
  }, [beginTurnClock, clearComputerTimers])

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
    clearComputerTimers()
    commitGame(next, current)
  }, [clearComputerTimers, commitGame])

  const isComputerTurn = useCallback((state: GameState) => {
    return prefsRef.current.playMode === 'computer' && state.status === 'playing' && state.currentPlayer === COMPUTER_PLAYER
  }, [])

  const handleCellClick = useCallback((index: number) => {
    if (clickLockRef.current) {
      return
    }
    clickLockRef.current = true
    queueMicrotask(() => {
      clickLockRef.current = false
    })

    const current = gameRef.current
    if (current.status !== 'playing' || isComputerTurn(current) || howToOpenRef.current) {
      return
    }

    const duration = turnLimitToMs(prefsRef.current.turnLimit)
    const startedAt = turnStartedAtRef.current
    if (duration !== null && startedAt !== null && isTurnExpired(startedAt, performance.now(), duration)) {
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
  }, [commitGame, handleTimeout, isComputerTurn])

  useEffect(() => {
    if (game.status !== 'playing' || clockPaused) {
      return
    }
    const duration = turnLimitToMs(prefs.turnLimit)
    if (duration === null) {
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
      const remaining = remainingTurnMs(startedAt, now, duration)
      setRemainingMs(remaining)

      const wholeSeconds = Math.ceil(remaining / 1000)
      if (remaining > 0 && lastTickSecondRef.current !== wholeSeconds) {
        lastTickSecondRef.current = wholeSeconds
        soundEngine.play(isUrgent(remaining) ? 'urgent' : 'tick')
      }

      if (isTurnExpired(startedAt, now, duration)) {
        handleTimeout(turnId)
        return
      }
      frame = requestAnimationFrame(tick)
    }

    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [clockPaused, game.status, game.turnId, handleTimeout, prefs.turnLimit])

  useEffect(() => {
    if (!isComputerTurn(game) || howToOpen) {
      setComputerThinking(false)
      return
    }

    const turnId = game.turnId
    setComputerThinking(true)

    const thinkTimer = window.setTimeout(() => {
      const current = gameRef.current
      if (current.turnId !== turnId || !isComputerTurn(current)) {
        return
      }

      const action = chooseComputerAction(current, prefsRef.current.difficulty)
      if (!action) {
        setComputerThinking(false)
        return
      }

      if (action.kind === 'move') {
        const selected = applyCellClick(current, action.from)
        gameRef.current = selected
        setGame(selected)
        soundEngine.play('select')
      }

      const finishTimer = window.setTimeout(() => {
        const latest = gameRef.current
        if (latest.turnId !== turnId || latest.status !== 'playing') {
          return
        }
        const next = previewComputerAction(
          action.kind === 'move' ? { ...current, selectedIndex: action.from } : current,
          action,
        )
        if (next.board === current.board && next.status === current.status) {
          setComputerThinking(false)
          return
        }
        soundEngine.play(action.kind === 'place' ? 'place' : 'move')
        commitGame(next, current)
        setComputerThinking(false)
      }, action.kind === 'move' ? 340 : 80)

      computerTimersRef.current.push(finishTimer)
    }, 620)

    computerTimersRef.current.push(thinkTimer)
    return () => {
      clearComputerTimers()
    }
  }, [clearComputerTimers, commitGame, game.currentPlayer, game.status, game.turnId, howToOpen, isComputerTurn, prefs.playMode])

  const validDestinations = useMemo(() => getValidDestinations(game), [game])
  const instruction = useMemo(() => {
    if (computerThinking) {
      return 'Computer is thinking'
    }
    if (prefs.playMode === 'computer' && game.status === 'playing' && game.currentPlayer === 'X') {
      if (game.phase === 'placement') return 'Your turn — place a pawn'
      if (game.selectedIndex === null) return 'Your turn — select a pawn'
      return 'Your turn — choose a destination'
    }
    return getInstruction(game)
  }, [computerThinking, game, prefs.playMode])
  const urgent = game.status === 'playing' && !clockPaused && prefs.turnLimit !== 0 && isUrgent(remainingMs)
  const computerTurn = prefs.playMode === 'computer' && game.status === 'playing' && game.currentPlayer === 'O'
  const boardLocked = computerThinking || computerTurn || howToOpen
  const unlimited = prefs.turnLimit === 0
  const durationMs = turnLimitToMs(prefs.turnLimit) ?? TURN_DURATION_MS

  return {
    game,
    remainingMs,
    urgent,
    instruction,
    validDestinations,
    howToOpen,
    soundEnabled: prefs.soundEnabled,
    scoreboard: prefs.scoreboard,
    playMode: prefs.playMode,
    difficulty: prefs.difficulty,
    turnLimit: prefs.turnLimit,
    unlimited,
    durationMs,
    clockPaused,
    computerThinking,
    boardLocked,
    remainingBlue: remainingUnplaced(game, 'X'),
    remainingRed: remainingUnplaced(game, 'O'),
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
  }
}

export function playerName(player: Player): string {
  return player === 'X' ? 'Blue' : 'Red'
}
