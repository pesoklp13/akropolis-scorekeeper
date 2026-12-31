import { useState } from 'react'
import { Choice } from '../components/Choice'
import { GameList } from '../components/GameList'
import { allGames, GAME_NAMES } from '../domain/bere'
import { byNewest } from '../domain/games'
import { plural } from '../domain/format'
import type { GameKind } from '../domain/types'
import { useApp } from '../state/context'

export function HistoryScreen() {
  const { data } = useApp()
  const [playerId, setPlayerId] = useState('')
  const [kind, setKind] = useState<GameKind | 'all'>('all')
  const saved = allGames(data)
  const shown = kind === 'all' ? saved : kind === 'bere' ? data.bereGames : data.games
  const games = shown
    .filter((g) => !playerId || g.playerIds.includes(playerId))
    .sort(byNewest)
  const players = data.players
    .filter((p) => saved.some((g) => g.playerIds.includes(p.id)))
    .sort((a, b) => a.name.localeCompare(b.name))

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <h1>Game history</h1>
      {saved.length === 0 ? (
        <p className="text-ink-soft">
          No saved games yet.{' '}
          <a href="#/new" className="underline underline-offset-4">
            Start a new game
          </a>
        </p>
      ) : (
        <>
          <Choice
            label="Game"
            options={[
              ['all', 'All'],
              ['akropolis', GAME_NAMES.akropolis],
              ['bere', GAME_NAMES.bere],
            ]}
            value={kind}
            onChange={setKind}
          />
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
          {games.length > 0 && <GameList games={games} />}
        </>
      )}
    </div>
  )
}
