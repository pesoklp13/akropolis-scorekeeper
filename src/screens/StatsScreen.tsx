import { useState } from 'react'
import { GameSelect } from '../components/GameSelect'
import { GameRecords } from '../components/GameRecords'
import { Leaderboard } from '../components/Leaderboard'
import { OverallStats } from '../components/OverallStats'
import { PlayerCountFilter } from '../components/PlayerCountFilter'
import { TitleFilter, useTitleFilter } from '../components/TitleFilter'
import { GAME_KINDS, GAME_NAMES, MOST_PLAYERS } from '../domain/kinds'
import { findItem, gamesByKey, kindOfGames } from '../domain/library'
import { formatAverage, formatPercent } from '../domain/format'
import { leaderboard, type SortKey } from '../domain/stats'
import { MIN_PLAYERS, type GameKind } from '../domain/types'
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

export const playerCounts = (kind: GameKind) =>
  Array.from({ length: MOST_PLAYERS[kind] - MIN_PLAYERS + 1 }, (_, i) => i + MIN_PLAYERS)

/** `game` is what follows /stats/game. Without it, all games are added up. */
export function StatsScreen({ game }: { game?: string }) {
  const { data } = useApp()
  const known = game && (GAME_KINDS.some((k) => k === game) || findItem(data, game)) ? game : ''
  return (
    <div className="space-y-4">
      <h1>{t('Statistics')}</h1>
      <GameSelect
        value={known}
        // In the address, so that going back from a player or a game returns to the same choice.
        onChange={(next) => navigate(next ? `/stats/game/${encodeURIComponent(next)}` : '/stats', { replace: true })}
      />
      {known ? <KeyStats key={known} gameKey={known} /> : <OverallStats />}
    </div>
  )
}

function KeyStats({ gameKey }: { gameKey: string }) {
  const { data } = useApp()
  const all = gamesByKey(data, gameKey)
  const kind = GAME_KINDS.find((k) => k === gameKey) ?? kindOfGames(all)
  const name = findItem(data, gameKey)?.title ?? GAME_NAMES[kind]
  const { players } = data
  const bere = kind === 'bere'
  const filter = useTitleFilter(all)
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
    <>
      {games.length === 0 ? (
        <p className="text-ink-soft">{t('Statistics appear once you save your first {name} game.', { name })}</p>
      ) : (
        <>
          <TitleFilter {...filter} />
          <PlayerCountFilter
            value={playerCount}
            onChange={setPlayerCount}
            counts={playerCounts(kind)}
          />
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
