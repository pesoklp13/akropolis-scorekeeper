import { useCallback } from 'react'
import { isInAnyGame } from '../domain/players'
import type { Player } from '../domain/types'
import { useApp } from './context'
import { t } from '../i18n'

/** Asks first. Players who appear in a game are only hidden, so their results stay. */
export function useRemovePlayer(): (player: Player) => Promise<void> {
  const { data, dispatch, confirm, notify } = useApp()
  return useCallback(
    async (player) => {
      const kept = isInAnyGame(data, player.id)
      const yes = await confirm({
        title: t('Remove {name}?', { name: player.name }),
        body: kept
          ? t('They disappear from the players. Games they played stay in the history. To bring them back, add a player with the same name.')
          : t('They are in no games, so their profile is deleted for good.'),
        action: t('Remove player'),
        danger: true,
      })
      if (!yes) return
      dispatch({ type: 'removePlayer', id: player.id, now: new Date().toISOString() })
      notify(kept ? t('{name} removed. Games they played are kept.', { name: player.name }) : t('{name} removed', { name: player.name }))
    },
    [data, dispatch, confirm, notify],
  )
}
