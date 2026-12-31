import { allGames, gameName, isPointsGame, isWinnerGame, kindOf } from './kinds'
import { gamesInSet, standingsOf } from './sets'
import { gameStats } from './stats'
import { areTeammates, winningSides } from './teams'
import type { AppData, Player, ScoredGame } from './types'

/** Fewer games than this say little about which game someone is good at. */
export const MIN_GAMES_FOR_BEST = 3

const oldestFirst = <G extends ScoredGame>(games: readonly G[]): G[] =>
  [...games].sort((a, b) => Date.parse(a.completedAt) - Date.parse(b.completedAt))

const playedBy = (playerId: string, games: readonly ScoredGame[]) =>
  oldestFirst(games.filter((game) => game.playerIds.includes(playerId)))

const rankIn = (game: ScoredGame, playerId: string) => game.results.find((r) => r.playerId === playerId)?.rank

export interface Streaks {
  /** Games won in a row up to the latest one. */
  current: number
  longest: number
}

/** Shared wins count as wins here too. */
export function winningStreaks(playerId: string, games: readonly ScoredGame[]): Streaks {
  let current = 0
  let longest = 0
  for (const game of playedBy(playerId, games)) {
    current = game.winnerIds.includes(playerId) ? current + 1 : 0
    longest = Math.max(longest, current)
  }
  return { current, longest }
}

export interface Places {
  average: number
  /** Last places, shared ones included. A game that everyone won has no last place. */
  last: number
}

/** `null` without games that rank everyone. Games with only a winner say nothing about the others. */
export function finishingPlaces(playerId: string, games: readonly ScoredGame[]): Places | null {
  const placed = playedBy(playerId, games).flatMap((game) => {
    const rank = rankIn(game, playerId)
    if (isWinnerGame(game) || rank === undefined) return []
    return [{ rank, last: rank > 1 && rank === Math.max(...game.results.map((r) => r.rank)) }]
  })
  if (placed.length === 0) return null
  return {
    average: placed.reduce((sum, { rank }) => sum + rank, 0) / placed.length,
    last: placed.filter(({ last }) => last).length,
  }
}

export interface Rivalry {
  playerId: string
  ahead: number
  level: number
  behind: number
}

/** How often the player finished ahead of each opponent. The most frequent opponent comes first. */
export function headToHead(playerId: string, games: readonly ScoredGame[]): Rivalry[] {
  const rivals = new Map<string, Rivalry>()
  for (const game of playedBy(playerId, games)) {
    const own = rankIn(game, playerId)
    if (own === undefined) continue
    for (const { playerId: id, rank } of game.results) {
      if (areTeammates(game, playerId, id)) continue
      // When only the winner is known, two players who both lost can't be compared.
      if (id === playerId || (isWinnerGame(game) && own > 1 && rank > 1)) continue
      const rival = rivals.get(id) ?? { playerId: id, ahead: 0, level: 0, behind: 0 }
      rival[own < rank ? 'ahead' : own === rank ? 'level' : 'behind'] += 1
      rivals.set(id, rival)
    }
  }
  const total = (r: Rivalry) => r.ahead + r.level + r.behind
  return [...rivals.values()].sort((a, b) => total(b) - total(a))
}

export interface NamedRecord {
  name: string
  played: number
  wins: number
}

/** How often each game was played and won by one player, the most played first. Equal games: the latest first. */
export function gamesByName(games: readonly ScoredGame[], playerId?: string): NamedRecord[] {
  const byName = new Map<string, NamedRecord>()
  for (const game of oldestFirst(games).reverse()) {
    if (playerId !== undefined && !game.playerIds.includes(playerId)) continue
    const name = gameName(game)
    const record = byName.get(name) ?? { name, played: 0, wins: 0 }
    record.played += 1
    if (playerId !== undefined && game.winnerIds.includes(playerId)) record.wins += 1
    byName.set(name, record)
  }
  return [...byName.values()].sort((a, b) => b.played - a.played)
}

/** The game played most, and the one won most often. */
export function favouriteGames(playerId: string, games: readonly ScoredGame[]) {
  const records = gamesByName(games, playerId)
  const rate = (r: NamedRecord) => r.wins / r.played
  return {
    favourite: records[0] ?? null,
    best:
      records
        .filter((r) => r.played >= MIN_GAMES_FOR_BEST && r.wins > 0)
        .sort((a, b) => rate(b) - rate(a) || b.played - a.played)[0] ?? null,
  }
}

/** Finished sets in which the player played at least one game. */
export function setRecord(playerId: string, data: Pick<AppData, 'sets' | 'pointsGames' | 'winnerGames'>) {
  const played = data.sets.flatMap((set) => {
    const games = gamesInSet(data, set.id)
    return set.completedAt && games.some((g) => g.playerIds.includes(playerId)) ? [standingsOf(set, games)] : []
  })
  return {
    played: played.length,
    won: played.filter((standings) => standings.some((s) => s.playerId === playerId && s.rank === 1)).length,
  }
}

export type OverallKey =
  | 'name' | 'wins' | 'gamesPlayed' | 'winRate' | 'averagePlace' | 'last' | 'longestStreak' | 'setsWon'

export interface OverallRow {
  player: Player
  /** `null` when a player has no games with places. */
  values: Record<Exclude<OverallKey, 'name'>, number | null>
}

/** Every player's results over all games together. Empty values stay at the end, whichever way it is sorted. */
export function overallBoard(data: AppData, sortBy: OverallKey, descending: boolean): OverallRow[] {
  const games = allGames(data)
  const direction = descending ? -1 : 1
  return data.players
    .flatMap((player): OverallRow[] => {
      const stats = gameStats(player.id, games)
      if (!stats) return []
      const places = finishingPlaces(player.id, games)
      return [
        {
          player,
          values: {
            wins: stats.wins,
            gamesPlayed: stats.gamesPlayed,
            winRate: stats.winRate,
            averagePlace: places?.average ?? null,
            last: places?.last ?? null,
            longestStreak: winningStreaks(player.id, games).longest,
            setsWon: setRecord(player.id, data).won,
          },
        },
      ]
    })
    .sort((a, b) => {
      const byName = a.player.name.localeCompare(b.player.name)
      if (sortBy === 'name') return byName * direction
      const [x, y] = [a.values[sortBy], b.values[sortBy]]
      if (x === null || y === null) return Number(x === null) - Number(y === null) || byName
      return (x - y) * direction || byName
    })
}

export interface GameRecord {
  game: ScoredGame
  playerIds: string[]
  value: number
}

export interface GameSummary {
  played: number
  lastPlayedAt: string
  /** Everyone with the most wins. */
  topWinners: { playerIds: string[]; wins: number }
  /** `null` when the scores can't be compared. */
  scores: {
    best: GameRecord
    averageWinning: number
    /** Points between the winner and the next player. `null` while every win was shared. */
    biggestWin: GameRecord | null
    closestWin: GameRecord | null
  } | null
}

/** Which total is the better one, or `null` when these games don't agree or have no totals. */
function bestTotal(games: readonly ScoredGame[]): 'high' | 'low' | null {
  const directions = new Set(
    games.map((game) => (isPointsGame(game) ? game.best : isWinnerGame(game) ? null : kindOf(game) === 'bere' ? 'low' : 'high')),
  )
  return directions.size === 1 ? [...directions][0] : null
}

/** Records keep their first holder until someone does better. */
const record = (records: GameRecord[], better: (a: number, b: number) => boolean): GameRecord | null =>
  records.reduce<GameRecord | null>((best, r) => (best === null || better(r.value, best.value) ? r : best), null)

/** Statistics about a game itself. `comparable` is false when different games are mixed. */
export function gameSummary(all: readonly ScoredGame[], comparable = true): GameSummary | null {
  if (all.length === 0) return null
  const games = oldestFirst(all)
  const wins = new Map<string, number>()
  for (const id of games.flatMap((game) => game.winnerIds)) wins.set(id, (wins.get(id) ?? 0) + 1)
  const most = Math.max(...wins.values())

  const direction = comparable ? bestTotal(games) : null
  let scores: GameSummary['scores'] = null
  if (direction) {
    const higher = (a: number, b: number) => a > b
    const lower = (a: number, b: number) => a < b
    const winning = games.map((game) => game.results.find((r) => r.rank === 1)!.total)
    const margins = games.flatMap((game, index): GameRecord[] => {
      const others = game.results.filter((r) => r.rank > 1).map((r) => Math.abs(r.total - winning[index]))
      return winningSides(game).length === 1 && others.length > 0
        ? [{ game, playerIds: game.winnerIds, value: Math.min(...others) }]
        : []
    })
    scores = {
      best: record(
        games.map((game, index) => ({ game, playerIds: game.winnerIds, value: winning[index] })),
        direction === 'high' ? higher : lower,
      )!,
      averageWinning: winning.reduce((sum, total) => sum + total, 0) / games.length,
      biggestWin: record(margins, higher),
      closestWin: record(margins, lower),
    }
  }
  return {
    played: games.length,
    lastPlayedAt: games[games.length - 1].completedAt,
    topWinners: { playerIds: [...wins].filter(([, n]) => n === most).map(([id]) => id), wins: most },
    scores,
  }
}
