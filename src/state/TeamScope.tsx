import { useMemo, type ReactNode } from 'react'
import { joinNames } from '../domain/format'
import { teamProfile } from '../domain/teams'
import type { Player, Team } from '../domain/types'
import { AppContext, useApp, type AppContextValue } from './context'

/** Finds teams by id as if they were players, so scorecards work for both. */
export function lookupWithTeams(playerById: AppContextValue['playerById'], teams: Team[] | null | undefined) {
  if (!teams) return playerById
  return (id: string): Player => {
    const index = teams.findIndex((team) => team.id === id)
    if (index < 0) return playerById(id)
    return { id, ...teamProfile(teams, index), favorite: false, archived: false, createdAt: '', updatedAt: '' }
  }
}

/** A short name for lists: a team without a name is called after its members. */
export function sideNamer(playerById: AppContextValue['playerById'], teams: Team[] | null | undefined) {
  return (id: string): string => {
    const team = teams?.find((t) => t.id === id)
    if (!team) return playerById(id).name
    return team.name.trim() || joinNames(team.playerIds.map((playerId) => playerById(playerId).name))
  }
}

/** For shared text: a team with its members. */
export function shareNamer(playerById: AppContextValue['playerById'], teams: Team[] | null | undefined) {
  const lookup = lookupWithTeams(playerById, teams)
  return (id: string): string => {
    const team = teams?.find((t) => t.id === id)
    if (!team) return playerById(id).name
    return `${lookup(id).name} (${team.playerIds.map((playerId) => playerById(playerId).name).join(', ')})`
  }
}

/** Everything inside shows the teams of one game wherever it would show players. */
export function TeamScope({ teams, children }: { teams: Team[] | null; children: ReactNode }) {
  const app = useApp()
  const value = useMemo(() => ({ ...app, playerById: lookupWithTeams(app.playerById, teams), teams }), [app, teams])
  return <AppContext value={value}>{children}</AppContext>
}
