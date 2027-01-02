import { t } from '../i18n'
import { plural } from './format'
import { allGames } from './kinds'
import { normalize } from './library'
import type { AppData, Player, PlayerGroup } from './types'

/** What a list of players can be narrowed down to, besides a group. Neither can be the id of a group. */
export const EVERYONE = ''
export const FAVORITES = '*'

/** White text reads well on all of these. */
export const GROUP_COLORS = [
  { get name() { return t('Pink') }, value: '#a82059' },
  { get name() { return t('Blue') }, value: '#1f5fb4' },
  { get name() { return t('Green') }, value: '#1a6e47' },
  { get name() { return t('Brown') }, value: '#935500' },
  { get name() { return t('Teal') }, value: '#0a6b78' },
  { get name() { return t('Red') }, value: '#b03a1c' },
  { get name() { return t('Gray') }, value: '#4a5a78' },
]

export const nextGroupColor = (groups: readonly PlayerGroup[]): string => {
  const used = new Set(groups.map((g) => g.color))
  return (GROUP_COLORS.find((c) => !used.has(c.value)) ?? GROUP_COLORS[groups.length % GROUP_COLORS.length]).value
}

/** Players who were not removed, A to Z. */
export const activePlayers = (players: readonly Player[]): Player[] =>
  players.filter((p) => !p.archived).sort((a, b) => a.name.localeCompare(b.name))

export const findPlayers = (players: readonly Player[], query: string): Player[] => {
  const wanted = normalize(query)
  return players.filter((p) => normalize(p.name).includes(wanted))
}

/** A group, the favorites or everyone: all are shown the same way. */
export interface GroupView {
  id: string
  name: string
  color: string
  members: Player[]
}

type GroupData = Pick<AppData, 'players' | 'groups'>

/** Everything to choose from. The favorites are only there once somebody is one. */
export function viewsOf({ players, groups }: GroupData): GroupView[] {
  const active = activePlayers(players)
  const favorites = active.filter((p) => p.favorite)
  return [
    { id: EVERYONE, name: t('Everyone'), color: 'var(--set)', members: active },
    ...(favorites.length > 0 ? [{ id: FAVORITES, name: t('Favorites|players'), color: 'var(--bere)', members: favorites }] : []),
    ...groups.map(({ id, name, color, playerIds }) => ({ id, name, color, members: active.filter((p) => playerIds.includes(p.id)) })),
  ]
}

/** Everyone, when the group is gone. */
export function viewOf(data: GroupData, id: string): GroupView {
  const views = viewsOf(data)
  return views.find((view) => view.id === id) ?? views[0]
}

/** The smallest group that all of these players are in, or everyone. */
export const groupFor = (playerIds: readonly string[], groups: readonly PlayerGroup[]): string =>
  playerIds.length === 0
    ? EVERYONE
    : (groups
        .filter((g) => playerIds.every((id) => g.playerIds.includes(id)))
        .sort((a, b) => a.playerIds.length - b.playerIds.length)[0]?.id ?? EVERYONE)

/** What a new game opens on: the favorite group, or else the one that last played it. */
export const firstView = ({ groups, preferences }: Pick<AppData, 'groups' | 'preferences'>, lastPlayerIds: readonly string[]): string =>
  groups.find((g) => g.id === preferences.favoriteGroupId)?.id ?? groupFor(lastPlayerIds, groups)

export const groupIdsOf = (playerId: string, groups: readonly PlayerGroup[]): string[] =>
  groups.filter((g) => g.playerIds.includes(playerId)).map((g) => g.id)

/** How much a player played, and the groups they are in. */
export function aboutPlayer(data: AppData, id: string): string {
  const names = data.groups.filter((g) => g.playerIds.includes(id)).map((g) => g.name)
  const games = plural(allGames(data).filter((g) => g.playerIds.includes(id)).length, 'game')
  return [games, ...(names.length > 2 ? [plural(names.length, 'group')] : names)].join(', ')
}

/** Returns a message when the group can't be saved, otherwise `null`. */
export function groupNameProblem(name: string, groups: readonly PlayerGroup[], ownId: string | null): string | null {
  if (!name.trim()) return t('Enter a name.')
  const clash = groups.find((g) => g.id !== ownId && normalize(g.name) === normalize(name))
  return clash ? t('There is already a group called {name}.', { name: clash.name }) : null
}
