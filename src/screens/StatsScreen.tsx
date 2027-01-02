import { useState } from 'react'
import { GameRecords } from '../components/GameRecords'
import { Leaderboard } from '../components/Leaderboard'
import { OverallStats } from '../components/OverallStats'
import { StatsPicker } from '../components/StatsPicker'
import { TitleFilter, useTitleFilter } from '../components/TitleFilter'
import { GAME_KINDS, GAME_NAMES } from '../domain/kinds'
import { findItem, gamesByKey, kindOfGames } from '../domain/library'
import { formatAverage, formatPercent } from '../domain/format'
import { leaderboard, type SortKey } from '../domain/stats'
import type { ScoredGame } from '../domain/types'
import { useApp } from '../state/context'
import { navigate } from '../state/router'
import { t, type Key } from '../i18n'

const COLUMNS: { key: SortKey; label: Key; format?: (n: number) => string }[] = [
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
      ? { ...column, key: 'highest' as const, label: 'Highest' as const }
      : column,
)
/** Without scores to compare, only the wins count. */
const WIN_COLUMNS = COLUMNS.filter(({ key }) => ['name', 'winRate', 'gamesPlayed', 'wins', 'sharedWins'].includes(key))
/** The best score depends on the game, so these are only called highest and lowest. */
const POINTS_COLUMNS = COLUMNS.map((column) => (column.key === 'highest' ? { ...column, label: 'Highest' as const } : column))

/** `game` is what follows /stats/game. Without it, all games are added up. */
export function StatsScreen({ game }: { game?: string }) {
  const { data } = useApp()
  const known = game && (GAME_KINDS.some((k) => k === game) || findItem(data, game)) ? game : ''
  const all = known ? gamesByKey(data, known) : []
  const filter = useTitleFilter(all)
  // Links change the game too, so the number of players is only for the game it was chosen for.
  const [chosen, setChosen] = useState<{ game: string; count: number | null }>({ game: '', count: null })
  const playerCount = chosen.game === known ? chosen.count : null
  return (
    <div className="space-y-4">
      <h1>{t('Statistics')}</h1>
      <StatsPicker
        value={known}
        // In the address, so that going back from a player or a game returns to the same choice.
        onChange={(next) => {
          filter.reset()
          navigate(next ? `/stats/game/${encodeURIComponent(next)}` : '/stats', { replace: true })
        }}
        playerCount={playerCount}
        onPlayerCount={(count) => setChosen({ game: known, count })}
        games={filter.games}
      />
      {known ? <KeyStats key={known} gameKey={known} all={all} filter={filter} playerCount={playerCount} /> : <OverallStats />}
    </div>
  )
}

function KeyStats({
  gameKey,
  all,
  filter,
  playerCount,
}: {
  gameKey: string
  all: ScoredGame[]
  filter: ReturnType<typeof useTitleFilter>
  playerCount: number | null
}) {
  const { data } = useApp()
  const kind = GAME_KINDS.find((k) => k === gameKey) ?? kindOfGames(all)
  const name = findItem(data, gameKey)?.title ?? GAME_NAMES[kind]
  const { players } = data
  const bere = kind === 'bere'
  const { games, comparable } = filter
  const columns = !comparable || kind === 'winner' ? WIN_COLUMNS : bere ? BERE_COLUMNS : kind === 'points' ? POINTS_COLUMNS : COLUMNS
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
    <>
      {games.length === 0 ? (
        <p className="text-ink-soft">{t('Statistics appear once you save your first {name} game.', { name })}</p>
      ) : (
        <>
          <TitleFilter {...filter} />
          {rows.length === 0 ? (
            <p className="text-ink-soft">{t('No saved games with {playerCount} players.', { playerCount })}</p>
          ) : (
            <>
              <Leaderboard
                columns={columns}
                rows={rows.map(({ player, stats }) => ({
                  player,
                  cells: columns
                    .slice(1)
                    .map(({ key, format = String }) => format(stats[key as Exclude<SortKey, 'name'>])),
                }))}
                sort={{ key: sortKey, descending: sort.descending }}
                onSort={sortBy}
                hrefOf={(player) => `#/stats/${player.id}/${encodeURIComponent(gameKey)}`}
              />
              <p className="text-sm text-ink-soft">
                {t('Shared wins count as wins.')}{' '}
                {kind === 'akropolis'
                  ? t('Select a player for district averages and score history.')
                  : kind === 'winner'
                    ? t('Select a player for their results.')
                    : t('Select a player for their score history.')}
                {!comparable && kind === 'points' && ` ${t('Choose one game above to compare scores and see its records.')}`}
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
    </>
  )
}
