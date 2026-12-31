import { useCallback } from 'react'
import { isInAnyGame } from '../domain/players'
import type { Player } from '../domain/types'
import { useApp } from './context'

/** Asks first. Players who appear in a game are only hidden, so their results stay. */
export function useRemovePlayer(): (player: Player) => Promise<void> {
  const { data, dispatch, confirm, notify } = useApp()
  return useCallback(
    async (player) => {
      const kept = isInAnyGame(data, player.id)
      const yes = await confirm({
        title: `Remove ${player.name}?`,
        body: kept
          ? 'They disappear from the players. Games they played stay in the history. To bring them back, add a player with the same name.'
          : 'They are in no games, so their profile is deleted for good.',
        action: 'Remove player',
        danger: true,
      })
      if (!yes) return
      dispatch({ type: 'removePlayer', id: player.id, now: new Date().toISOString() })
      notify(kept ? `${player.name} removed. Games they played are kept.` : `${player.name} removed`)
    },
    [data, dispatch, confirm, notify],
  )
}
