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
  /** Removed, but kept because games refer to them. Shown as "Removed". */
  archived: boolean
  createdAt: string
  updatedAt: string
}

export interface CompletedGame {
  id: string
  completedAt: string
  updatedAt: string
  playerIds: string[]
  inputs: GameInputs
  /** Sorted by rank. */
  results: PlayerResult[]
  winnerIds: string[]
  notes: string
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
}

export interface AppData {
  schemaVersion: number
  players: Player[]
  games: CompletedGame[]
  draft: GameDraft | null
  preferences: Preferences
}

export const MIN_PLAYERS = 2
export const MAX_PLAYERS = 4
export const MAX_ENTRY = 999
export const MAX_LEVELS = 10
export const MAX_NAME_LENGTH = 24
export const MAX_NOTES_LENGTH = 500
