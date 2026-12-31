import { useCallback } from 'react'
import { newId } from '../domain/players'
import { MIN_PLAYERS } from '../domain/types'
import { useApp } from './context'
import { navigate } from './router'

/** Starts scoring a new game, asking first if that would discard an unfinished one. */
export function useStartGame(): (playerIds: string[]) => Promise<void> {
  const { data, dispatch, playerById, confirm, notify } = useApp()
  return useCallback(
    async (playerIds) => {
      const active = playerIds.filter((id) => !playerById(id).archived)
      if (active.length !== playerIds.length || active.length < MIN_PLAYERS) {
        notify('Some of these players are archived. Choose who is playing.')
        navigate('/new')
        return
      }
      if (
        data.draft &&
        !(await confirm({
          title: 'Discard the unfinished game?',
          body: 'You have a game in progress. Starting a new one deletes its scores.',
          action: 'Discard and start new',
          danger: true,
        }))
      ) {
        return
      }
      dispatch({ type: 'startDraft', id: newId(), playerIds, now: new Date().toISOString() })
      navigate('/game')
    },
    [data.draft, dispatch, playerById, confirm, notify],
  )
}
