import { useCallback } from 'react'
import { isBereGame, isGaudiGame, isHotGame, isPointsGame, isRiversGame, isWinnerGame } from '../domain/kinds'
import { rulesOf } from '../domain/points'
import { newId } from '../domain/players'
import type { Lineup } from '../domain/teams'
import { MIN_PLAYERS, type HotMode, type PointsRules, type ScoredGame } from '../domain/types'
import { useApp } from './context'
import { navigate } from './router'
import { t } from '../i18n'

/** Checks the players, and asks before discarding an unfinished game of the same kind. */
function useCanStart(): (playerIds: string[], unfinished: boolean) => Promise<boolean> {
  const { playerById, confirm, notify } = useApp()
  return useCallback(
    async (playerIds, unfinished) => {
      const active = playerIds.filter((id) => !playerById(id).archived)
      if (active.length !== playerIds.length || active.length < MIN_PLAYERS) {
        notify(t('Some of these players were removed. Choose who is playing.'))
        navigate('/new')
        return false
      }
      return (
        !unfinished ||
        confirm({
          title: t('Discard the unfinished game?'),
          body: t('You have a game in progress. Starting a new one deletes it.'),
          action: t('Discard and start new'),
          danger: true,
        })
      )
    },
    [playerById, confirm, notify],
  )
}

/** Starts scoring a new game of Akropolis. */
export function useStartGame(): (playerIds: string[]) => Promise<void> {
  const { data, dispatch } = useApp()
  const canStart = useCanStart()
  return useCallback(
    async (playerIds) => {
      if (!(await canStart(playerIds, data.draft !== null))) return
      dispatch({ type: 'startDraft', id: newId(), playerIds, now: new Date().toISOString() })
      navigate('/game')
    },
    [data.draft, dispatch, canStart],
  )
}

/** Starts scoring a new game of 6 bere. */
export function useStartBere(): (playerIds: string[], limit: number) => Promise<void> {
  const { data, dispatch } = useApp()
  const canStart = useCanStart()
  return useCallback(
    async (playerIds, limit) => {
      if (!(await canStart(playerIds, data.bereDraft !== null))) return
      dispatch({ type: 'startBere', id: newId(), playerIds, limit, now: new Date().toISOString() })
      navigate('/bere')
    },
    [data.bereDraft, dispatch, canStart],
  )
}

/** Starts scoring a new game of Hot Streak. */
export function useStartHot(): (playerIds: string[], mode: HotMode) => Promise<void> {
  const { data, dispatch } = useApp()
  const canStart = useCanStart()
  return useCallback(
    async (playerIds, mode) => {
      if (!(await canStart(playerIds, data.hotDraft !== null))) return
      dispatch({ type: 'startHot', id: newId(), playerIds, mode, now: new Date().toISOString() })
      navigate('/hot')
    },
    [data.hotDraft, dispatch, canStart],
  )
}

/** Starts scoring a new game of Gaudi. */
export function useStartGaudi(): (playerIds: string[], expert: boolean) => Promise<void> {
  const { data, dispatch } = useApp()
  const canStart = useCanStart()
  return useCallback(
    async (playerIds, expert) => {
      if (!(await canStart(playerIds, data.gaudiDraft !== null))) return
      dispatch({ type: 'startGaudi', id: newId(), playerIds, expert, now: new Date().toISOString() })
      navigate('/gaudi')
    },
    [data.gaudiDraft, dispatch, canStart],
  )
}

/** Starts scoring a new game of 12 Rivers. */
export function useStartRivers(): (playerIds: string[]) => Promise<void> {
  const { data, dispatch } = useApp()
  const canStart = useCanStart()
  return useCallback(
    async (playerIds) => {
      if (!(await canStart(playerIds, data.riversDraft !== null))) return
      dispatch({ type: 'startRivers', id: newId(), playerIds, now: new Date().toISOString() })
      navigate('/rivers')
    },
    [data.riversDraft, dispatch, canStart],
  )
}

/** The set a new game belongs to. With a title, the set starts together with the game. */
export interface SetChoice {
  id: string
  title?: string
}

/** Starts a game on the points scorecard. */
export function useStartPoints(): (lineup: Lineup, rules: PointsRules, set?: SetChoice) => Promise<void> {
  const { data, dispatch } = useApp()
  const canStart = useCanStart()
  return useCallback(
    async ({ playerIds, teams }, rules, set) => {
      if (!(await canStart(playerIds, data.pointsDraft !== null))) return
      const now = new Date().toISOString()
      if (set?.title !== undefined) dispatch({ type: 'startSet', id: set.id, title: set.title, playerIds, now })
      dispatch({ type: 'startPoints', id: newId(), playerIds, teams, rules, setId: set?.id, now })
      navigate('/points')
    },
    [data.pointsDraft, dispatch, canStart],
  )
}

/** Starts a game where only the winner is recorded. */
export function useStartWinner(): (lineup: Lineup, title: string, set?: SetChoice) => Promise<void> {
  const { data, dispatch } = useApp()
  const canStart = useCanStart()
  return useCallback(
    async ({ playerIds, teams }, title, set) => {
      if (!(await canStart(playerIds, data.winnerDraft !== null))) return
      const now = new Date().toISOString()
      if (set?.title !== undefined) dispatch({ type: 'startSet', id: set.id, title: set.title, playerIds, now })
      dispatch({ type: 'startWinner', id: newId(), playerIds, teams, title, setId: set?.id, now })
      navigate('/winner')
    },
    [data.winnerDraft, dispatch, canStart],
  )
}

/** Plays a saved game again with the same players, teams and rules. */
export function useRematch(): (game: ScoredGame) => Promise<void> {
  const startGame = useStartGame()
  const startBere = useStartBere()
  const startHot = useStartHot()
  const startGaudi = useStartGaudi()
  const startRivers = useStartRivers()
  const startPoints = useStartPoints()
  const startWinner = useStartWinner()
  return (game) => {
    if (isBereGame(game)) return startBere(game.playerIds, game.limit)
    if (isHotGame(game)) return startHot(game.playerIds, game.mode)
    if (isGaudiGame(game)) return startGaudi(game.playerIds, game.expert)
    if (isRiversGame(game)) return startRivers(game.playerIds)
    if (isPointsGame(game)) return startPoints(game, rulesOf(game))
    if (isWinnerGame(game)) return startWinner(game, game.title)
    return startGame(game.playerIds)
  }
}
