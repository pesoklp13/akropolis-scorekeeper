import { useState } from 'react'
import { Avatar } from '../components/Avatar'
import { PlayerForm, type PlayerDetails } from '../components/PlayerForm'
import { allGames } from '../domain/kinds'
import { plural } from '../domain/format'
import type { Player } from '../domain/types'
import { useApp } from '../state/context'
import { useAddPlayer } from '../state/useAddPlayer'
import { useRemovePlayer } from '../state/useRemovePlayer'
import { t } from '../i18n'

export function PlayersScreen() {
  const { data, dispatch } = useApp()
  const addPlayer = useAddPlayer()
  const removePlayer = useRemovePlayer()
  const [editing, setEditing] = useState<Player | 'new' | null>(null)
  const players = data.players
    .filter((p) => !p.archived)
    .sort((a, b) => a.name.localeCompare(b.name))
  const player = editing === 'new' || editing === null ? undefined : editing

  const save = (details: PlayerDetails) => {
    if (player) {
      dispatch({ type: 'updatePlayer', id: player.id, patch: details, now: new Date().toISOString() })
    } else addPlayer(details)
    setEditing(null)
  }
  const remove = (target: Player) => {
    setEditing(null)
    void removePlayer(target)
  }

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1>{t('Players')}</h1>
        <button className="btn btn-primary" onClick={() => setEditing('new')}>{t('Add player')}</button>
      </div>
      {players.length > 0 ? (
        <>
          <p className="text-ink-soft">{t('Tap a player to edit or remove them.')}</p>
          <ul className="slab divide-y divide-line">
            {players.map((p) => (
              <li key={p.id} className="flex items-center gap-2 pr-3">
                <button
                  className="flex min-h-16 min-w-0 flex-1 items-center gap-3 px-3 py-2 text-left"
                  aria-label={t('Edit {name}', { name: p.name })}
                  onClick={() => setEditing(p)}
                >
                  <Avatar player={p} />
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{p.name}</span>
                    <span className="text-sm text-ink-soft">
                      {plural(allGames(data).filter((g) => g.playerIds.includes(p.id)).length, 'game')}
                    </span>
                  </span>
                </button>
                <button className="btn px-3" aria-label={t('Remove {name}', { name: p.name })} onClick={() => remove(p)}>{t('Remove')}</button>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="text-ink-soft">{t('Add the people you play with. They stay available for every game.')}</p>
      )}
      {editing && (
        <PlayerForm
          player={player}
          onSave={save}
          onClose={() => setEditing(null)}
          onRemove={player && (() => remove(player))}
        />
      )}
    </div>
  )
}
