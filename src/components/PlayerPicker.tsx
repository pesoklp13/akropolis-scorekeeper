import { useState } from 'react'
import { newId } from '../domain/players'
import { MAX_PLAYERS, type Player } from '../domain/types'
import { useApp } from '../state/context'
import { Avatar } from './Avatar'
import { PlayerForm } from './PlayerForm'

/** Tap to select 2–4 players. New profiles join the selection right away. */
export function PlayerPicker({
  selected,
  onChange,
}: {
  selected: string[]
  onChange: (ids: string[]) => void
}) {
  const { data, dispatch } = useApp()
  const [adding, setAdding] = useState(false)
  const full = selected.length >= MAX_PLAYERS
  // Someone archived mid-game still belongs to this selection.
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
                aria-pressed={isSelected}
                disabled={full && !isSelected}
                onClick={() => toggle(player)}
                className={`flex min-h-16 w-full items-center gap-2 rounded-md border-2 bg-slab px-3 text-left ${
                  isSelected ? 'border-ink font-semibold' : 'border-line'
                }`}
              >
                <Avatar player={player} />
                <span className="min-w-0 flex-1">{player.name}</span>
                {isSelected && (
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
