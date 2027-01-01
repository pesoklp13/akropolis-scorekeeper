import { useState } from 'react'
import { Avatar } from '../components/Avatar'
import { Facts, Highlights, type Highlight } from '../components/Facts'
import { GameSelect } from '../components/GameSelect'
import { PlayerCountFilter } from '../components/PlayerCountFilter'
import { TitleFilter, useTitleFilter } from '../components/TitleFilter'
import { ProgressionChart } from '../components/ProgressionChart'
import { CATEGORIES } from '../domain/categories'
import { favouriteGames, finishingPlaces, gamesByName, headToHead, setRecord, winningStreaks } from '../domain/insights'
import { allGames, formatTotal, GAME_KINDS, GAME_NAMES, isWinnerGame } from '../domain/kinds'
import { findItem, gamesByKey, kindOfGames } from '../domain/library'
import { formatAverage, formatDate, formatPercent, plural } from '../domain/format'
import { gameStats, playerStats, type GameStats, type PlayerStats } from '../domain/stats'
import { CATEGORY_IDS, type GameKind, type ScoredGame } from '../domain/types'
import { useApp } from '../state/context'
import { NotFound } from './NotFound'
import { playerCounts } from './StatsScreen'

export function PlayerStatsScreen({ id, game }: { id: string; game?: string }) {
  const { data } = useApp()
  const [playerCount, setPlayerCount] = useState<number | null>(null)
  const [key, setKey] = useState(() => (game && (GAME_KINDS.some((k) => k === game) || findItem(data, game)) ? game : ''))
  const saved = key ? gamesByKey(data, key) : []
  const kind: GameKind | 'all' = key ? (GAME_KINDS.find((k) => k === key) ?? kindOfGames(saved)) : 'all'
  const filter = useTitleFilter(saved)
  const player = data.players.find((p) => p.id === id)
  if (!player) return <NotFound title="Player not found" back="/stats" label="Statistics" />
  const akropolis = kind === 'akropolis' ? playerStats(id, data.games, playerCount) : null
  const games =
    kind === 'all'
      ? allGames(data)
      : filter.games.filter((g) => playerCount === null || g.playerIds.length === playerCount)
  const stats = akropolis ?? gameStats(id, games)

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="flex items-center gap-3">
        <Avatar player={player} className="size-12 text-2xl" />
        <h1 className="font-sans">{player.name}</h1>
      </div>
      <GameSelect
        value={key}
        onChange={(next) => {
          setKey(next)
          setPlayerCount(null)
          filter.reset()
        }}
      />
      <TitleFilter {...filter} />
      {kind !== 'all' && (
        <PlayerCountFilter value={playerCount} onChange={setPlayerCount} counts={playerCounts(kind)} />
      )}
      {stats ? (
        <Details
          key={`${key} ${filter.value}`}
          kind={kind}
          games={games}
          scores={filter.comparable && kind !== 'winner' && kind !== 'all'}
          stats={stats}
          averages={akropolis?.categoryAverages}
        />
      ) : (
        <p className="text-ink-soft">
          {playerCount === null
            ? `${player.name} has no saved ${kind === 'all' ? '' : `${findItem(data, key)?.title ?? GAME_NAMES[kind]} `}games yet.`
            : `${player.name} has no saved games with ${playerCount} players.`}
        </p>
      )}
    </div>
  )
}

function Details({
  kind,
  games,
  scores,
  stats,
  averages,
}: {
  kind: GameKind | 'all'
  games: ScoredGame[]
  /** Whether totals of these games can be compared. */
  scores: boolean
  stats: GameStats
  averages?: PlayerStats['categoryAverages']
}) {
  const { data } = useApp()
  const { playerId } = stats
  const streaks = winningStreaks(playerId, games)
  const places = finishingPlaces(playerId, games)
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
  if (places) facts.push(['Average place', formatAverage(places.average)], ['Came last', places.last])
  const highlights: Highlight[] = [
    {
      label: 'Winning streak',
      value: streaks.current > 0 ? `${plural(streaks.current, 'win')} in a row now` : 'None at the moment',
      detail: streaks.longest > 0 ? `longest ${streaks.longest}` : '',
    },
  ]
  if (kind === 'all') {
    const { favourite, best } = favouriteGames(playerId, games)
    const sets = setRecord(playerId, data)
    if (favourite) highlights.push({ label: 'Plays most', value: favourite.name, detail: plural(favourite.played, 'game') })
    if (best) highlights.push({ label: 'Wins most often', value: best.name, detail: `won ${best.wins} of ${best.played}` })
    if (sets.played > 0) highlights.push({ label: 'Sets of games', value: `${sets.won} won`, detail: `of ${sets.played} finished` })
  }
  return (
    <>
      <Facts facts={facts} />
      <Highlights label="Highlights" rows={highlights} />
      {averages && <DistrictAverages averages={averages} />}
      {scores && (
        <section className="slab p-4">
          <h2>Score over time</h2>
          <ProgressionChart points={stats.progression} />
        </section>
      )}
      {kind === 'all' && <GameByGame playerId={playerId} games={games} />}
      <HeadToHead playerId={playerId} games={games} />
      <section>
        <h2 className="mb-2">Recent results</h2>
        <ul className="slab divide-y divide-line">
          {[...stats.progression].reverse().slice(0, 10).map((point) => (
            <li key={point.gameId}>
              <a href={`#/history/${point.gameId}`} className="flex min-h-12 items-center gap-3 px-4 py-2">
                <span className="flex-1">
                  {kind === 'all' && <span className="block font-semibold [overflow-wrap:anywhere]">{point.name}</span>}
                  <span className="whitespace-nowrap">{formatDate(point.completedAt)}</span>
                </span>
                <span className="text-right text-ink-soft">
                  {point.kind === 'winner'
                    ? `${point.rank === 1 ? 'won' : 'did not win'}, ${point.field}`
                    : `rank ${point.rank} of ${point.field}`}
                </span>
                {point.kind !== 'winner' && (
                  <span className="num min-w-10 text-right text-xl">{formatTotal(point.kind, point.total)}</span>
                )}
              </a>
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}

/** The player's results in each game, which add up to the totals above. */
function GameByGame({ playerId, games }: { playerId: string; games: ScoredGame[] }) {
  return (
    <section>
      <h2 className="mb-2">Game by game</h2>
      <div className="slab">
        <table className="w-full border-collapse text-right" aria-label="Game by game">
          <thead>
            <tr className="border-b border-line text-ink-soft">
              {['Game', 'Played', 'Won', 'Win %'].map((label, index) => (
                <th
                  key={label}
                  scope="col"
                  className={`h-10 px-2 font-normal whitespace-nowrap last:pr-4 ${index === 0 ? 'pl-4 text-left' : ''}`}
                >
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {gamesByName(games, playerId).map(({ name, played, wins }) => (
              <tr key={name} className="border-b border-line last:border-0">
                <th scope="row" className="py-2 pl-4 text-left font-semibold [overflow-wrap:anywhere]">
                  {name}
                </th>
                {[played, wins, formatPercent(wins / played)].map((value, index) => (
                  <td key={index} className="num px-2 text-xl last:pr-4">
                    {value}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

function HeadToHead({ playerId, games }: { playerId: string; games: ScoredGame[] }) {
  const { playerById } = useApp()
  const rivals = headToHead(playerId, games)
  if (rivals.length === 0) return null
  return (
    <section>
      <h2 className="mb-2">Head to head</h2>
      <div className="slab">
        <table className="w-full border-collapse text-right" aria-label="Head to head">
          <thead>
            <tr className="border-b border-line text-ink-soft">
              {['Against', 'Ahead', 'Level', 'Behind'].map((label, index) => (
                <th key={label} scope="col" className={`h-10 px-2 font-normal last:pr-4 ${index === 0 ? 'pl-4 text-left' : ''}`}>
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rivals.map(({ playerId: id, ahead, level, behind }) => (
              <tr key={id} className="border-b border-line last:border-0">
                <th scope="row" className="py-2 pl-4 text-left font-semibold">
                  <span className="flex items-center gap-2">
                    <Avatar player={playerById(id)} className="size-7 shrink-0 text-sm" />
                    <span className="min-w-0 [overflow-wrap:anywhere]">{playerById(id).name}</span>
                  </span>
                </th>
                {[ahead, level, behind].map((count, index) => (
                  <td key={index} className="num px-2 text-xl last:pr-4">
                    {count}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-sm text-ink-soft">
        How often {playerById(playerId).name} finished ahead of, level with or behind each player.
        {games.some(isWinnerGame) && ' Winner games count when one of the two won.'}
      </p>
    </section>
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
