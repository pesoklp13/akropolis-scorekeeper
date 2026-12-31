import { useState } from 'react'
import { Avatar } from '../components/Avatar'
import { GameKindChoice } from '../components/GameKindChoice'
import { PlayerCountFilter } from '../components/PlayerCountFilter'
import { TitleFilter, useTitleFilter } from '../components/TitleFilter'
import { ProgressionChart } from '../components/ProgressionChart'
import { CATEGORIES } from '../domain/categories'
import { formatTotal, GAME_KINDS, GAME_NAMES, gamesOf } from '../domain/kinds'
import { formatAverage, formatDate, formatPercent, plural } from '../domain/format'
import { gameStats, playerStats, type GameStats, type PlayerStats } from '../domain/stats'
import { CATEGORY_IDS, type GameKind } from '../domain/types'
import { useApp } from '../state/context'
import { NotFound } from './NotFound'
import { playerCounts } from './StatsScreen'

export function PlayerStatsScreen({ id, game }: { id: string; game?: string }) {
  const { data } = useApp()
  const [playerCount, setPlayerCount] = useState<number | null>(null)
  const [kind, setKind] = useState<GameKind>(
    () =>
      GAME_KINDS.find((k) => k === game) ??
      GAME_KINDS.find((k) => gamesOf(data, k).some((g) => g.playerIds.includes(id))) ??
      'akropolis',
  )
  const filter = useTitleFilter(gamesOf(data, kind))
  const player = data.players.find((p) => p.id === id)
  if (!player) return <NotFound title="Player not found" back="/stats" label="Statistics" />
  const akropolis = kind === 'akropolis' ? playerStats(id, data.games, playerCount) : null
  const stats = akropolis ?? (kind === 'akropolis' ? null : gameStats(id, filter.games, playerCount))

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="flex items-center gap-3">
        <Avatar player={player} className="size-12 text-2xl" />
        <h1 className="font-sans">{player.name}</h1>
      </div>
      <GameKindChoice
        value={kind}
        onChange={(next) => {
          setKind(next)
          setPlayerCount(null)
          filter.reset()
        }}
      />
      <TitleFilter {...filter} />
      <PlayerCountFilter
        value={playerCount}
        onChange={setPlayerCount}
        counts={playerCounts(kind)}
      />
      {stats ? (
        <Details
          key={`${kind} ${filter.value}`}
          kind={kind}
          scores={filter.comparable && kind !== 'winner'}
          stats={stats} averages={akropolis?.categoryAverages} />
      ) : (
        <p className="text-ink-soft">
          {playerCount === null
            ? `${player.name} has no saved ${GAME_NAMES[kind]} games yet.`
            : `${player.name} has no saved games with ${playerCount} players.`}
        </p>
      )}
    </div>
  )
}

function Details({
  kind,
  scores,
  stats,
  averages,
}: {
  kind: GameKind
  /** Whether totals of these games can be compared. */
  scores: boolean
  stats: GameStats
  averages?: PlayerStats['categoryAverages']
}) {
  const facts: [string, string | number][] = [
    ['Games', stats.gamesPlayed],
    ['Wins', stats.wins],
    ['Shared wins', stats.sharedWins],
    ['Win rate', formatPercent(stats.winRate)],
  ]
  if (scores) {
    facts.push(
      ['Average', formatAverage(stats.average)],
      ['Highest', stats.highest],
      ['Lowest', stats.lowest],
    )
  }
  return (
    <>
      <dl className="slab grid grid-cols-2 gap-x-6 px-4 py-2 sm:grid-cols-3">
        {facts.map(([label, value]) => (
          <div key={label} className="flex items-baseline justify-between py-1">
            <dt className="text-ink-soft">{label}</dt>
            <dd className="num text-xl">{value}</dd>
          </div>
        ))}
      </dl>
      {averages && <DistrictAverages averages={averages} />}
      {scores && (
        <section className="slab p-4">
          <h2>Score over time</h2>
          <ProgressionChart points={stats.progression} />
        </section>
      )}
      <section>
        <h2 className="mb-2">Recent results</h2>
        <ul className="slab divide-y divide-line">
          {[...stats.progression].reverse().slice(0, 10).map((point) => (
            <li key={point.gameId}>
              <a href={`#/history/${point.gameId}`} className="flex min-h-12 items-center gap-3 px-4">
                <span className="flex-1">{formatDate(point.completedAt)}</span>
                <span className="text-ink-soft">
                  {kind === 'winner'
                    ? `${point.rank === 1 ? 'won' : 'did not win'}, ${plural(point.playerCount, 'player')}`
                    : `rank ${point.rank} of ${plural(point.playerCount, 'player')}`}
                </span>
                {kind !== 'winner' && (
                  <span className="num min-w-10 text-right text-xl">{formatTotal(kind, point.total)}</span>
                )}
              </a>
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}

function DistrictAverages({ averages }: { averages: PlayerStats['categoryAverages'] }) {
  const rows = [...CATEGORY_IDS, 'stones' as const].map((key) => ({
    key,
    name: key === 'stones' ? 'Stones' : CATEGORIES[key].name,
    value: averages[key],
  }))
  const longest = Math.max(...rows.map((a) => a.value), 1)
  return (
    <section className="slab p-4">
      <h2 className="mb-2">Average points by district</h2>
      <ul className="space-y-2">
        {rows.map(({ key, name, value }) => (
          <li key={key} className={`cat-${key} grid grid-cols-[5rem_1fr_3rem] items-center gap-2`}>
            <span>{name}</span>
            <span className="h-4 rounded-r bg-(--cat)" style={{ width: `${(value / longest) * 100}%` }} />
            <span className="num text-right text-lg">{formatAverage(value)}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}
