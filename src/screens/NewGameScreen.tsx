import { useState } from 'react'
import { PlayerPicker } from '../components/PlayerPicker'
import { joinNames } from '../domain/format'
import { MAX_PLAYERS, MIN_PLAYERS } from '../domain/types'
import { useApp } from '../state/context'
import { useStartGame } from '../state/useStartGame'

export function NewGameScreen() {
  const { data, playerById } = useApp()
  const startGame = useStartGame()
  const last = data.preferences.lastPlayerIds.filter((id) => !playerById(id).archived)
  const [selected, setSelected] = useState<string[]>([])
  const enough = selected.length >= MIN_PLAYERS

  return (
    <div className="mx-auto max-w-xl">
      <h1>Who is playing?</h1>
      <p className="mb-4 text-ink-soft">
        Choose {MIN_PLAYERS} to {MAX_PLAYERS} players.
      </p>
      {data.draft && (
        <a href="#/game" className="btn mb-4 w-full">
          Resume the game in progress
        </a>
      )}
      {last.length >= MIN_PLAYERS && selected.length === 0 && (
        <button className="btn mb-4 w-full" onClick={() => setSelected(last)}>
          Same as last time: {joinNames(last.map((id) => playerById(id).name))}
        </button>
      )}
      <PlayerPicker selected={selected} onChange={setSelected} />
      <button
        className="btn btn-primary mt-5 min-h-14 w-full text-lg"
        disabled={!enough}
        onClick={() => startGame(selected)}
      >
        {enough ? `Score ${selected.length} players` : `Select ${MIN_PLAYERS - selected.length} more`}
      </button>
    </div>
  )
}
