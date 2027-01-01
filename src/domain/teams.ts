import { PLAYER_COLORS } from './players'
import type { Player, ScoredGame, Team } from './types'
import { t } from '../i18n'

/** Who is playing, alone or in teams. */
export interface Lineup {
  playerIds: string[]
  teams?: Team[] | null
}

type Results = ScoredGame['results']

/** Who gets points or wins: the teams, or every player when there are none. */
export const sidesOf = ({ playerIds, teams }: Lineup): string[] => teams?.map((team) => team.id) ?? playerIds

export const teamName = (teams: readonly Team[], index: number): string =>
  teams[index].name.trim() || t('Team {n}', { n: index + 1 })

/** How a team is shown wherever a player can be shown. */
export const teamProfile = (teams: readonly Team[], index: number): Pick<Player, 'name' | 'color' | 'symbol'> => ({
  name: teamName(teams, index),
  color: PLAYER_COLORS[index % PLAYER_COLORS.length].value,
  symbol: teams[index].name.trim() ? null : String(index + 1),
})

/** The team a player is in, or the player when everyone plays alone. */
export const sideOf = ({ teams }: Pick<Lineup, 'teams'>, playerId: string): string =>
  teams?.find((team) => team.playerIds.includes(playerId))?.id ?? playerId

export const teamsOf = (game: ScoredGame): Team[] | null => ('teams' in game ? (game.teams as Team[] | null) : null)

export const areTeammates = (game: ScoredGame, a: string, b: string): boolean => {
  const teams = teamsOf(game)
  return teams !== null && sideOf({ teams }, a) === sideOf({ teams }, b)
}

/** Gives everyone the result of their team, so statistics about players work for team games too. */
export const toPlayerResults = (results: Results, teams: readonly Team[] | null): Results =>
  teams
    ? results.flatMap(({ playerId, ...result }) =>
        teams.find((team) => team.id === playerId)!.playerIds.map((id) => ({ playerId: id, ...result })),
      )
    : results

/** The other way around: one result per team, or per player when there are no teams. */
export function sideResults(game: ScoredGame): Results {
  const teams = teamsOf(game)
  if (!teams) return game.results
  return teams
    .map((team) => ({ ...game.results.find((r) => r.playerId === team.playerIds[0])!, playerId: team.id }))
    .sort((a, b) => a.rank - b.rank)
}

export const winningSides = (game: ScoredGame): string[] => [
  ...new Set(game.winnerIds.map((id) => sideOf({ teams: teamsOf(game) }, id))),
]

/** Makes the teams hold exactly these players. Newcomers join the smallest team, and no team stays empty. */
export function fitTeams(teams: readonly Team[], playerIds: readonly string[]): Team[] {
  const fitted = teams.map((team) => ({ ...team, playerIds: team.playerIds.filter((id) => playerIds.includes(id)) }))
  const bySize = () => [...fitted].sort((a, b) => a.playerIds.length - b.playerIds.length)
  for (const id of playerIds) {
    if (!fitted.some((team) => team.playerIds.includes(id))) bySize()[0].playerIds.push(id)
  }
  for (;;) {
    const [smallest, biggest] = [bySize()[0], bySize().at(-1)!]
    if (smallest.playerIds.length > 0 || biggest.playerIds.length < 2) break
    smallest.playerIds.push(biggest.playerIds.pop()!)
  }
  return fitted.filter((team) => team.playerIds.length > 0)
}

/** Adds a team, with players from the biggest teams until it is about as big as they are. */
export function addTeam(teams: readonly Team[], id: string): Team[] {
  const added: Team = { id, name: '', playerIds: [] }
  const others = teams.map((team) => ({ ...team, playerIds: [...team.playerIds] }))
  for (;;) {
    const biggest = others.reduce((a, b) => (b.playerIds.length > a.playerIds.length ? b : a))
    if (biggest.playerIds.length - added.playerIds.length < 2) return [...others, added]
    added.playerIds.push(biggest.playerIds.pop()!)
  }
}

/** Moves a player to another team. When that would leave a team empty, someone comes back in exchange. */
export function movePlayer(teams: readonly Team[], playerId: string, teamId: string): Team[] {
  const from = teams.find((team) => team.playerIds.includes(playerId))
  const to = teams.find((team) => team.id === teamId)
  if (!from || !to || from === to) return [...teams]
  const swapped = from.playerIds.length === 1 ? to.playerIds[0] : null
  return teams.map((team) => {
    if (team === from) return { ...team, playerIds: swapped ? [swapped] : team.playerIds.filter((id) => id !== playerId) }
    if (team === to) return { ...team, playerIds: [...team.playerIds.filter((id) => id !== swapped), playerId] }
    return team
  })
}

/** Deals the players into the same teams at random. */
export function mixTeams(teams: readonly Team[], random = Math.random): Team[] {
  const playerIds = teams.flatMap((team) => team.playerIds)
  for (let i = playerIds.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1))
    ;[playerIds[i], playerIds[j]] = [playerIds[j], playerIds[i]]
  }
  return fitTeams(teams.map((team) => ({ ...team, playerIds: [] })), playerIds)
}

/** Whether these are the same teams with the same members. */
export const sameTeams = (a: readonly Team[], b: readonly Team[]): boolean => {
  const key = (teams: readonly Team[]) => teams.map((t) => `${t.id}:${[...t.playerIds].sort().join()}`).sort().join(' ')
  return key(a) === key(b)
}
