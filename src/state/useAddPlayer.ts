import { useCallback } from 'react'
import { newId, removedPlayer } from '../domain/players'
import type { Player } from '../domain/types'
import { useApp } from './context'
import { t } from '../i18n'

/** Adds a player and returns their id. The name of a removed player brings that player back. */
export function useAddPlayer(): (details: Pick<Player, 'name' | 'color' | 'symbol'>) => string {
  const { data, dispatch, notify } = useApp()
  return useCallback(
    (details) => {
      const now = new Date().toISOString()
      const removed = removedPlayer(details.name, data.players)
      if (removed) {
        dispatch({ type: 'updatePlayer', id: removed.id, patch: { ...details, archived: false }, now })
        notify(t('{name} is back, with their earlier results', { name: details.name }))
        return removed.id
      }
      const id = newId()
      dispatch({
        type: 'addPlayer',
        player: { ...details, id, archived: false, createdAt: now, updatedAt: now },
      })
      return id
    },
    [data.players, dispatch, notify],
  )
}
