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
import { t } from '../i18n'

export function PlayerStatsScreen({ id, game }: { id: string; game?: string }) {
  const { data } = useApp()
  const [playerCount, setPlayerCount] = useState<number | null>(null)
  const [key, setKey] = useState(() => (game && (GAME_KINDS.some((k) => k === game) || findItem(data, game)) ? game : ''))
  const saved = key ? gamesByKey(data, key) : []
  const kind: GameKind | 'all' = key ? (GAME_KINDS.find((k) => k === key) ?? kindOfGames(saved)) : 'all'
  const filter = useTitleFilter(saved)
  const player = data.players.find((p) => p.id === id)
  if (!player) return <NotFound title={t('Player not found')} back="/stats" label={t('Statistics')} />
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
            ? kind === 'all'
              ? t('{name} has no saved games yet.', { name: player.name })
              : t('{name} has no saved {game} games yet.', { name: player.name, game: findItem(data, key)?.title ?? GAME_NAMES[kind] })
            : t('{name} has no saved games with {playerCount} players.', { name: player.name, playerCount })}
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
    [t('Games'), stats.gamesPlayed],
    [t('Wins'), stats.wins],
    [t('Shared wins'), stats.sharedWins],
    [t('Win rate'), formatPercent(stats.winRate)],
  ]
  if (scores) {
    facts.push(
      [t('Average'), formatAverage(stats.average)],
      [t('Highest'), stats.highest],
      [t('Lowest'), stats.lowest],
    )
  }
  if (places) facts.push([t('Average place'), formatAverage(places.average)], [t('Came last'), places.last])
  const highlights: Highlight[] = [
    {
      label: t('Winning streak'),
      value: streaks.current > 0 ? t('{n:win} in a row now', { n: streaks.current }) : t('None at the moment'),
      detail: streaks.longest > 0 ? t('longest {longest}', { longest: streaks.longest }) : '',
    },
  ]
  if (kind === 'all') {
    const { favourite, best } = favouriteGames(playerId, games)
    const sets = setRecord(playerId, data)
    if (favourite) highlights.push({ label: t('Plays most'), value: favourite.name, detail: plural(favourite.played, 'game') })
    if (best) highlights.push({ label: t('Wins most often'), value: best.name, detail: t('won {wins} of {played}', { wins: best.wins, played: best.played }) })
    if (sets.played > 0) highlights.push({ label: t('Sets of games'), value: t('{won} won', { won: sets.won }), detail: t('of {played} finished', { played: sets.played }) })
  }
  return (
    <>
      <Facts facts={facts} />
      <Highlights label={t('Highlights')} rows={highlights} />
      {averages && <DistrictAverages averages={averages} />}
      {scores && (
        <section className="slab p-4">
          <h2>{t('Score over time')}</h2>
          <ProgressionChart points={stats.progression} />
        </section>
      )}
      {kind === 'all' && <GameByGame playerId={playerId} games={games} />}
      <HeadToHead playerId={playerId} games={games} />
      <section>
        <h2 className="mb-2">{t('Recent results')}</h2>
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
                    ? `${point.rank === 1 ? t('won') : t('did not win')}, ${point.field}`
                    : t('rank {rank} of {field}', { rank: point.rank, field: point.field })}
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
      <h2 className="mb-2">{t('Game by game')}</h2>
      <div className="slab">
        <table className="w-full border-collapse text-right" aria-label={t('Game by game')}>
          <thead>
            <tr className="border-b border-line text-ink-soft">
              {[t('Game'), t('Played'), t('Won'), t('Win %')].map((label, index) => (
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
      <h2 className="mb-2">{t('Head to head')}</h2>
      <div className="slab">
        <table className="w-full border-collapse text-right" aria-label={t('Head to head')}>
          <thead>
            <tr className="border-b border-line text-ink-soft">
              {[t('Against'), t('Ahead'), t('Level'), t('Behind')].map((label, index) => (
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
        {t('How often {name} finished ahead of, level with or behind each player.', { name: playerById(playerId).name })}
        {games.some(isWinnerGame) && ` ${t('Winner games count when one of the two won.')}`}
      </p>
    </section>
  )
}

function DistrictAverages({ averages }: { averages: PlayerStats['categoryAverages'] }) {
  const rows = [...CATEGORY_IDS, 'stones' as const].map((key) => ({
    key,
    name: key === 'stones' ? t('Stones') : CATEGORIES[key].name,
    value: averages[key],
  }))
  const longest = Math.max(...rows.map((a) => a.value), 1)
  return (
    <section className="slab p-4">
      <h2 className="mb-2">{t('Average points by district')}</h2>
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
