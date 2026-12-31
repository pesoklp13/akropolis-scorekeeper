import { useState } from 'react'
import { newId } from '../domain/players'
import { MAX_PLAYERS, type Player } from '../domain/types'
import { useApp } from '../state/context'
import { useRemovePlayer } from '../state/useRemovePlayer'
import { Avatar } from './Avatar'
import { PlayerForm } from './PlayerForm'

/** Tap to select players. New profiles join the selection right away.
 * In edit mode, a tap opens the player's profile instead. */
export function PlayerPicker({
  selected,
  onChange,
  max = MAX_PLAYERS,
  removable = false,
}: {
  selected: string[]
  onChange: (ids: string[]) => void
  max?: number
  /** Whether profiles can be removed here, not only edited. */
  removable?: boolean
}) {
  const { data, dispatch } = useApp()
  const removePlayer = useRemovePlayer()
  const [adding, setAdding] = useState(false)
  const [editMode, setEditMode] = useState(false)
  const [editing, setEditing] = useState<Player | null>(null)
  const full = selected.length >= max
  // Someone removed mid-game still belongs to this selection.
  const choices = data.players
    .filter((p) => !p.archived || selected.includes(p.id))
    .sort((a, b) => a.name.localeCompare(b.name))

  const toggle = (player: Player) =>
    onChange(
      selected.includes(player.id)
        ? selected.filter((id) => id !== player.id)
        : [...selected, player.id],
    )

  return (
    <>
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {choices.map((player) => {
          const isSelected = selected.includes(player.id)
          return (
            <li key={player.id}>
              <button
                aria-label={editMode ? `Edit ${player.name}` : undefined}
                aria-pressed={editMode ? undefined : isSelected}
                disabled={!editMode && full && !isSelected}
                onClick={() => (editMode ? setEditing(player) : toggle(player))}
                className={`flex min-h-16 w-full items-center gap-2 rounded-md border-2 bg-slab px-3 text-left ${
                  isSelected ? 'border-ink font-semibold' : 'border-line'
                }`}
              >
                <Avatar player={player} />
                <span className="min-w-0 flex-1">{player.name}</span>
                {editMode ? (
                  <svg viewBox="0 0 24 24" className="size-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true">
                    <path d="M4 20v-4L16 4l4 4L8 20ZM13 7l4 4" />
                  </svg>
                ) : isSelected && (
                  <svg viewBox="0 0 24 24" className="size-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden="true">
                    <path d="m5 12 5 5 9-11" />
                  </svg>
                )}
              </button>
            </li>
          )
        })}
        <li>
          <button className="btn min-h-16 w-full" onClick={() => setAdding(true)}>
            + New player
          </button>
        </li>
      </ul>
      {choices.length > 0 && (
        <button
          className="btn btn-quiet mt-1 w-full"
          onClick={() => setEditMode(!editMode)}
        >
          {editMode ? 'Done editing' : removable ? 'Edit or remove players' : 'Change names or colors'}
        </button>
      )}
      {editing && (
        <PlayerForm
          player={editing}
          onClose={() => setEditing(null)}
          onRemove={
            removable
              ? () => {
                  setEditing(null)
                  void removePlayer(editing)
                }
              : undefined
          }
          onSave={(patch) => {
            dispatch({ type: 'updatePlayer', id: editing.id, patch, now: new Date().toISOString() })
            setEditing(null)
          }}
        />
      )}
      {adding && (
        <PlayerForm
          onClose={() => setAdding(false)}
          onSave={(details) => {
            const now = new Date().toISOString()
            const player = { ...details, id: newId(), archived: false, createdAt: now, updatedAt: now }
            dispatch({ type: 'addPlayer', player })
            if (!full) onChange([...selected, player.id])
            setAdding(false)
          }}
        />
      )}
    </>
  )
}
