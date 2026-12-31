import { plural } from './format'
import { gameName, kindOf } from './kinds'
import { teamsOf, winningSides } from './teams'
import { CATEGORY_IDS, type CategoryId, type CompletedGame, type GameKind, type Player, type ScoredGame } from './types'

export interface GamePoint {
  gameId: string
  kind: GameKind
  name: string
  completedAt: string
  total: number
  rank: number
  /** How many took part, such as "4 players" or "2 teams". */
  field: string
}

/** Statistics that make sense for any game. */
export interface GameStats {
  playerId: string
  gamesPlayed: number
  /** Every first place, shared ones included. */
  wins: number
  /** The part of `wins` that was shared with another player or team. */
  sharedWins: number
  /** 0–1 */
  winRate: number
  average: number
  highest: number
  lowest: number
  /** Oldest first. */
  progression: GamePoint[]
}

export interface PlayerStats extends GameStats {
  categoryAverages: Record<CategoryId | 'stones', number>
}

/** One player's matching games, oldest first. */
function playedGames<G extends ScoredGame>(playerId: string, games: readonly G[], playerCount: number | null) {
  return games
    .filter(
      (g) =>
        g.playerIds.includes(playerId) &&
        (playerCount === null || g.playerIds.length === playerCount),
    )
    .sort((a, b) => Date.parse(a.completedAt) - Date.parse(b.completedAt))
    .flatMap((game) => {
      const result = (game.results as G['results'][number][]).find((r) => r.playerId === playerId)
      return result ? [{ game, result }] : []
    })
}

/** Stats for one player, or `null` when they have no matching games. */
export function gameStats(
  playerId: string,
  games: readonly ScoredGame[],
  playerCount: number | null = null,
): GameStats | null {
  const played = playedGames(playerId, games, playerCount)
  if (played.length === 0) return null

  const totals = played.map(({ result }) => result.total)
  const won = played.filter(({ game }) => game.winnerIds.includes(playerId))
  return {
    playerId,
    gamesPlayed: played.length,
    wins: won.length,
    sharedWins: won.filter(({ game }) => winningSides(game).length > 1).length,
    winRate: won.length / played.length,
    average: totals.reduce((sum, total) => sum + total, 0) / played.length,
    highest: Math.max(...totals),
    lowest: Math.min(...totals),
    progression: played.map(({ game, result }) => ({
      gameId: game.id,
      kind: kindOf(game),
      name: gameName(game),
      completedAt: game.completedAt,
      total: result.total,
      rank: result.rank,
      field: teamsOf(game) ? plural(teamsOf(game)!.length, 'team') : plural(game.playerIds.length, 'player'),
    })),
  }
}

/** The same for Akropolis, with an average for each district type. */
export function playerStats(
  playerId: string,
  games: readonly CompletedGame[],
  playerCount: number | null = null,
): PlayerStats | null {
  const stats = gameStats(playerId, games, playerCount)
  if (!stats) return null
  const played = playedGames(playerId, games, playerCount)
  const mean = (pick: (result: CompletedGame['results'][number]) => number) =>
    played.reduce((sum, { result }) => sum + pick(result), 0) / played.length
  return {
    ...stats,
    categoryAverages: {
      ...(Object.fromEntries(
        CATEGORY_IDS.map((id) => [id, mean((result) => result.categories[id])]),
      ) as Record<CategoryId, number>),
      stones: mean((result) => result.stones),
    },
  }
}

export type SortKey =
  | 'name'
  | 'gamesPlayed'
  | 'wins'
  | 'sharedWins'
  | 'winRate'
  | 'average'
  | 'highest'
  | 'lowest'

export interface LeaderboardRow {
  player: Player
  stats: GameStats
}

export function leaderboard(
  players: readonly Player[],
  games: readonly ScoredGame[],
  options: { playerCount: number | null; sortBy: SortKey; descending: boolean },
): LeaderboardRow[] {
  const direction = options.descending ? -1 : 1
  return players
    .flatMap((player) => {
      const stats = gameStats(player.id, games, options.playerCount)
      return stats ? [{ player, stats }] : []
    })
    .sort((a, b) => {
      const byName = a.player.name.localeCompare(b.player.name)
      if (options.sortBy === 'name') return byName * direction
      return (a.stats[options.sortBy] - b.stats[options.sortBy]) * direction || byName
    })
}
