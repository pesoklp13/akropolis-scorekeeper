import type { AppData, GameSet, PointsGame, WinnerGame } from './types'

export interface Standing {
  playerId: string
  wins: number
  rank: number
}

export const setName = (set: Pick<GameSet, 'title'>): string => set.title.trim() || 'Set of games'

/** The saved games of a set, in the order they were played. */
export const gamesInSet = (
  data: Pick<AppData, 'pointsGames' | 'winnerGames'>,
  setId: string,
): (PointsGame | WinnerGame)[] =>
  [...data.pointsGames, ...data.winnerGames]
    .filter((game) => game.setId === setId)
    .sort((a, b) => Date.parse(a.completedAt) - Date.parse(b.completedAt))

/**
 * Whoever won the most games wins the set, and equal players share the rank. A shared win counts
 * for everyone who shares it. This is always worked out from the games, so corrections count too.
 */
export function standingsOf(
  set: Pick<GameSet, 'playerIds'>,
  games: readonly Pick<PointsGame, 'playerIds' | 'winnerIds'>[],
): Standing[] {
  // Someone may have joined for a later game.
  const playerIds = [...new Set([...set.playerIds, ...games.flatMap((game) => game.playerIds)])]
  const scored = playerIds.map((playerId) => ({
    playerId,
    wins: games.filter((game) => game.winnerIds.includes(playerId)).length,
  }))
  return scored
    .map((s) => ({ ...s, rank: 1 + scored.filter((other) => other.wins > s.wins).length }))
    .sort((a, b) => a.rank - b.rank)
}
