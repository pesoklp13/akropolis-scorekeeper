import { useState } from 'react'
import { GameList } from '../components/GameList'
import { byNewest } from '../domain/games'
import { plural } from '../domain/format'
import { useApp } from '../state/context'

export function HistoryScreen() {
  const { data } = useApp()
  const [playerId, setPlayerId] = useState('')
  const games = data.games
    .filter((g) => !playerId || g.playerIds.includes(playerId))
    .sort(byNewest)
  const players = data.players
    .filter((p) => data.games.some((g) => g.playerIds.includes(p.id)))
    .sort((a, b) => a.name.localeCompare(b.name))

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <h1>Game history</h1>
      {data.games.length === 0 ? (
        <p className="text-ink-soft">
          No saved games yet.{' '}
          <a href="#/new" className="underline underline-offset-4">
            Start a new game
          </a>
        </p>
      ) : (
        <>
          <label className="block">
            <span className="font-semibold">Player</span>
            <select
              className="field mt-1"
              value={playerId}
              onChange={(event) => setPlayerId(event.target.value)}
            >
              <option value="">Everyone</option>
              {players.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
          <p className="text-ink-soft">{plural(games.length, 'game')}</p>
          <GameList games={games} />
        </>
      )}
    </div>
  )
}
