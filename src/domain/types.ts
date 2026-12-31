export const CATEGORY_IDS = ['houses', 'markets', 'barracks', 'temples', 'gardens'] as const
export type CategoryId = (typeof CATEGORY_IDS)[number]

/** `null` means "not entered yet". It always scores as zero. */
export type Entry = number | null

export interface CategoryInput {
  /** Total stars on the player's plazas of this color. */
  stars: Entry
  /** Sum of (height × number) over all qualifying districts. */
  value: Entry
  /** Qualifying districts per level (index 0 = level 1), when counted with the helper. */
  levels: number[] | null
}

export interface PlayerInputs {
  categories: Record<CategoryId, CategoryInput>
  stones: Entry
}

export type GameInputs = Record<string, PlayerInputs>

export interface PlayerResult {
  playerId: string
  categories: Record<CategoryId, number>
  stones: number
  total: number
  /** Standard competition ranking: tied players share a rank (1, 1, 3). */
  rank: number
}

export interface Player {
  id: string
  name: string
  color: string
  /** Optional symbol shown instead of the player's initial. */
  symbol: string | null
  /** Removed, but kept because games refer to them. Adding the same name brings them back. */
  archived: boolean
  createdAt: string
  updatedAt: string
}

export type GameKind = 'akropolis' | 'bere'

/** What every finished game has in common, whichever game was played. */
export interface ScoredGame {
  id: string
  completedAt: string
  updatedAt: string
  playerIds: string[]
  /** Sorted by rank. */
  results: Pick<PlayerResult, 'playerId' | 'total' | 'rank'>[]
  winnerIds: string[]
}

export interface CompletedGame extends ScoredGame {
  inputs: GameInputs
  results: PlayerResult[]
  notes: string
}

/** Penalty points per player id. */
export type BereRound = Record<string, Entry>

export interface BereGame extends ScoredGame {
  /** The game ends once someone has this many points. */
  limit: number
  rounds: BereRound[]
}

export interface BereDraft {
  /** Becomes the id of the completed game, so one draft can never be saved twice. */
  id: string
  startedAt: string
  playerIds: string[]
  limit: number
  /** May also hold points of players removed mid-game, so re-adding restores them. */
  rounds: BereRound[]
  /** The round being entered. It counts once it is moved to `rounds`. */
  entry: BereRound
}

export interface GameDraft {
  /** Becomes the id of the completed game, so one draft can never be saved twice. */
  id: string
  startedAt: string
  playerIds: string[]
  /** May also hold inputs of players removed mid-game, so re-adding restores them. */
  inputs: GameInputs
  step: number
  notes: string
}

export type Theme = 'system' | 'light' | 'dark'

export interface Preferences {
  theme: Theme
  lastPlayerIds: string[]
  lastBerePlayerIds: string[]
  /** The game started most recently, offered first next time. */
  lastGame: GameKind
}

export interface AppData {
  schemaVersion: number
  players: Player[]
  games: CompletedGame[]
  draft: GameDraft | null
  bereGames: BereGame[]
  bereDraft: BereDraft | null
  preferences: Preferences
}

export const MIN_PLAYERS = 2
export const MAX_PLAYERS = 4
export const MAX_ENTRY = 999
export const MAX_BERE_PLAYERS = 10
export const DEFAULT_BERE_LIMIT = 60
export const MAX_BERE_ROUNDS = 500
export const MAX_LEVELS = 10
export const MAX_NAME_LENGTH = 24
export const MAX_NOTES_LENGTH = 500
