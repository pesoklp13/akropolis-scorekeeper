import { CATEGORY_IDS, type CategoryId, type CompletedGame, type Player } from './types'

export interface GamePoint {
  gameId: string
  completedAt: string
  total: number
  rank: number
  playerCount: number
}

export interface PlayerStats {
  playerId: string
  gamesPlayed: number
  /** Every first place, shared ones included. */
  wins: number
  /** The part of `wins` that was shared with another player. */
  sharedWins: number
  /** 0–1 */
  winRate: number
  average: number
  highest: number
  lowest: number
  categoryAverages: Record<CategoryId | 'stones', number>
  /** Oldest first. */
  progression: GamePoint[]
}

/** Stats for one player, or `null` when they have no matching games. */
export function playerStats(
  playerId: string,
  games: readonly CompletedGame[],
  playerCount: number | null = null,
): PlayerStats | null {
  const played = games
    .filter(
      (g) =>
        g.playerIds.includes(playerId) &&
        (playerCount === null || g.playerIds.length === playerCount),
    )
    .sort((a, b) => Date.parse(a.completedAt) - Date.parse(b.completedAt))
    .flatMap((game) => {
      const result = game.results.find((r) => r.playerId === playerId)
      return result ? [{ game, result }] : []
    })
  if (played.length === 0) return null

  const mean = (pick: (entry: (typeof played)[number]) => number) =>
    played.reduce((sum, entry) => sum + pick(entry), 0) / played.length
  const totals = played.map(({ result }) => result.total)
  const won = played.filter(({ game }) => game.winnerIds.includes(playerId))

  return {
    playerId,
    gamesPlayed: played.length,
    wins: won.length,
    sharedWins: won.filter(({ game }) => game.winnerIds.length > 1).length,
    winRate: won.length / played.length,
    average: mean(({ result }) => result.total),
    highest: Math.max(...totals),
    lowest: Math.min(...totals),
    categoryAverages: {
      ...(Object.fromEntries(
        CATEGORY_IDS.map((id) => [id, mean(({ result }) => result.categories[id])]),
      ) as Record<CategoryId, number>),
      stones: mean(({ result }) => result.stones),
    },
    progression: played.map(({ game, result }) => ({
      gameId: game.id,
      completedAt: game.completedAt,
      total: result.total,
      rank: result.rank,
      playerCount: game.playerIds.length,
    })),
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
  stats: PlayerStats
}

export function leaderboard(
  players: readonly Player[],
  games: readonly CompletedGame[],
  options: { playerCount: number | null; sortBy: SortKey; descending: boolean },
): LeaderboardRow[] {
  const direction = options.descending ? -1 : 1
  return players
    .flatMap((player) => {
      const stats = playerStats(player.id, games, options.playerCount)
      return stats ? [{ player, stats }] : []
    })
    .sort((a, b) => {
      const byName = a.player.name.localeCompare(b.player.name)
      if (options.sortBy === 'name') return byName * direction
      return (a.stats[options.sortBy] - b.stats[options.sortBy]) * direction || byName
    })
}
