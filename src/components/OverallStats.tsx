import { useState } from 'react'
import { formatAverage, formatPercent, joinNames, plural } from '../domain/format'
import { gamesByName, overallBoard, type OverallKey } from '../domain/insights'
import { allGames } from '../domain/kinds'
import { useApp } from '../state/context'
import { Highlights, type Highlight } from './Facts'
import { Leaderboard, type Sort } from './Leaderboard'

const COLUMNS: { key: OverallKey; label: string; format?: (n: number) => string }[] = [
  { key: 'name', label: 'Player' },
  { key: 'wins', label: 'Wins' },
  { key: 'gamesPlayed', label: 'Games' },
  { key: 'winRate', label: 'Win %', format: formatPercent },
  { key: 'averagePlace', label: 'Avg place', format: formatAverage },
  { key: 'last', label: 'Last' },
  { key: 'longestStreak', label: 'Best streak' },
  { key: 'setsWon', label: 'Sets won' },
]

/** Every player's results over all games together. */
export function OverallStats() {
  const { data, playerById } = useApp()
  const [sort, setSort] = useState<Sort<OverallKey>>({ key: 'wins', descending: true })
  const games = allGames(data)
  if (games.length === 0) return <p className="text-ink-soft">Statistics appear once you save your first game.</p>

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
    { label: 'Most wins', value: wins.names, detail: plural(wins.value, 'win') },
    { label: 'Longest winning streak', value: streak.names, detail: `${plural(streak.value, 'win')} in a row` },
    { label: 'Played most', value: mostPlayed.name, detail: `${mostPlayed.played} of ${plural(games.length, 'game')}` },
  ]
  return (
    <>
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
      <p className="text-sm text-ink-soft">
        All games together. Shared wins count as wins. Places leave out Winner games, because they only record who won.
        Select a player for their results in each game.
      </p>
      <section>
        <h2 className="mb-2">Highlights</h2>
        <Highlights label="Highlights" rows={highlights} />
      </section>
    </>
  )
}
