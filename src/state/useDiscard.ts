import type { Unfinished } from '../domain/drafts'
import type { GameKind } from '../domain/types'
import { useApp } from './context'
import type { Action } from './reducer'
import { t } from '../i18n'

const ACTIONS: Record<GameKind, Action> = {
  akropolis: { type: 'discardDraft' },
  bere: { type: 'discardBere' },
  hot: { type: 'discardHot' },
  gaudi: { type: 'discardGaudi' },
  rivers: { type: 'discardRivers' },
  points: { type: 'discardPoints' },
  winner: { type: 'discardWinner' },
}

/** Asks first, and says whether the unfinished game was discarded. `leave` runs just before it is gone. */
export function useDiscard(): (game: Unfinished, leave?: () => void) => Promise<boolean> {
  const { dispatch, confirm, notify } = useApp()
  return async (game, leave) => {
    const yes = await confirm({
      title: t('Discard this {name} game?', { name: game.name.replace(/ game$/, '') }),
      body: t('The scores entered so far are deleted. Your players and finished games stay.'),
      action: t('Discard game'),
      cancel: t('Keep it'),
      danger: true,
    })
    if (!yes) return false
    leave?.()
    dispatch(ACTIONS[game.kind])
    notify(t('Game discarded'))
    return true
  }
}
