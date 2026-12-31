import { buildBereGame } from '../domain/bere'
import { buildGame } from '../domain/games'
import {
  CATEGORY_IDS,
  MAX_BERE_PLAYERS,
  MAX_BERE_ROUNDS,
  MAX_ENTRY,
  MAX_LEVELS,
  MAX_NAME_LENGTH,
  MAX_NOTES_LENGTH,
  MAX_PLAYERS,
  MIN_PLAYERS,
  type AppData,
  type BereDraft,
  type BereGame,
  type BereRound,
  type CategoryId,
  type CategoryInput,
  type CompletedGame,
  type GameDraft,
  type GameInputs,
  type Player,
  type PlayerInputs,
  type Preferences,
} from '../domain/types'
import { heightWeightedValue } from '../domain/scoring'

export const SCHEMA_VERSION = 2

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
}

export class SchemaError extends Error {}
/** The data was written by a newer release and must not be overwritten. */
export class NewerSchemaError extends SchemaError {}

export function migrate(raw: unknown, migrations = MIGRATIONS, target = SCHEMA_VERSION): Json {
  if (!isObject(raw)) throw new SchemaError('The data is not in the expected format.')
  let version = raw.schemaVersion
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 1) {
    throw new SchemaError('The data has no valid schema version.')
  }
  if (version > target) {
    throw new NewerSchemaError('The data comes from a newer version of this app.')
  }
  let data = raw
  while (version < target) {
    const step = migrations[version]
    if (!step) throw new SchemaError(`Data version ${version} can't be upgraded.`)
    data = step(data)
    version += 1
  }
  return { ...data, schemaVersion: target }
}

export const emptyData = (): AppData => ({
  schemaVersion: SCHEMA_VERSION,
  players: [],
  games: [],
  draft: null,
  bereGames: [],
  bereDraft: null,
  preferences: { theme: 'system', lastPlayerIds: [], lastBerePlayerIds: [], lastGame: 'akropolis' },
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
  if (typeof x.archived !== 'boolean' || !isDate(x.createdAt) || !isDate(x.updatedAt)) return null
  return {
    id: x.id,
    name,
    color: x.color,
    symbol: x.symbol,
    archived: x.archived,
    createdAt: x.createdAt,
    updatedAt: x.updatedAt,
  }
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

/** Points for the given players only. Fails when a value is missing, unless blanks are allowed. */
function parseRound(x: unknown, playerIds: readonly string[], allowBlank = false): BereRound | null {
  if (!isObject(x)) return null
  const entries: [string, number | null][] = []
  for (const id of playerIds) {
    const points = Object.hasOwn(x, id) ? x[id] : null
    if (!isEntry(points) || (points === null && !allowBlank)) return null
    if (points !== null) entries.push([id, points])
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
  const entry = core && parseRound(x.entry, core.playerIds, true)
  if (!core || !entry) return null
  return { id: x.id, startedAt: x.startedAt, ...core, entry }
}

function parsePreferences(x: unknown, known: ReadonlySet<string>): Preferences | null {
  if (!isObject(x) || !Array.isArray(x.lastPlayerIds) || !Array.isArray(x.lastBerePlayerIds)) return null
  if (x.lastGame !== 'akropolis' && x.lastGame !== 'bere') return null
  if (x.theme !== 'system' && x.theme !== 'light' && x.theme !== 'dark') return null
  const isKnown = (id: unknown): id is string => isId(id) && known.has(id)
  return {
    theme: x.theme,
    lastPlayerIds: x.lastPlayerIds.filter(isKnown).slice(0, MAX_PLAYERS),
    lastBerePlayerIds: x.lastBerePlayerIds.filter(isKnown).slice(0, MAX_BERE_PLAYERS),
    lastGame: x.lastGame,
  }
}

function parseList<T extends { id: string }>(
  raw: unknown,
  label: string,
  parse: (x: unknown) => T | null,
  problems: string[],
): T[] {
  if (!Array.isArray(raw)) {
    problems.push(`The list of ${label}s is missing.`)
    return []
  }
  const seen = new Set<string>()
  return raw.flatMap((item, index) => {
    const parsed = parse(item)
    if (!parsed) problems.push(`Entry ${index + 1} in the ${label} list is not valid.`)
    else if (seen.has(parsed.id)) problems.push(`Entry ${index + 1} in the ${label} list is a duplicate.`)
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
  const games = parseList(source.games, 'game', (x) => parseGame(x, known), problems)

  let draft: GameDraft | null = null
  if (source.draft !== null && source.draft !== undefined) {
    draft = parseDraft(source.draft, known)
    if (!draft) problems.push('The unfinished game is not valid.')
    else if (games.some((g) => g.id === draft?.id)) draft = null
  }
  const bereGames = parseList(source.bereGames, '6 bere game', (x) => parseBereGame(x, known), problems)
  let bereDraft: BereDraft | null = null
  if (source.bereDraft !== null && source.bereDraft !== undefined) {
    bereDraft = parseBereDraft(source.bereDraft, known)
    if (!bereDraft) problems.push('The unfinished 6 bere game is not valid.')
    else if (bereGames.some((g) => g.id === bereDraft?.id)) bereDraft = null
  }
  let preferences = parsePreferences(source.preferences, known)
  if (!preferences) {
    problems.push('The preferences are not valid.')
    preferences = emptyData().preferences
  }
  return {
    data: { schemaVersion: SCHEMA_VERSION, players, games, draft, bereGames, bereDraft, preferences },
    problems,
  }
}
