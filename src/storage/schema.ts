import { buildBereGame } from '../domain/bere'
import { buildGame } from '../domain/games'
import { buildHotGame, isHotOver, isLastRace, isRaceComplete, slotsFor } from '../domain/hot'
import { GAME_KINDS } from '../domain/kinds'
import { isLibraryKey, titleKey } from '../domain/library'
import { buildGaudiGame } from '../domain/gaudi'
import { buildRiversGame, findCard, fits, maxMushrooms, MAX_VILLAGERS, OTHER_CARD } from '../domain/rivers'
import { buildPointsGame } from '../domain/points'
import { sideOf, sidesOf } from '../domain/teams'
import { buildWinnerGame } from '../domain/winner'
import {
  CATEGORY_IDS,
  LIBRARY_COUNTS,
  MAX_LIBRARY,
  MAX_ANY_PLAYERS,
  MAX_BERE_PLAYERS,
  MAX_BERE_ROUNDS,
  MAX_ENTRY,
  MAX_HOT_PLAYERS,
  MASCOTS,
  MAX_LEVELS,
  MAX_NAME_LENGTH,
  MAX_NOTES_LENGTH,
  MAX_PLAYERS,
  MAX_PART_LENGTH,
  MAX_PARTS,
  MAX_POINTS,
  MAX_TEAMS,
  MAX_TICKET_PLAYERS,
  MAX_TITLE_LENGTH,
  MIN_PLAYERS,
  MIN_TEAMS,
  PEARLS,
  RACE_COUNT,
  type AppData,
  type BereDraft,
  type BereGame,
  type BereRound,
  type CategoryId,
  type CategoryInput,
  type CompletedGame,
  type GameDraft,
  type GameInputs,
  type GameSet,
  type HotBet,
  type HotBets,
  type HotDraft,
  type GaudiDraft,
  type GaudiGame,
  type GaudiInput,
  type HotGame,
  type HotMode,
  type HotRace,
  type LibraryEntry,
  type LibraryTop,
  type Mascot,
  type Player,
  type PlayerGroup,
  type PlayerInputs,
  type PointsDraft,
  type PointsGame,
  type Preferences,
  type RiversDraft,
  type RiversGame,
  type RiversGoals,
  type RiversInput,
  type Team,
  type Villager,
  type WinnerDraft,
  type WinnerGame,
} from '../domain/types'
import { heightWeightedValue } from '../domain/scoring'
import { upgradeRivers } from './riversV9'
import { t, type Key } from '../i18n'

export const SCHEMA_VERSION = 14

type Json = Record<string, unknown>
export type Migrations = Record<number, (data: Json) => Json>

/**
 * `MIGRATIONS[n]` upgrades version n to n + 1. When the stored shape changes, raise
 * SCHEMA_VERSION and add the step here. Backups go through the same path on import.
 */
export const MIGRATIONS: Migrations = {
  // 2 added 6 bere.
  1: (data) => ({
    ...data,
    bereGames: [],
    bereDraft: null,
    preferences: isObject(data.preferences)
      ? { ...data.preferences, lastBerePlayerIds: [], lastGame: 'akropolis' }
      : data.preferences,
  }),
  // 3 added Hot Streak.
  2: (data) => ({
    ...data,
    hotGames: [],
    hotDraft: null,
    preferences: isObject(data.preferences) ? { ...data.preferences, lastHotPlayerIds: [] } : data.preferences,
  }),
  // 4 added the points and winner scorecards for any game.
  3: (data) => ({
    ...data,
    pointsGames: [],
    pointsDraft: null,
    winnerGames: [],
    winnerDraft: null,
    preferences: isObject(data.preferences)
      ? { ...data.preferences, lastPointsPlayerIds: [], lastWinnerPlayerIds: [] }
      : data.preferences,
  }),
  // 5 added sets of games.
  4: (data) => {
    const alone = (x: unknown) => (isObject(x) ? { ...x, setId: null } : x)
    const allAlone = (x: unknown) => (Array.isArray(x) ? x.map(alone) : x)
    return {
      ...data,
      sets: [],
      pointsGames: allAlone(data.pointsGames),
      pointsDraft: alone(data.pointsDraft),
      winnerGames: allAlone(data.winnerGames),
      winnerDraft: alone(data.winnerDraft),
    }
  },
  // 6 added named parts of the score.
  5: (data) => {
    const inRounds = (x: unknown) => (isObject(x) ? { ...x, parts: null } : x)
    return {
      ...data,
      pointsGames: Array.isArray(data.pointsGames) ? data.pointsGames.map(inRounds) : data.pointsGames,
      pointsDraft: inRounds(data.pointsDraft),
    }
  },
  // 7 added Gaudi.
  6: (data) => ({
    ...data,
    gaudiGames: [],
    gaudiDraft: null,
    preferences: isObject(data.preferences) ? { ...data.preferences, lastGaudiPlayerIds: [] } : data.preferences,
  }),
  // 8 added teams.
  7: (data) => {
    const alone = (x: unknown) => (isObject(x) ? { ...x, teams: null } : x)
    const allAlone = (x: unknown) => (Array.isArray(x) ? x.map(alone) : x)
    return {
      ...data,
      pointsGames: allAlone(data.pointsGames),
      pointsDraft: alone(data.pointsDraft),
      winnerGames: allAlone(data.winnerGames),
      winnerDraft: alone(data.winnerDraft),
    }
  },
  // 9 added 12 Rivers.
  8: (data) => ({
    ...data,
    riversGames: [],
    riversDraft: null,
    preferences: isObject(data.preferences) ? { ...data.preferences, lastRiversPlayerIds: [] } : data.preferences,
  }),
  // 10 knows the villager tiles of 12 Rivers, and who won which goal card.
  9: (data) => ({
    ...data,
    riversGames: Array.isArray(data.riversGames) ? data.riversGames.map(upgradeRivers) : data.riversGames,
    riversDraft: isObject(data.riversDraft) ? upgradeRivers(data.riversDraft) : data.riversDraft,
  }),
  // 11 added the library.
  10: (data) => ({
    ...data,
    library: [],
    favorites: [],
    preferences: isObject(data.preferences) ? { ...data.preferences, top: DEFAULT_TOP } : data.preferences,
  }),
  // 12 added the choice of a language.
  11: (data) => ({
    ...data,
    preferences: isObject(data.preferences) ? { ...data.preferences, language: null } : data.preferences,
  }),
  // 13 counts the Mushroom fairies used on a 12 Rivers villager, instead of one at most.
  12: (data) => ({
    ...data,
    riversGames: Array.isArray(data.riversGames) ? data.riversGames.map(countMushrooms) : data.riversGames,
    riversDraft: countMushrooms(data.riversDraft),
  }),
  // 14 added favorite players and groups of players.
  13: (data) => ({
    ...data,
    players: Array.isArray(data.players) ? data.players.map((x) => (isObject(x) ? { ...x, favorite: false } : x)) : data.players,
    groups: [],
  }),
}

/** Anything damaged is left as it is, for the parser to report. */
function countMushrooms(game: unknown): unknown {
  if (!isObject(game) || !isObject(game.tribes)) return game
  const villager = (x: unknown) => {
    if (!isObject(x) || typeof x.mushroom !== 'boolean') return x
    const { mushroom, ...rest } = x
    return { ...rest, mushrooms: mushroom ? 1 : 0 }
  }
  const tribe = (x: unknown) => (isObject(x) && Array.isArray(x.villagers) ? { ...x, villagers: x.villagers.map(villager) } : x)
  return { ...game, tribes: Object.fromEntries(Object.entries(game.tribes).map(([id, x]) => [id, tribe(x)])) }
}

export class SchemaError extends Error {}
/** The data was written by a newer release and must not be overwritten. */
export class NewerSchemaError extends SchemaError {}

export function migrate(raw: unknown, migrations = MIGRATIONS, target = SCHEMA_VERSION): Json {
  if (!isObject(raw)) throw new SchemaError(t('The data is not in the expected format.'))
  let version = raw.schemaVersion
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 1) {
    throw new SchemaError(t('The data has no valid schema version.'))
  }
  if (version > target) {
    throw new NewerSchemaError(t('The data comes from a newer version of this app.'))
  }
  let data = raw
  while (version < target) {
    const step = migrations[version]
    if (!step) throw new SchemaError(t('Data version {version} can\'t be upgraded.', { version }))
    data = step(data)
    version += 1
  }
  return { ...data, schemaVersion: target }
}

const DEFAULT_TOP: LibraryTop = { show: 'both', first: 'favorites', count: 8 }

export const emptyData = (): AppData => ({
  schemaVersion: SCHEMA_VERSION,
  players: [],
  groups: [],
  games: [],
  draft: null,
  bereGames: [],
  bereDraft: null,
  hotGames: [],
  hotDraft: null,
  gaudiGames: [],
  gaudiDraft: null,
  riversGames: [],
  riversDraft: null,
  pointsGames: [],
  pointsDraft: null,
  winnerGames: [],
  winnerDraft: null,
  sets: [],
  library: [],
  favorites: [],
  preferences: {
    theme: 'system',
    language: null,
    lastPlayerIds: [],
    lastBerePlayerIds: [],
    lastHotPlayerIds: [],
    lastGaudiPlayerIds: [],
    lastRiversPlayerIds: [],
    lastPointsPlayerIds: [],
    lastWinnerPlayerIds: [],
    lastGame: 'akropolis',
    favoriteGroupId: null,
    top: DEFAULT_TOP,
  },
})

const isObject = (x: unknown): x is Json => typeof x === 'object' && x !== null && !Array.isArray(x)
const isId = (x: unknown): x is string => typeof x === 'string' && /^[a-z0-9][\w-]{0,63}$/i.test(x)
const isDate = (x: unknown): x is string => typeof x === 'string' && !Number.isNaN(Date.parse(x))
const isCount = (x: unknown): x is number =>
  typeof x === 'number' && Number.isInteger(x) && x >= 0 && x <= MAX_ENTRY
const isEntry = (x: unknown): x is number | null => x === null || isCount(x)

function parsePlayer(x: unknown): Player | null {
  if (!isObject(x) || !isId(x.id) || typeof x.name !== 'string') return null
  const name = x.name.trim()
  if (!name || name.length > MAX_NAME_LENGTH) return null
  if (typeof x.color !== 'string' || !/^#[0-9a-f]{6}$/i.test(x.color)) return null
  if (x.symbol !== null && (typeof x.symbol !== 'string' || x.symbol.length > 2)) return null
  if (typeof x.favorite !== 'boolean') return null
  if (typeof x.archived !== 'boolean' || !isDate(x.createdAt) || !isDate(x.updatedAt)) return null
  return {
    id: x.id,
    name,
    color: x.color,
    symbol: x.symbol,
    favorite: x.favorite,
    archived: x.archived,
    createdAt: x.createdAt,
    updatedAt: x.updatedAt,
  }
}

/** Players that are not there are left out, rather than losing the group. */
function parseGroup(x: unknown, known: ReadonlySet<string>): PlayerGroup | null {
  if (!isObject(x) || !isId(x.id) || typeof x.name !== 'string' || !Array.isArray(x.playerIds)) return null
  const name = x.name.trim()
  if (!name || name.length > MAX_NAME_LENGTH) return null
  if (typeof x.color !== 'string' || !/^#[0-9a-f]{6}$/i.test(x.color)) return null
  if (!isDate(x.createdAt) || !isDate(x.updatedAt)) return null
  const playerIds = [...new Set(x.playerIds)].filter((id): id is string => isId(id) && known.has(id))
  return { id: x.id, name, color: x.color, playerIds, createdAt: x.createdAt, updatedAt: x.updatedAt }
}

function parseCategory(x: unknown): CategoryInput | null {
  if (!isObject(x) || !isEntry(x.stars) || !isEntry(x.value)) return null
  if (x.levels === null) return { stars: x.stars, value: x.value, levels: null }
  if (!Array.isArray(x.levels) || x.levels.length > MAX_LEVELS || !x.levels.every(isCount)) {
    return null
  }
  if (heightWeightedValue(x.levels) !== (x.value ?? 0)) return null
  return { stars: x.stars, value: x.value, levels: [...x.levels] }
}

function parsePlayerInputs(x: unknown): PlayerInputs | null {
  if (!isObject(x) || !isObject(x.categories) || !isEntry(x.stones)) return null
  const categories = {} as Record<CategoryId, CategoryInput>
  for (const id of CATEGORY_IDS) {
    const category = parseCategory(x.categories[id])
    if (!category) return null
    categories[id] = category
  }
  return { categories, stones: x.stones }
}

function parsePlayerIds(x: unknown, known: ReadonlySet<string>, max = MAX_PLAYERS): string[] | null {
  if (!Array.isArray(x) || x.length < MIN_PLAYERS || x.length > max) return null
  if (new Set(x).size !== x.length || !x.every((id) => isId(id) && known.has(id))) return null
  return [...x]
}

function parseInputs(x: unknown, required: readonly string[]): GameInputs | null {
  if (!isObject(x) || !required.every((id) => Object.hasOwn(x, id))) return null
  const entries: [string, PlayerInputs][] = []
  for (const [id, value] of Object.entries(x)) {
    const inputs = parsePlayerInputs(value)
    if (!inputs || !isId(id)) return null
    entries.push([id, inputs])
  }
  return Object.fromEntries(entries)
}

const parseNotes = (x: unknown): string | null =>
  typeof x === 'string' && x.length <= MAX_NOTES_LENGTH ? x : null

/** Scores and rankings are recalculated from the inputs, never trusted as stored. */
function parseGame(x: unknown, known: ReadonlySet<string>): CompletedGame | null {
  if (!isObject(x) || !isId(x.id) || !isDate(x.completedAt) || !isDate(x.updatedAt)) return null
  const playerIds = parsePlayerIds(x.playerIds, known)
  const notes = parseNotes(x.notes)
  if (!playerIds || notes === null) return null
  const inputs = parseInputs(x.inputs, playerIds)
  if (!inputs) return null
  return buildGame(
    { id: x.id, completedAt: x.completedAt, updatedAt: x.updatedAt, playerIds, notes },
    inputs,
  )
}

function parseDraft(x: unknown, known: ReadonlySet<string>): GameDraft | null {
  if (!isObject(x) || !isId(x.id) || !isDate(x.startedAt)) return null
  const playerIds = parsePlayerIds(x.playerIds, known)
  const notes = parseNotes(x.notes)
  if (!playerIds || notes === null) return null
  const inputs = parseInputs(x.inputs, playerIds)
  if (!inputs || !isCount(x.step) || x.step > 7) return null
  return { id: x.id, startedAt: x.startedAt, playerIds, inputs, step: x.step, notes }
}

/** Fails when a required player has no points. Others may have left during the game. */
function parseRound(x: unknown, required: readonly string[], isValue = isEntry): BereRound | null {
  if (!isObject(x) || !required.every((id) => Object.hasOwn(x, id) && x[id] !== null)) return null
  const entries: [string, number | null][] = []
  for (const [id, points] of Object.entries(x)) {
    if (!isId(id) || !isValue(points)) return null
    entries.push([id, points])
  }
  return Object.fromEntries(entries)
}

function parseBereCore(x: Json, known: ReadonlySet<string>) {
  const playerIds = parsePlayerIds(x.playerIds, known, MAX_BERE_PLAYERS)
  if (!playerIds || !isCount(x.limit) || x.limit < 1) return null
  if (!Array.isArray(x.rounds) || x.rounds.length > MAX_BERE_ROUNDS) return null
  const rounds = x.rounds.map((round) => parseRound(round, playerIds))
  if (!rounds.every((round) => round !== null)) return null
  return { playerIds, limit: x.limit, rounds }
}

function parseBereGame(x: unknown, known: ReadonlySet<string>): BereGame | null {
  if (!isObject(x) || !isId(x.id) || !isDate(x.completedAt) || !isDate(x.updatedAt)) return null
  const core = parseBereCore(x, known)
  if (!core || core.rounds.length === 0) return null
  const { rounds, ...rest } = core
  return buildBereGame(
    { id: x.id, completedAt: x.completedAt, updatedAt: x.updatedAt, ...rest },
    rounds,
  )
}

function parseBereDraft(x: unknown, known: ReadonlySet<string>): BereDraft | null {
  if (!isObject(x) || !isId(x.id) || !isDate(x.startedAt)) return null
  const core = parseBereCore(x, known)
  const entry = core && parseRound(x.entry, [])
  if (!core || !entry) return null
  return { id: x.id, startedAt: x.startedAt, ...core, entry }
}

const isMascot = (x: unknown): x is Mascot => MASCOTS.includes(x as Mascot)
const isSide = (x: unknown): x is 'yes' | 'no' => x === 'yes' || x === 'no'

function parseHotBets(x: unknown, mode: HotMode, slots: number): HotBets | null {
  if (!isObject(x) || !Array.isArray(x.picks) || !Array.isArray(x.paid)) return null
  if (x.picks.length !== slots || x.paid.length !== slots || !x.paid.every(isEntry)) return null
  // Without tickets, everyone picks one mascot and then a side.
  const isBet = (bet: unknown, slot: number): bet is HotBet | null =>
    bet === null || (mode === 'tickets' ? isMascot(bet) || isSide(bet) : slot === 0 ? isMascot(bet) : isSide(bet))
  if (!x.picks.every(isBet)) return null
  if (x.double !== null && (!isCount(x.double) || x.double >= slots)) return null
  return { picks: x.picks, double: x.double, paid: x.paid }
}

function parseHotRace(x: unknown, mode: HotMode, last: boolean): HotRace | null {
  if (!isObject(x) || !isObject(x.bets) || !Array.isArray(x.order)) return null
  const { slots, order, side } = x
  if (slots !== 2 && slots !== slotsFor(mode, MIN_PLAYERS)) return null
  if (!order.every(isMascot) || new Set(order).size !== order.length || order.length >= MASCOTS.length) return null
  if (side !== null && !isSide(side)) return null
  const bets: [string, HotBets][] = []
  for (const [id, value] of Object.entries(x.bets)) {
    const parsed = parseHotBets(value, mode, slots)
    if (!isId(id) || !parsed || (parsed.double !== null && !last)) return null
    bets.push([id, parsed])
  }
  return { slots, bets: Object.fromEntries(bets), order, side }
}

function parseHotCore(x: Json, known: ReadonlySet<string>) {
  if (x.mode !== 'tickets' && x.mode !== 'pots') return null
  const mode: HotMode = x.mode
  const playerIds = parsePlayerIds(x.playerIds, known, mode === 'tickets' ? MAX_TICKET_PLAYERS : MAX_HOT_PLAYERS)
  if (!playerIds || !Array.isArray(x.races) || x.races.length > RACE_COUNT) return null
  const races = x.races.map((race, index) => parseHotRace(race, mode, isLastRace(index)))
  if (!races.every((race, index) => race !== null && isRaceComplete(race, index))) return null
  return { playerIds, mode, races: races as HotRace[] }
}

function parseHotGame(x: unknown, known: ReadonlySet<string>): HotGame | null {
  if (!isObject(x) || !isId(x.id) || !isDate(x.completedAt) || !isDate(x.updatedAt)) return null
  const core = parseHotCore(x, known)
  if (!core || !isHotOver(core)) return null
  const { races, ...rest } = core
  return buildHotGame({ id: x.id, completedAt: x.completedAt, updatedAt: x.updatedAt, ...rest }, races)
}

function parseHotDraft(x: unknown, known: ReadonlySet<string>): HotDraft | null {
  if (!isObject(x) || !isId(x.id) || !isDate(x.startedAt)) return null
  const core = parseHotCore(x, known)
  const entry = core && parseHotRace(x.entry, core.mode, true)
  if (!core || !entry || entry.slots !== slotsFor(core.mode, core.playerIds.length)) return null
  return { id: x.id, startedAt: x.startedAt, ...core, entry }
}

function parseGaudiInput(x: unknown): GaudiInput | null {
  if (!isObject(x) || !isObject(x.tracks) || !Array.isArray(x.groups)) return null
  const { nature, catalonia, religion } = x.tracks
  if (!isEntry(nature) || !isEntry(catalonia) || !isEntry(religion)) return null
  if (x.groups.length !== 3 || !x.groups.every(isEntry)) return null
  return { tracks: { nature, catalonia, religion }, groups: x.groups }
}

/** Players without inputs are fine: they have not been entered yet. */
function parseGaudiCore(x: Json, known: ReadonlySet<string>) {
  const playerIds = parsePlayerIds(x.playerIds, known, MAX_PLAYERS)
  if (!playerIds || typeof x.expert !== 'boolean' || !isObject(x.inputs)) return null
  const inputs: [string, GaudiInput][] = []
  for (const [id, value] of Object.entries(x.inputs)) {
    const input = parseGaudiInput(value)
    if (!isId(id) || !input) return null
    inputs.push([id, input])
  }
  return { playerIds, expert: x.expert, inputs: Object.fromEntries(inputs) }
}

function parseGaudiGame(x: unknown, known: ReadonlySet<string>): GaudiGame | null {
  if (!isObject(x) || !isId(x.id) || !isDate(x.completedAt) || !isDate(x.updatedAt)) return null
  const core = parseGaudiCore(x, known)
  if (!core || !core.playerIds.every((id) => Object.hasOwn(core.inputs, id))) return null
  const { inputs, ...rest } = core
  return buildGaudiGame({ id: x.id, completedAt: x.completedAt, updatedAt: x.updatedAt, ...rest }, inputs)
}

function parseGaudiDraft(x: unknown, known: ReadonlySet<string>): GaudiDraft | null {
  if (!isObject(x) || !isId(x.id) || !isDate(x.startedAt)) return null
  const core = parseGaudiCore(x, known)
  return core && { id: x.id, startedAt: x.startedAt, ...core }
}

function parseVillager(x: unknown): Villager | null {
  if (!isObject(x) || !Array.isArray(x.pearls)) return null
  const card = findCard(x.card)
  const pearls = x.pearls.map((pearl) => PEARLS.find((p) => p === pearl))
  if (!card || !pearls.every((p) => p !== undefined) || !isEntry(x.mushrooms) || x.mushrooms === null || !isEntry(x.points)) return null
  const villager = { card: card.id, pearls, mushrooms: x.mushrooms, points: x.points }
  return x.mushrooms <= maxMushrooms(villager) && fits(villager) ? villager : null
}

function parseRiversInput(x: unknown): RiversInput | null {
  if (!isObject(x) || !Array.isArray(x.villagers) || x.villagers.length > MAX_VILLAGERS) return null
  const villagers = x.villagers.map(parseVillager)
  if (!villagers.every((v) => v !== null)) return null
  if (!isEntry(x.fairies) || !isEntry(x.camps)) return null
  return { villagers, fairies: x.fairies, camps: x.camps }
}

/** Players without villagers are fine: they have not been entered yet. */
function parseRiversCore(x: Json, known: ReadonlySet<string>) {
  const playerIds = parsePlayerIds(x.playerIds, known, MAX_PLAYERS)
  if (!playerIds || !isObject(x.tribes)) return null
  const tribes: [string, RiversInput][] = []
  for (const [id, value] of Object.entries(x.tribes)) {
    const input = parseRiversInput(value)
    if (!isId(id) || !input) return null
    tribes.push([id, input])
  }
  // Every tile is in the game once.
  const cards = playerIds.flatMap((id) => Object.fromEntries(tribes)[id]?.villagers.map((v) => v.card) ?? [])
  const tiles = cards.filter((card) => card !== OTHER_CARD.id)
  if (new Set(tiles).size !== tiles.length) return null
  const won = isObject(x.goals) ? x.goals : {}
  if (!PEARLS.every((color) => won[color] === null || isId(won[color]))) return null
  const goals = Object.fromEntries(PEARLS.map((color) => [color, won[color]])) as RiversGoals
  return { playerIds, tribes: Object.fromEntries(tribes), goals }
}

function parseRiversGame(x: unknown, known: ReadonlySet<string>): RiversGame | null {
  if (!isObject(x) || !isId(x.id) || !isDate(x.completedAt) || !isDate(x.updatedAt)) return null
  const core = parseRiversCore(x, known)
  if (!core || !core.playerIds.every((id) => Object.hasOwn(core.tribes, id))) return null
  const { tribes, ...rest } = core
  return buildRiversGame({ id: x.id, completedAt: x.completedAt, updatedAt: x.updatedAt, ...rest }, tribes)
}

function parseRiversDraft(x: unknown, known: ReadonlySet<string>): RiversDraft | null {
  if (!isObject(x) || !isId(x.id) || !isDate(x.startedAt)) return null
  const core = parseRiversCore(x, known)
  return core && { id: x.id, startedAt: x.startedAt, ...core }
}

/** Points can be negative in some games. */
const isPointsEntry = (x: unknown): x is number | null =>
  x === null || (typeof x === 'number' && Number.isInteger(x) && Math.abs(x) <= MAX_POINTS)

const isTitle = (x: unknown): x is string => typeof x === 'string' && x.length <= MAX_TITLE_LENGTH

const isParts = (x: unknown): x is string[] =>
  Array.isArray(x) &&
  x.length > 0 &&
  x.length <= MAX_PARTS &&
  x.every((part) => typeof part === 'string' && part.length <= MAX_PART_LENGTH)

function parseSet(x: unknown, known: ReadonlySet<string>): GameSet | null {
  if (!isObject(x) || !isId(x.id) || !isTitle(x.title) || !isDate(x.startedAt) || !isDate(x.updatedAt)) return null
  if (x.completedAt !== null && !isDate(x.completedAt)) return null
  const playerIds = parsePlayerIds(x.playerIds, known, MAX_ANY_PLAYERS)
  if (!playerIds) return null
  const { id, title, startedAt, updatedAt, completedAt } = x
  return { id, title, startedAt, updatedAt, completedAt, playerIds }
}

/** A game whose set is gone still counts on its own. */
const parseSetId = (x: unknown, sets: ReadonlySet<string>): string | null => (isId(x) && sets.has(x) ? x : null)

/** `undefined` when the teams are not valid. Everyone has to be in exactly one of them. */
function parseTeams(x: unknown, playerIds: readonly string[]): Team[] | null | undefined {
  if (x === null) return null
  if (!Array.isArray(x) || x.length < MIN_TEAMS || x.length > MAX_TEAMS) return undefined
  const teams = x.map((team): Team | null => {
    if (!isObject(team) || !isId(team.id) || playerIds.includes(team.id)) return null
    if (typeof team.name !== 'string' || team.name.length > MAX_NAME_LENGTH) return null
    if (!Array.isArray(team.playerIds) || team.playerIds.length === 0) return null
    return { id: team.id, name: team.name, playerIds: [...team.playerIds] }
  })
  if (!teams.every((team) => team !== null) || new Set(teams.map((t) => t.id)).size !== teams.length) return undefined
  const members = teams.flatMap((team) => team.playerIds)
  if (members.length !== playerIds.length || !playerIds.every((id) => members.includes(id))) return undefined
  return teams
}

function parsePointsCore(x: Json, known: ReadonlySet<string>, sets: ReadonlySet<string>) {
  const playerIds = parsePlayerIds(x.playerIds, known, MAX_ANY_PLAYERS)
  const teams = playerIds && parseTeams(x.teams, playerIds)
  if (!playerIds || teams === undefined || !isTitle(x.title) || (x.best !== 'high' && x.best !== 'low')) return null
  if (!isPointsEntry(x.limit) || (x.limit !== null && x.limit < 1)) return null
  const { parts } = x
  if (parts !== null && !isParts(parts)) return null
  if (!Array.isArray(x.rounds) || x.rounds.length > (parts?.length ?? MAX_BERE_ROUNDS)) return null
  const rounds = x.rounds.map((round) => parseRound(round, sidesOf({ playerIds, teams }), isPointsEntry))
  if (!rounds.every((round) => round !== null)) return null
  return { setId: parseSetId(x.setId, sets), playerIds, teams, title: x.title, best: x.best as 'high' | 'low', limit: x.limit, parts, rounds }
}

function parsePointsGame(
  x: unknown,
  known: ReadonlySet<string>,
  sets: ReadonlySet<string>,
): PointsGame | null {
  if (!isObject(x) || !isId(x.id) || !isDate(x.completedAt) || !isDate(x.updatedAt)) return null
  const core = parsePointsCore(x, known, sets)
  if (!core || core.rounds.length === 0) return null
  return buildPointsGame({ id: x.id, completedAt: x.completedAt, updatedAt: x.updatedAt, ...core }, core.rounds)
}

function parsePointsDraft(
  x: unknown,
  known: ReadonlySet<string>,
  sets: ReadonlySet<string>,
): PointsDraft | null {
  if (!isObject(x) || !isId(x.id) || !isDate(x.startedAt)) return null
  const core = parsePointsCore(x, known, sets)
  const entry = core && parseRound(x.entry, [], isPointsEntry)
  if (!core || !entry) return null
  return { id: x.id, startedAt: x.startedAt, ...core, entry }
}

/** `winnerIds` has the ids of teams in an unfinished game with teams, and of players in a saved one. */
function parseWinnerCore(x: Json, known: ReadonlySet<string>, sets: ReadonlySet<string>, saved: boolean) {
  const playerIds = parsePlayerIds(x.playerIds, known, MAX_ANY_PLAYERS)
  const teams = playerIds && parseTeams(x.teams, playerIds)
  if (!playerIds || teams === undefined || !isTitle(x.title) || !Array.isArray(x.winnerIds)) return null
  const allowed = saved ? playerIds : sidesOf({ playerIds, teams })
  const { winnerIds } = x
  if (new Set(winnerIds).size !== winnerIds.length || !winnerIds.every((id) => allowed.includes(id))) return null
  return { setId: parseSetId(x.setId, sets), playerIds, teams, title: x.title, winnerIds: winnerIds as string[] }
}

function parseWinnerGame(
  x: unknown,
  known: ReadonlySet<string>,
  sets: ReadonlySet<string>,
): WinnerGame | null {
  if (!isObject(x) || !isId(x.id) || !isDate(x.completedAt) || !isDate(x.updatedAt)) return null
  const core = parseWinnerCore(x, known, sets, true)
  if (!core || core.winnerIds.length === 0) return null
  const chosen = [...new Set(core.winnerIds.map((id) => sideOf(core, id)))]
  return buildWinnerGame({ id: x.id, completedAt: x.completedAt, updatedAt: x.updatedAt, ...core }, chosen)
}

function parseWinnerDraft(
  x: unknown,
  known: ReadonlySet<string>,
  sets: ReadonlySet<string>,
): WinnerDraft | null {
  if (!isObject(x) || !isId(x.id) || !isDate(x.startedAt)) return null
  const core = parseWinnerCore(x, known, sets, false)
  return core && { id: x.id, startedAt: x.startedAt, ...core }
}

function parsePreferences(x: unknown, known: ReadonlySet<string>): Preferences | null {
  if (!isObject(x) || !Array.isArray(x.lastPlayerIds)) return null
  if (!Array.isArray(x.lastBerePlayerIds) || !Array.isArray(x.lastHotPlayerIds)) return null
  if (!Array.isArray(x.lastGaudiPlayerIds)) return null
  if (!Array.isArray(x.lastRiversPlayerIds)) return null
  if (!Array.isArray(x.lastPointsPlayerIds) || !Array.isArray(x.lastWinnerPlayerIds)) return null
  const lastGame = GAME_KINDS.find((kind) => kind === x.lastGame)
  if (!lastGame) return null
  if (x.theme !== 'system' && x.theme !== 'light' && x.theme !== 'dark') return null
  const top = isObject(x.top) ? x.top : {}
  const isKnown = (id: unknown): id is string => isId(id) && known.has(id)
  return {
    theme: x.theme,
    language: x.language === 'en' || x.language === 'sk' ? x.language : null,
    lastPlayerIds: x.lastPlayerIds.filter(isKnown).slice(0, MAX_PLAYERS),
    lastBerePlayerIds: x.lastBerePlayerIds.filter(isKnown).slice(0, MAX_BERE_PLAYERS),
    lastHotPlayerIds: x.lastHotPlayerIds.filter(isKnown).slice(0, MAX_HOT_PLAYERS),
    lastGaudiPlayerIds: x.lastGaudiPlayerIds.filter(isKnown).slice(0, MAX_PLAYERS),
    lastRiversPlayerIds: x.lastRiversPlayerIds.filter(isKnown).slice(0, MAX_PLAYERS),
    lastPointsPlayerIds: x.lastPointsPlayerIds.filter(isKnown).slice(0, MAX_ANY_PLAYERS),
    lastWinnerPlayerIds: x.lastWinnerPlayerIds.filter(isKnown).slice(0, MAX_ANY_PLAYERS),
    lastGame,
    favoriteGroupId: isId(x.favoriteGroupId) ? x.favoriteGroupId : null,
    top: {
      show: (['favorites', 'recent', 'both'] as const).find((show) => show === top.show) ?? DEFAULT_TOP.show,
      first: (['favorites', 'recent'] as const).find((first) => first === top.first) ?? DEFAULT_TOP.first,
      count: LIBRARY_COUNTS.find((count) => count === top.count) ?? DEFAULT_TOP.count,
    },
  }
}

function parseLibraryEntry(x: unknown): LibraryEntry | null {
  if (!isObject(x) || typeof x.title !== 'string' || !isDate(x.createdAt) || !isDate(x.updatedAt)) return null
  const title = x.title.trim()
  if (!title || title.length > MAX_TITLE_LENGTH) return null
  if (x.how !== 'points' && x.how !== 'winner') return null
  return { id: titleKey(title), title, how: x.how, createdAt: x.createdAt, updatedAt: x.updatedAt }
}

function parseList<T extends { id: string }>(
  raw: unknown,
  label: Key,
  parse: (x: unknown) => T | null,
  problems: string[],
): T[] {
  if (!Array.isArray(raw)) {
    problems.push(t('The list of {label}s is missing.', { label: t(label) }))
    return []
  }
  const seen = new Set<string>()
  return raw.flatMap((item, index) => {
    const parsed = parse(item)
    if (!parsed) problems.push(t('Entry {n} in the {label} list is not valid.', { n: index + 1, label: t(label) }))
    else if (seen.has(parsed.id)) problems.push(t('Entry {n} in the {label} list is a duplicate.', { n: index + 1, label: t(label) }))
    else {
      seen.add(parsed.id)
      return [parsed]
    }
    return []
  })
}

/**
 * Validates untrusted data field by field. Everything valid is returned, and every dropped
 * record is reported, so callers can either salvage (loading) or refuse (importing).
 */
export function parseData(raw: unknown): { data: AppData; problems: string[] } {
  const source = migrate(raw)
  const problems: string[] = []
  const players = parseList(source.players, 'player', parsePlayer, problems)
  const known = new Set(players.map((p) => p.id))
  const groups = parseList(source.groups, 'group', (x) => parseGroup(x, known), problems)
  const games = parseList(source.games, 'game', (x) => parseGame(x, known), problems)

  let draft: GameDraft | null = null
  if (source.draft !== null && source.draft !== undefined) {
    draft = parseDraft(source.draft, known)
    if (!draft) problems.push(t('The unfinished game is not valid.'))
    else if (games.some((g) => g.id === draft?.id)) draft = null
  }
  const bereGames = parseList(source.bereGames, 'Take 5 game', (x) => parseBereGame(x, known), problems)
  let bereDraft: BereDraft | null = null
  if (source.bereDraft !== null && source.bereDraft !== undefined) {
    bereDraft = parseBereDraft(source.bereDraft, known)
    if (!bereDraft) problems.push(t('The unfinished Take 5 game is not valid.'))
    else if (bereGames.some((g) => g.id === bereDraft?.id)) bereDraft = null
  }
  const hotGames = parseList(source.hotGames, 'Hot Streak game', (x) => parseHotGame(x, known), problems)
  let hotDraft: HotDraft | null = null
  if (source.hotDraft !== null && source.hotDraft !== undefined) {
    hotDraft = parseHotDraft(source.hotDraft, known)
    if (!hotDraft) problems.push(t('The unfinished Hot Streak game is not valid.'))
    else if (hotGames.some((g) => g.id === hotDraft?.id)) hotDraft = null
  }
  const gaudiGames = parseList(source.gaudiGames, 'Gaudí game', (x) => parseGaudiGame(x, known), problems)
  let gaudiDraft: GaudiDraft | null = null
  if (source.gaudiDraft !== null && source.gaudiDraft !== undefined) {
    gaudiDraft = parseGaudiDraft(source.gaudiDraft, known)
    if (!gaudiDraft) problems.push(t('The unfinished Gaudí game is not valid.'))
    else if (gaudiGames.some((g) => g.id === gaudiDraft?.id)) gaudiDraft = null
  }
  const riversGames = parseList(source.riversGames, '12 Rivers game', (x) => parseRiversGame(x, known), problems)
  let riversDraft: RiversDraft | null = null
  if (source.riversDraft !== null && source.riversDraft !== undefined) {
    riversDraft = parseRiversDraft(source.riversDraft, known)
    if (!riversDraft) problems.push(t('The unfinished 12 Rivers game is not valid.'))
    else if (riversGames.some((g) => g.id === riversDraft?.id)) riversDraft = null
  }
  const sets = parseList(source.sets, 'set', (x) => parseSet(x, known), problems)
  const setIds = new Set(sets.map((s) => s.id))
  const pointsGames = parseList(
    source.pointsGames, 'points game', (x) => parsePointsGame(x, known, setIds), problems,
  )
  let pointsDraft: PointsDraft | null = null
  if (source.pointsDraft !== null && source.pointsDraft !== undefined) {
    pointsDraft = parsePointsDraft(source.pointsDraft, known, setIds)
    if (!pointsDraft) problems.push(t('The unfinished points game is not valid.'))
    else if (pointsGames.some((g) => g.id === pointsDraft?.id)) pointsDraft = null
  }
  const winnerGames = parseList(
    source.winnerGames, 'winner game', (x) => parseWinnerGame(x, known, setIds), problems,
  )
  let winnerDraft: WinnerDraft | null = null
  if (source.winnerDraft !== null && source.winnerDraft !== undefined) {
    winnerDraft = parseWinnerDraft(source.winnerDraft, known, setIds)
    if (!winnerDraft) problems.push(t('The unfinished winner game is not valid.'))
    else if (winnerGames.some((g) => g.id === winnerDraft?.id)) winnerDraft = null
  }
  const library = parseList(source.library, 'library game', parseLibraryEntry, problems).slice(0, MAX_LIBRARY)
  if (!Array.isArray(source.favorites)) problems.push(t('The favorites are missing.'))
  const favorites = Array.isArray(source.favorites)
    ? [...new Set(source.favorites.filter((key) => typeof key === 'string' && isLibraryKey(key)))]
    : []
  let preferences = parsePreferences(source.preferences, known)
  if (!preferences) {
    problems.push(t('The preferences are not valid.'))
    preferences = emptyData().preferences
  }
  return {
    data: {
      schemaVersion: SCHEMA_VERSION,
      players,
      groups,
      games,
      draft,
      bereGames,
      bereDraft,
      hotGames,
      hotDraft,
      gaudiGames,
      gaudiDraft,
      riversGames,
      riversDraft,
      pointsGames,
      pointsDraft,
      winnerGames,
      winnerDraft,
      sets,
      library,
      favorites,
      preferences,
    },
    problems,
  }
}
