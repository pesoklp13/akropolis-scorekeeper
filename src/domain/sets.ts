import { sameTeams } from './teams'
import type { AppData, GameSet, PointsGame, Team, WinnerGame } from './types'
import { t } from '../i18n'

export interface Standing {
  playerId: string
  wins: number
  rank: number
}

export const setName = (set: Pick<GameSet, 'title'>): string => set.title.trim() || t('Set of games')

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

/** The standings to show: per team while the same teams play every game, otherwise per player. */
export function setSides(
  set: Pick<GameSet, 'playerIds'>,
  games: readonly (PointsGame | WinnerGame)[],
): { standings: Standing[]; teams: Team[] | null } {
  const standings = standingsOf(set, games)
  const teams = games.at(-1)?.teams
  if (!teams || !games.every((game) => game.teams && sameTeams(game.teams, teams))) return { standings, teams: null }
  const winsOf = (team: Team) => standings.find((s) => s.playerId === team.playerIds[0])?.wins ?? 0
  return {
    teams,
    standings: teams
      .map((team) => ({
        playerId: team.id,
        wins: winsOf(team),
        rank: 1 + teams.filter((other) => winsOf(other) > winsOf(team)).length,
      }))
      .sort((a, b) => a.rank - b.rank),
  }
}
