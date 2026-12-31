import { useState } from 'react'
import { Avatar } from '../components/Avatar'
import { GameKindChoice } from '../components/GameKindChoice'
import { GameRecords } from '../components/GameRecords'
import { PlayerCountFilter } from '../components/PlayerCountFilter'
import { TitleFilter, useTitleFilter } from '../components/TitleFilter'
import { GAME_NAMES, gamesOf, MOST_PLAYERS } from '../domain/kinds'
import { formatAverage, formatPercent } from '../domain/format'
import { leaderboard, type SortKey } from '../domain/stats'
import { MIN_PLAYERS, type GameKind } from '../domain/types'
import { useApp } from '../state/context'

const COLUMNS: { key: SortKey; label: string; format?: (n: number) => string }[] = [
  { key: 'name', label: 'Player' },
  { key: 'winRate', label: 'Win %', format: formatPercent },
  { key: 'average', label: 'Average', format: formatAverage },
  { key: 'gamesPlayed', label: 'Games' },
  { key: 'wins', label: 'Wins' },
  { key: 'sharedWins', label: 'Shared' },
  { key: 'highest', label: 'Best' },
  { key: 'lowest', label: 'Lowest' },
]
/** In 6 bere the lowest total is the best one. */
const BERE_COLUMNS = COLUMNS.map((column) =>
  column.key === 'highest'
    ? { ...column, key: 'lowest' as const }
    : column.key === 'lowest'
      ? { ...column, key: 'highest' as const, label: 'Highest' }
      : column,
)
/** Without scores to compare, only the wins count. */
const WIN_COLUMNS = COLUMNS.filter(({ key }) => ['name', 'winRate', 'gamesPlayed', 'wins', 'sharedWins'].includes(key))
/** The best score depends on the game, so these are only called highest and lowest. */
const POINTS_COLUMNS = COLUMNS.map((column) => (column.key === 'highest' ? { ...column, label: 'Highest' } : column))

export const playerCounts = (kind: GameKind) =>
  Array.from({ length: MOST_PLAYERS[kind] - MIN_PLAYERS + 1 }, (_, i) => i + MIN_PLAYERS)

export function StatsScreen() {
  const { data } = useApp()
  const { players } = data
  const [kind, setKind] = useState(data.preferences.lastGame)
  const bere = kind === 'bere'
  const filter = useTitleFilter(gamesOf(data, kind))
  const { games, comparable } = filter
  const columns = !comparable || kind === 'winner' ? WIN_COLUMNS : bere ? BERE_COLUMNS : kind === 'points' ? POINTS_COLUMNS : COLUMNS
  const [playerCount, setPlayerCount] = useState<number | null>(null)
  const [sort, setSort] = useState<{ key: SortKey; descending: boolean }>({
    key: 'winRate',
    descending: true,
  })
  const sortKey = columns.some((c) => c.key === sort.key) ? sort.key : 'winRate'
  const rows = leaderboard(players, games, {
    playerCount,
    sortBy: sortKey,
    descending: sort.descending,
  })
  const sortBy = (key: SortKey) =>
    setSort((current) => ({
      key,
      descending: sortKey === key ? !current.descending : key !== 'name',
    }))

  return (
    <div className="space-y-4">
      <h1>Statistics</h1>
      <GameKindChoice
        value={kind}
        onChange={(next) => {
          setKind(next)
          setPlayerCount(null)
          filter.reset()
        }}
      />
      {games.length === 0 ? (
        <p className="text-ink-soft">Statistics appear once you save your first {GAME_NAMES[kind]} game.</p>
      ) : (
        <>
          <TitleFilter {...filter} />
          <PlayerCountFilter
            value={playerCount}
            onChange={setPlayerCount}
            counts={playerCounts(kind)}
          />
          {rows.length === 0 ? (
            <p className="text-ink-soft">No saved games with {playerCount} players.</p>
          ) : (
            <>
              <div className="slab overflow-x-auto">
                <table className="w-full border-collapse text-right">
                  <caption className="sr-only">Leaderboard</caption>
                  <thead>
                    <tr className="border-b border-line">
                      {columns.map(({ key, label }) => (
                        <th
                          key={key}
                          scope="col"
                          aria-sort={sortKey === key ? (sort.descending ? 'descending' : 'ascending') : 'none'}
                          className={key === 'name' ? 'sticky left-0 bg-slab text-left' : ''}
                        >
                          <button
                            className={`min-h-12 px-3 whitespace-nowrap ${sortKey === key ? 'font-bold' : 'font-normal text-ink-soft'}`}
                            onClick={() => sortBy(key)}
                          >
                            {label}
                            <span aria-hidden="true">{sortKey === key ? (sort.descending ? ' ▾' : ' ▴') : ''}</span>
                          </button>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map(({ player, stats }) => (
                      <tr key={player.id} className="border-b border-line last:border-0">
                        <th scope="row" className="sticky left-0 bg-slab text-left font-semibold">
                          <a href={`#/stats/${player.id}/${kind}`} className="flex min-h-12 min-w-40 items-center gap-2 px-3">
                            <Avatar player={player} className="size-7 text-sm" />
                            <span className="underline underline-offset-4">{player.name}</span>
                          </a>
                        </th>
                        {columns.slice(1).map(({ key, format = String }) => (
                          <td key={key} className="px-3 tabular-nums">
                            {format(stats[key as Exclude<SortKey, 'name'>])}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-sm text-ink-soft">
                Shared wins count as wins. Select a player for{' '}
                {kind === 'akropolis' ? 'district averages and score history' : kind === 'winner' ? 'their results' : 'their score history'}.
                {!comparable && kind === 'points' && ' Choose one game above to compare scores and see its records.'}
              </p>
              <GameRecords
                kind={kind}
                games={games.filter((g) => playerCount === null || g.playerIds.length === playerCount)}
                comparable={comparable}
              />
            </>
          )}
        </>
      )}
    </div>
  )
}
