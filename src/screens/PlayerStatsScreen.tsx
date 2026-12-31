import { useState } from 'react'
import { Avatar } from '../components/Avatar'
import { PlayerCountFilter } from '../components/PlayerCountFilter'
import { ProgressionChart } from '../components/ProgressionChart'
import { CATEGORIES } from '../domain/categories'
import { formatAverage, formatDate, formatPercent, plural } from '../domain/format'
import { playerStats, type PlayerStats } from '../domain/stats'
import { CATEGORY_IDS } from '../domain/types'
import { useApp } from '../state/context'
import { NotFound } from './NotFound'

export function PlayerStatsScreen({ id }: { id: string }) {
  const { data } = useApp()
  const [playerCount, setPlayerCount] = useState<number | null>(null)
  const player = data.players.find((p) => p.id === id)
  if (!player) return <NotFound title="Player not found" back="/stats" label="Statistics" />
  const stats = playerStats(id, data.games, playerCount)

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="flex items-center gap-3">
        <Avatar player={player} className="size-12 text-2xl" />
        <h1 className="font-sans">{player.name}</h1>
      </div>
      <PlayerCountFilter value={playerCount} onChange={setPlayerCount} />
      {stats ? (
        <Details stats={stats} />
      ) : (
        <p className="text-ink-soft">
          {playerCount === null
            ? `${player.name} has no saved games yet.`
            : `${player.name} has no saved games with ${playerCount} players.`}
        </p>
      )}
    </div>
  )
}

function Details({ stats }: { stats: PlayerStats }) {
  const facts: [string, string | number][] = [
    ['Games', stats.gamesPlayed],
    ['Wins', stats.wins],
    ['Shared wins', stats.sharedWins],
    ['Win rate', formatPercent(stats.winRate)],
    ['Average', formatAverage(stats.average)],
    ['Highest', stats.highest],
    ['Lowest', stats.lowest],
  ]
  const averages = [...CATEGORY_IDS, 'stones' as const].map((key) => ({
    key,
    name: key === 'stones' ? 'Stones' : CATEGORIES[key].name,
    value: stats.categoryAverages[key],
  }))
  const longest = Math.max(...averages.map((a) => a.value), 1)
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
      <section className="slab p-4">
        <h2 className="mb-2">Average points by district</h2>
        <ul className="space-y-2">
          {averages.map(({ key, name, value }) => (
            <li key={key} className={`cat-${key} grid grid-cols-[5rem_1fr_3rem] items-center gap-2`}>
              <span>{name}</span>
              <span className="h-4 rounded-r bg-(--cat)" style={{ width: `${(value / longest) * 100}%` }} />
              <span className="num text-right text-lg">{formatAverage(value)}</span>
            </li>
          ))}
        </ul>
      </section>
      <section className="slab p-4">
        <h2>Score over time</h2>
        <ProgressionChart points={stats.progression} />
      </section>
      <section>
        <h2 className="mb-2">Recent results</h2>
        <ul className="slab divide-y divide-line">
          {[...stats.progression].reverse().slice(0, 10).map((point) => (
            <li key={point.gameId}>
              <a href={`#/history/${point.gameId}`} className="flex min-h-12 items-center gap-3 px-4">
                <span className="flex-1">{formatDate(point.completedAt)}</span>
                <span className="text-ink-soft">
                  rank {point.rank} of {plural(point.playerCount, 'player')}
                </span>
                <span className="num w-10 text-right text-xl">{point.total}</span>
              </a>
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}
