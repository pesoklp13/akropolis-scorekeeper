import { CATEGORIES } from '../domain/categories'
import { byNewest } from '../domain/games'
import { roundName } from '../domain/points'
import { sideOf, teamName } from '../domain/teams'
import { countOf, inputOf, PEARL_NAMES, scoreRivers } from '../domain/rivers'
import { scoreGaudi, TRACKS, TRACK_NAMES, GROUP_NAMES } from '../domain/gaudi'
import { betsOf, betSummary, hotMoney } from '../domain/hot'
import {
  CATEGORY_IDS,
  RACE_COUNT,
  type AppData,
  type BereGame,
  type CompletedGame,
  type GaudiGame,
  PEARLS,
  type RiversGame,
  type HotGame,
  type Player,
  type PointsGame,
  type WinnerGame,
} from '../domain/types'
import { parseData, SchemaError } from './schema'
import { t } from '../i18n'

/** Kept from the app's first name, so older backups can still be imported. */
const APP_ID = 'akropolis-scorekeeper'

export const exportJson = (data: AppData, now: string): string =>
  JSON.stringify({ app: APP_ID, exportedAt: now, ...data }, null, 2)

export type ImportResult = { ok: true; data: AppData } | { ok: false; error: string }

/** Refuses the whole file if any record is invalid, so an import never applies halfway. */
export function readBackup(text: string): ImportResult {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    return { ok: false, error: t('This file is not valid JSON.') }
  }
  if ((raw as { app?: unknown } | null)?.app !== APP_ID) {
    return { ok: false, error: t('This file is not a Game Scorecards backup.') }
  }
  try {
    const { data, problems } = parseData(raw)
    if (problems.length === 0) return { ok: true, data }
    const more = problems.length > 1 ? ' ' + t('{n} more problems were found.', { n: problems.length - 1 }) : ''
    return { ok: false, error: problems[0] + more }
  } catch (error) {
    if (error instanceof SchemaError) return { ok: false, error: error.message }
    throw error
  }
}

function mergeById<T extends { id: string; updatedAt: string }>(current: T[], incoming: T[]) {
  const merged = new Map(current.map((item) => [item.id, item]))
  let added = 0
  let updated = 0
  for (const item of incoming) {
    const existing = merged.get(item.id)
    if (!existing) added += 1
    else if (Date.parse(item.updatedAt) > Date.parse(existing.updatedAt)) updated += 1
    else continue
    merged.set(item.id, item)
  }
  return { items: [...merged.values()], added, updated }
}

/** Records are matched by id and the most recently edited one wins, so re-importing is harmless. */
export function mergeData(current: AppData, incoming: AppData) {
  const players = mergeById(current.players, incoming.players)
  const groups = mergeById(current.groups, incoming.groups)
  const games = mergeById(current.games, incoming.games)
  const draft = current.draft ?? incoming.draft
  const bereGames = mergeById(current.bereGames, incoming.bereGames)
  const bereDraft = current.bereDraft ?? incoming.bereDraft
  const hotGames = mergeById(current.hotGames, incoming.hotGames)
  const hotDraft = current.hotDraft ?? incoming.hotDraft
  const gaudiGames = mergeById(current.gaudiGames, incoming.gaudiGames)
  const riversGames = mergeById(current.riversGames, incoming.riversGames)
  const gaudiDraft = current.gaudiDraft ?? incoming.gaudiDraft
  const riversDraft = current.riversDraft ?? incoming.riversDraft
  const pointsGames = mergeById(current.pointsGames, incoming.pointsGames)
  const pointsDraft = current.pointsDraft ?? incoming.pointsDraft
  const winnerGames = mergeById(current.winnerGames, incoming.winnerGames)
  const winnerDraft = current.winnerDraft ?? incoming.winnerDraft
  const sets = mergeById(current.sets, incoming.sets)
  const library = mergeById(current.library, incoming.library)
  const kinds = [games, bereGames, hotGames, gaudiGames, riversGames, pointsGames, winnerGames]
  const data: AppData = {
    ...current,
    players: players.items,
    groups: groups.items,
    games: games.items,
    draft: draft && games.items.some((g) => g.id === draft.id) ? null : draft,
    bereGames: bereGames.items,
    bereDraft: bereDraft && bereGames.items.some((g) => g.id === bereDraft.id) ? null : bereDraft,
    hotGames: hotGames.items,
    hotDraft: hotDraft && hotGames.items.some((g) => g.id === hotDraft.id) ? null : hotDraft,
    gaudiGames: gaudiGames.items,
    riversGames: riversGames.items,
    gaudiDraft: gaudiDraft && gaudiGames.items.some((g) => g.id === gaudiDraft.id) ? null : gaudiDraft,
    riversDraft: riversDraft && riversGames.items.some((g) => g.id === riversDraft.id) ? null : riversDraft,
    pointsGames: pointsGames.items,
    pointsDraft: pointsDraft && pointsGames.items.some((g) => g.id === pointsDraft.id) ? null : pointsDraft,
    sets: sets.items,
    library: library.items,
    favorites: [...new Set([...current.favorites, ...incoming.favorites])],
    preferences: { ...current.preferences, favoriteGroupId: current.preferences.favoriteGroupId ?? incoming.preferences.favoriteGroupId },
    winnerGames: winnerGames.items,
    winnerDraft: winnerDraft && winnerGames.items.some((g) => g.id === winnerDraft.id) ? null : winnerDraft,
  }
  return {
    data,
    addedPlayers: players.added,
    addedGames: kinds.reduce((sum, kind) => sum + kind.added, 0),
    updated: kinds.reduce((sum, kind) => sum + kind.updated, players.updated + groups.added + groups.updated + sets.added + sets.updated + library.added + library.updated),
  }
}

function csvCell(value: string | number): string {
  if (typeof value === 'number') return String(value)
  // Stop spreadsheets from running player names or notes as formulas.
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value
  return /[",\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe
}

const toCsv = (rows: (string | number)[][]): string =>
  rows.map((row) => row.map(csvCell).join(',')).join('\r\n') + '\r\n'

/** One row per player per game, newest game first. */
export function exportCsv(games: readonly CompletedGame[], players: readonly Player[]): string {
  const names = new Map(players.map((p) => [p.id, p.name]))
  const header = [
    t('Game ID'), t('Date'), t('Players'), t('Player'), t('Rank'), t('Winner'),
    ...CATEGORY_IDS.flatMap((id) => {
      const { name } = CATEGORIES[id]
      return [t('{name} stars', { name }), t('{name} value', { name }), t('{name} points', { name })]
    }),
    t('Stones'), t('Total'), t('Notes'),
  ]
  const rows = [...games].sort(byNewest).flatMap((game) =>
    game.results.map((r) => [
      game.id, game.completedAt, game.playerIds.length, names.get(r.playerId) ?? '', r.rank,
      game.winnerIds.includes(r.playerId) ? t('yes') : t('no'),
      ...CATEGORY_IDS.flatMap((id) => {
        const { stars, value } = game.inputs[r.playerId].categories[id]
        return [stars ?? 0, value ?? 0, r.categories[id]]
      }),
      r.stones, r.total, game.notes,
    ]),
  )
  return toCsv([header, ...rows])
}

/** One row per player per game, newest game first, with a column for every round. */
export function exportBereCsv(games: readonly BereGame[], players: readonly Player[]): string {
  const names = new Map(players.map((p) => [p.id, p.name]))
  const roundCount = Math.max(0, ...games.map((g) => g.rounds.length))
  const columns = Array.from({ length: roundCount }, (_, index) => index)
  const header = [
    t('Game ID'), t('Date'), t('Players'), t('Ends at'), t('Player'), t('Rank'), t('Winner'), t('Total'),
    ...columns.map((index) => t('Round {n}', { n: index + 1 })),
  ]
  const rows = [...games].sort(byNewest).flatMap((game) =>
    game.results.map((r) => [
      game.id, game.completedAt, game.playerIds.length, game.limit, names.get(r.playerId) ?? '',
      r.rank, game.winnerIds.includes(r.playerId) ? t('yes') : t('no'), r.total,
      ...columns.map((index) => game.rounds[index]?.[r.playerId] ?? ''),
    ]),
  )
  return toCsv([header, ...rows])
}

/** One row per player per game, newest game first, with the bets and the change in money of every race. */
export function exportHotCsv(games: readonly HotGame[], players: readonly Player[]): string {
  const names = new Map(players.map((p) => [p.id, p.name]))
  const races = Array.from({ length: RACE_COUNT }, (_, index) => index)
  const header = [
    t('Game ID'), t('Date'), t('Players'), t('Betting'), t('Player'), t('Rank'), t('Winner'), t('Total'),
    ...races.flatMap((index) => [t('Race {n} bets', { n: index + 1 }), t('Race {n} money', { n: index + 1 })]),
  ]
  const rows = [...games].sort(byNewest).flatMap((game) =>
    game.results.map((r) => {
      const { changes } = hotMoney(game.mode, game.races, r.playerId)
      return [
        game.id, game.completedAt, game.playerIds.length, game.mode === 'tickets' ? t('tickets') : t('pots'), names.get(r.playerId) ?? '',
        r.rank, game.winnerIds.includes(r.playerId) ? t('yes') : t('no'), r.total,
        ...races.flatMap((index) => [betSummary(betsOf(game.races[index], r.playerId)), changes[index]]),
      ]
    }),
  )
  return toCsv([header, ...rows])
}

/** One row per player per game, newest game first. The groups are sorted by size. */
export function exportGaudiCsv(games: readonly GaudiGame[], players: readonly Player[]): string {
  const names = new Map(players.map((p) => [p.id, p.name]))
  const header = [
    t('Game ID'), t('Date'), t('Players'), t('Rules'), t('Player'), t('Rank'), t('Winner'), t('Total'),
    ...TRACKS.map((track) => TRACK_NAMES[track]), ...GROUP_NAMES,
  ]
  const rows = [...games].sort(byNewest).flatMap((game) =>
    game.results.map((r) => {
      const { tracks, groups } = scoreGaudi(game.inputs[r.playerId], game.expert)
      return [
        game.id, game.completedAt, game.playerIds.length, game.expert ? t('expert') : t('casual'), names.get(r.playerId) ?? '',
        r.rank, game.winnerIds.includes(r.playerId) ? t('yes') : t('no'), r.total,
        ...TRACKS.map((track) => tracks[track].value), ...groups.map((g) => g.value),
      ]
    }),
  )
  return toCsv([header, ...rows])
}

/** One row per player per game, newest game first. */
export function exportRiversCsv(games: readonly RiversGame[], players: readonly Player[]): string {
  const names = new Map(players.map((p) => [p.id, p.name]))
  const header = [
    t('Game ID'), t('Date'), t('Players'), t('Player'), t('Rank'), t('Winner'), t('Total'), t('Pearls'), t('Villager rewards'), t('Goal cards'),
    t('Villagers'), t('Full villagers'), ...PEARLS.map((color) => t('{color} pearls', { color: PEARL_NAMES[color] })), t('Unused fairies'), t('Camp cards'),
  ]
  const rows = [...games].sort(byNewest).flatMap((game) =>
    game.results.map((r) => {
      const score = scoreRivers(r.playerId, game)
      const input = inputOf(game.tribes, r.playerId)
      return [
        game.id, game.completedAt, game.playerIds.length, names.get(r.playerId) ?? '',
        r.rank, game.winnerIds.includes(r.playerId) ? t('yes') : t('no'), r.total, score.pearls, score.rewards, score.goals,
        input.villagers.length, countOf(input, 'full'),
        ...PEARLS.map((color) => countOf(input, color)), countOf(input, 'fairies'), countOf(input, 'camps'),
      ]
    }),
  )
  return toCsv([header, ...rows])
}

/** The name of a player's team, or empty when everyone played alone. */
const teamCell = ({ teams }: PointsGame | WinnerGame, playerId: string) =>
  teams ? teamName(teams, teams.findIndex((team) => team.playerIds.includes(playerId))) : ''

/** One row per player per game, newest game first, with a column for every round or part of the score. */
export function exportPointsCsv(games: readonly PointsGame[], players: readonly Player[]): string {
  const names = new Map(players.map((p) => [p.id, p.name]))
  const columns = Array.from({ length: Math.max(0, ...games.map((g) => g.rounds.length)) }, (_, index) => index)
  const header = [
    t('Game ID'), t('Date'), t('Game'), t('Players'), t('Wins with'), t('Ends at'), t('Player'), t('Rank'), t('Winner'), t('Total'),
    ...columns.map((index) => t('Round {n}', { n: index + 1 })), t('Parts'), t('Team'),
  ]
  const rows = [...games].sort(byNewest).flatMap((game) =>
    game.results.map((r) => [
      game.id, game.completedAt, game.title, game.playerIds.length, game.best === 'high' ? t('highest') : t('lowest'),
      game.limit ?? '', names.get(r.playerId) ?? '', r.rank, game.winnerIds.includes(r.playerId) ? t('yes') : t('no'),
      r.total, ...columns.map((index) => game.rounds[index]?.[sideOf(game, r.playerId)] ?? ''),
      game.parts?.map((_, index) => roundName(game.parts, index)).join('; ') ?? '', teamCell(game, r.playerId),
    ]),
  )
  return toCsv([header, ...rows])
}

/** One row per player per game, newest game first. */
export function exportWinnerCsv(games: readonly WinnerGame[], players: readonly Player[]): string {
  const names = new Map(players.map((p) => [p.id, p.name]))
  const rows = [...games].sort(byNewest).flatMap((game) =>
    game.results.map((r) => [
      game.id, game.completedAt, game.title, game.playerIds.length, names.get(r.playerId) ?? '',
      game.winnerIds.includes(r.playerId) ? t('yes') : t('no'), teamCell(game, r.playerId),
    ]),
  )
  return toCsv([[t('Game ID'), t('Date'), t('Game'), t('Players'), t('Player'), t('Winner'), t('Team')], ...rows])
}
