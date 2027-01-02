import { useCallback } from 'react'
import { newId, removedPlayer } from '../domain/players'
import type { Player } from '../domain/types'
import { useApp } from './context'
import { t } from '../i18n'

export type PlayerDetails = Pick<Player, 'name' | 'color' | 'symbol' | 'favorite'>

/** Saves a player and the groups they are in, and returns their id. Without an id, a player is added.
 * Then the name of a removed player brings that player back, also into the groups they were in. */
export function useSavePlayer(): (id: string | null, details: PlayerDetails, groupIds: readonly string[]) => string {
  const { data, dispatch, notify } = useApp()
  return useCallback(
    (ownId, details, groupIds) => {
      const now = new Date().toISOString()
      const removed = ownId === null ? removedPlayer(details.name, data.players) : undefined
      const id = ownId ?? removed?.id ?? newId()
      if (removed) {
        dispatch({ type: 'updatePlayer', id, patch: { ...details, archived: false }, now })
        notify(t('{name} is back, with their earlier results', { name: details.name }))
      } else if (ownId === null) {
        dispatch({ type: 'addPlayer', player: { ...details, id, archived: false, createdAt: now, updatedAt: now } })
      } else dispatch({ type: 'updatePlayer', id, patch: details, now })
      const earlier = removed ? data.groups.filter((g) => g.playerIds.includes(id)).map((g) => g.id) : []
      dispatch({ type: 'setPlayerGroups', id, groupIds: [...groupIds, ...earlier], now })
      return id
    },
    [data.players, data.groups, dispatch, notify],
  )
}
