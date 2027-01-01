import { useState } from 'react'
import { GameList, SetList } from '../components/GameList'
import { GameSelect } from '../components/GameSelect'
import { allGames } from '../domain/kinds'
import { gamesByKey } from '../domain/library'
import { byNewest } from '../domain/games'
import { plural } from '../domain/format'
import { useApp } from '../state/context'
import { t } from '../i18n'

export function HistoryScreen() {
  const { data } = useApp()
  const [playerId, setPlayerId] = useState('')
  const [key, setKey] = useState('')
  const saved = allGames(data)
  const shown = key ? gamesByKey(data, key) : saved
  const games = shown
    .filter((g) => !playerId || g.playerIds.includes(playerId))
    .sort(byNewest)
  const players = data.players
    .filter((p) => saved.some((g) => g.playerIds.includes(p.id)))
    .sort((a, b) => a.name.localeCompare(b.name))

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <h1>{t('Game history')}</h1>
      {data.sets.length > 0 && (
        <section className="space-y-2">
          <h2>{t('Sets')}</h2>
          <SetList sets={data.sets} />
          <h2 className="pt-2">{t('Games')}</h2>
        </section>
      )}
      {saved.length === 0 ? (
        <p className="text-ink-soft">{t('No saved games yet.')}{' '}<a href="#/" className="underline underline-offset-4">{t('Choose a game to play')}</a>
        </p>
      ) : (
        <>
          <GameSelect value={key} onChange={setKey} />
          <label className="block">
            <span className="font-semibold">{t('Player')}</span>
            <select
              className="field mt-1"
              value={playerId}
              onChange={(event) => setPlayerId(event.target.value)}
            >
              <option value="">{t('Everyone')}</option>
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
