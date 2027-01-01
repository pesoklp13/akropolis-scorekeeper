import { useState } from 'react'
import { formatAverage, formatPercent, joinNames, plural } from '../domain/format'
import { gamesByName, gameSummary, overallBoard, type OverallKey } from '../domain/insights'
import { allGames } from '../domain/kinds'
import { libraryOf, recentOf } from '../domain/library'
import { useApp } from '../state/context'
import { Avatar } from './Avatar'
import { Cover } from './Cover'
import { Highlights, type Highlight } from './Facts'
import { Leaderboard, type Sort } from './Leaderboard'
import { t, type Key } from '../i18n'

const COLUMNS: { key: OverallKey; label: Key; format?: (n: number) => string }[] = [
  { key: 'name', label: 'Player' },
  { key: 'wins', label: 'Wins' },
  { key: 'gamesPlayed', label: 'Games' },
  { key: 'winRate', label: 'Win %', format: formatPercent },
  { key: 'averagePlace', label: 'Avg place', format: formatAverage },
  { key: 'last', label: 'Last' },
  { key: 'longestStreak', label: 'Best streak' },
  { key: 'setsWon', label: 'Sets won' },
]

const MOST_SHOWN = 6

/** Every player's results over all games together. */
export function OverallStats() {
  const { data, playerById } = useApp()
  const [sort, setSort] = useState<Sort<OverallKey>>({ key: 'wins', descending: true })
  const [allPlayers, setAllPlayers] = useState(false)
  const [allNames, setAllNames] = useState(false)
  const games = allGames(data)
  if (games.length === 0) return <p className="text-ink-soft">{t('Statistics appear once you save your first game.')}</p>

  const board = overallBoard(data, sort.key, sort.descending)
  const columns = data.sets.some((s) => s.completedAt) ? COLUMNS : COLUMNS.filter(({ key }) => key !== 'setsWon')
  const names = (ids: string[]) =>
    ids.length > 3 ? plural(ids.length, 'player') : joinNames(ids.map((id) => playerById(id).name))
  /** Everyone who has the highest value. */
  const top = (pick: (row: (typeof board)[number]) => number) => {
    const value = Math.max(...board.map(pick))
    return { value, names: names(board.filter((row) => pick(row) === value).map((row) => row.player.id)) }
  }
  const [mostPlayed] = gamesByName(games)
  const wins = top((row) => row.values.wins!)
  const streak = top((row) => row.values.longestStreak!)
  const highlights: Highlight[] = [
    { label: t('Most wins'), value: wins.names, detail: plural(wins.value, 'win') },
    { label: t('Longest winning streak'), value: streak.names, detail: t('{n:win} in a row', { n: streak.value }) },
    { label: t('Played most'), value: mostPlayed.name, detail: t('{played} of {n:game}', { played: mostPlayed.played, n: games.length }) },
  ]
  const played = recentOf(libraryOf(data)).sort((a, b) => b.games.length - a.games.length)
  const bars = [...board].sort((a, b) => b.values.wins! - a.values.wins!)
  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 md:gap-x-10">
      <section>
        <h2 className="mb-3">{t('Wins')}</h2>
        <ul className="space-y-3" aria-label={t('Wins')}>
          {(allPlayers ? bars : bars.slice(0, MOST_SHOWN)).map(({ player, values }) => (
            <li key={player.id}>
              <a href={`#/stats/${player.id}`} className="flex items-center gap-3">
                <Avatar player={player} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline justify-between gap-3">
                    <span className="min-w-0 font-semibold">{player.name}</span>
                    <span className="shrink-0 text-sm text-ink-soft">{t('{wins} of {gamesPlayed}, {percent}', { wins: values.wins, gamesPlayed: values.gamesPlayed, percent: formatPercent(values.winRate!) })}</span>
                  </span>
                  <span className="mt-1.5 block h-2.5 overflow-hidden rounded-full bg-slab">
                    <span
                      className="block h-full rounded-full"
                      style={{ width: `${(values.wins! / Math.max(wins.value, 1)) * 100}%`, backgroundColor: player.color }}
                    />
                  </span>
                </span>
              </a>
            </li>
          ))}
        </ul>
        {bars.length > MOST_SHOWN && (
          <button className="link text-ink-soft" onClick={() => setAllPlayers(!allPlayers)}>
            {allPlayers ? t('Show fewer') : t('All {n} players', { n: bars.length })}
          </button>
        )}
      </section>
      {played.length > 0 && (
        <section>
          <h2 className="mb-2">{t('Who wins what')}</h2>
          <ul aria-label={t('Who wins what')}>
            {(allNames ? played : played.slice(0, MOST_SHOWN)).map((item) => {
              const { playerIds, wins: won } = gameSummary(item.games, false)!.topWinners
              return (
                <li key={item.key} className="border-t border-line">
                  <a href={`#/stats/game/${encodeURIComponent(item.key)}`} className="flex items-center gap-3 py-2">
                    <Cover game={item} className="size-11 rounded-lg" />
                    <span className="min-w-0">
                      <span className="block leading-snug font-semibold">{item.title}</span>
                      <span className="block text-sm text-ink-soft">{t('{names}, {won} of {n}', { names: names(playerIds), won, n: item.games.length })}</span>
                    </span>
                  </a>
                </li>
              )
            })}
          </ul>
          {played.length > MOST_SHOWN && (
            <button className="link text-ink-soft" onClick={() => setAllNames(!allNames)}>
              {allNames ? t('Show fewer') : t('All {n} games', { n: played.length })}
            </button>
          )}
        </section>
      )}
      <div className="min-w-0 space-y-4 md:col-span-2">
      <h2>{t('All the numbers')}</h2>
      <Leaderboard
        columns={columns}
        rows={board.map(({ player, values }) => ({
          player,
          cells: columns.slice(1).map(({ key, format = String }) => {
            const value = values[key as Exclude<OverallKey, 'name'>]
            return value === null ? '–' : format(value)
          }),
        }))}
        sort={sort}
        onSort={(key) =>
          // The best average place is the lowest one.
          setSort((current) => ({
            key,
            descending: current.key === key ? !current.descending : key !== 'name' && key !== 'averagePlace',
          }))
        }
        hrefOf={(player) => `#/stats/${player.id}`}
      />
      <p className="text-sm text-ink-soft">{t('All games together. Shared wins count as wins. Places leave out Winner games, because they only record who won. Select a player for their results in each game.')}</p>
      <section>
        <h2 className="mb-2">{t('Highlights')}</h2>
        <Highlights label={t('Highlights')} rows={highlights} />
      </section>
      </div>
    </div>
  )
}
