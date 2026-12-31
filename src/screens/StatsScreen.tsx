import { useState } from 'react'
import { Avatar } from '../components/Avatar'
import { GameKindChoice } from '../components/GameKindChoice'
import { PlayerCountFilter } from '../components/PlayerCountFilter'
import { GAME_NAMES } from '../domain/bere'
import { formatAverage, formatPercent } from '../domain/format'
import { leaderboard, type SortKey } from '../domain/stats'
import { MAX_BERE_PLAYERS, MIN_PLAYERS } from '../domain/types'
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
export const BERE_COUNTS = Array.from({ length: MAX_BERE_PLAYERS - MIN_PLAYERS + 1 }, (_, i) => i + MIN_PLAYERS)

export function StatsScreen() {
  const { data } = useApp()
  const { players } = data
  const [kind, setKind] = useState(data.preferences.lastGame)
  const bere = kind === 'bere'
  const games = bere ? data.bereGames : data.games
  const columns = bere ? BERE_COLUMNS : COLUMNS
  const [playerCount, setPlayerCount] = useState<number | null>(null)
  const [sort, setSort] = useState<{ key: SortKey; descending: boolean }>({
    key: 'winRate',
    descending: true,
  })
  const rows = leaderboard(players, games, {
    playerCount,
    sortBy: sort.key,
    descending: sort.descending,
  })
  const sortBy = (key: SortKey) =>
    setSort((current) => ({
      key,
      descending: current.key === key ? !current.descending : key !== 'name',
    }))

  return (
    <div className="space-y-4">
      <h1>Statistics</h1>
      <GameKindChoice
        value={kind}
        onChange={(next) => {
          setKind(next)
          setPlayerCount(null)
        }}
      />
      {games.length === 0 ? (
        <p className="text-ink-soft">Statistics appear once you save your first game of {GAME_NAMES[kind]}.</p>
      ) : (
        <>
          <PlayerCountFilter
            value={playerCount}
            onChange={setPlayerCount}
            counts={bere ? BERE_COUNTS : undefined}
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
                          aria-sort={sort.key === key ? (sort.descending ? 'descending' : 'ascending') : 'none'}
                          className={key === 'name' ? 'sticky left-0 bg-slab text-left' : ''}
                        >
                          <button
                            className={`min-h-12 px-3 whitespace-nowrap ${sort.key === key ? 'font-bold' : 'font-normal text-ink-soft'}`}
                            onClick={() => sortBy(key)}
                          >
                            {label}
                            <span aria-hidden="true">{sort.key === key ? (sort.descending ? ' ▾' : ' ▴') : ''}</span>
                          </button>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map(({ player, stats }) => (
                      <tr key={player.id} className="border-b border-line last:border-0">
                        <th scope="row" className="sticky left-0 bg-slab text-left font-semibold">
                          <a href={`#/stats/${player.id}${bere ? '/bere' : ''}`} className="flex min-h-12 min-w-40 items-center gap-2 px-3">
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
                {bere ? 'their score history' : 'district averages and score history'}.
              </p>
            </>
          )}
        </>
      )}
    </div>
  )
}
