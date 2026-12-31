import { useState } from 'react'
import { Avatar } from '../components/Avatar'
import { PlayerForm, type PlayerDetails } from '../components/PlayerForm'
import { allGames } from '../domain/bere'
import { isInAnyGame, newId } from '../domain/players'
import { plural } from '../domain/format'
import type { Player } from '../domain/types'
import { useApp } from '../state/context'

export function PlayersScreen() {
  const { data, dispatch, notify, confirm } = useApp()
  const [editing, setEditing] = useState<Player | 'new' | null>(null)
  const sorted = [...data.players].sort((a, b) => a.name.localeCompare(b.name))
  const active = sorted.filter((p) => !p.archived)
  const removed = sorted.filter((p) => p.archived)

  const save = (details: PlayerDetails) => {
    const now = new Date().toISOString()
    if (editing === 'new') {
      dispatch({
        type: 'addPlayer',
        player: { ...details, id: newId(), archived: false, createdAt: now, updatedAt: now },
      })
    } else if (editing) {
      dispatch({ type: 'updatePlayer', id: editing.id, patch: details, now })
    }
    setEditing(null)
  }
  const restore = (player: Player) => {
    dispatch({
      type: 'updatePlayer',
      id: player.id,
      patch: { archived: false },
      now: new Date().toISOString(),
    })
    notify(`${player.name} restored`)
  }
  const remove = async (player: Player) => {
    const kept = isInAnyGame(data, player.id)
    const yes = await confirm({
      title: `Remove ${player.name}?`,
      body: kept
        ? 'They can no longer be chosen for new games. Their games and results are kept, and you can restore them later.'
        : 'They are in no games, so their profile is deleted for good.',
      action: 'Remove player',
      danger: true,
    })
    if (!yes) return
    dispatch({ type: 'removePlayer', id: player.id, now: new Date().toISOString() })
    notify(kept ? `${player.name} removed. Past results are kept.` : `${player.name} removed`)
  }

  const row = (player: Player) => {
    const games = allGames(data).filter((g) => g.playerIds.includes(player.id)).length
    return (
      <li key={player.id} className="flex items-center gap-2 px-3 py-2">
        <Avatar player={player} />
        <a href={`#/stats/${player.id}`} className="min-w-0 flex-1 py-1">
          <span className="block font-semibold">{player.name}</span>
          <span className="text-sm text-ink-soft">{plural(games, 'game')}</span>
        </a>
        {player.archived ? (
          <button className="btn px-3" aria-label={`Restore ${player.name}`} onClick={() => restore(player)}>
            Restore
          </button>
        ) : (
          <button className="btn px-3" aria-label={`Edit ${player.name}`} onClick={() => setEditing(player)}>
            Edit
          </button>
        )}
        {(!player.archived || !isInAnyGame(data, player.id)) && (
          <button className="btn px-3" aria-label={`Remove ${player.name}`} onClick={() => remove(player)}>
            Remove
          </button>
        )}
      </li>
    )
  }

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1>Players</h1>
        <button className="btn btn-primary" onClick={() => setEditing('new')}>
          Add player
        </button>
      </div>
      {active.length > 0 ? (
        <ul className="slab divide-y divide-line">{active.map(row)}</ul>
      ) : (
        <p className="text-ink-soft">Add the people you play with. They stay available for every game.</p>
      )}
      {removed.length > 0 && (
        <section>
          <h2 className="mb-2">Removed</h2>
          <ul className="slab divide-y divide-line">{removed.map(row)}</ul>
        </section>
      )}
      {editing && (
        <PlayerForm
          player={editing === 'new' ? undefined : editing}
          onSave={save}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  )
}
