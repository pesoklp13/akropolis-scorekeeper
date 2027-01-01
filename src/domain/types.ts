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

export type GameKind = 'akropolis' | 'bere' | 'hot' | 'gaudi' | 'rivers' | 'points' | 'winner'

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

export const MASCOTS = ['gobbler', 'hurley', 'dangle', 'mum'] as const
export type Mascot = (typeof MASCOTS)[number]
export type HotBet = Mascot | 'yes' | 'no'
/** Real tickets with printed amounts, or a fixed pot per bet that its winners share. */
export type HotMode = 'tickets' | 'pots'

/** One player's bets in one race. The lists have one place per bet. */
export interface HotBets {
  picks: (HotBet | null)[]
  /** The bet that pays double. Used in the last race only. */
  double: number | null
  /** The amounts on the tickets. A wrong side bet loses its amount. */
  paid: Entry[]
}

export interface HotRace {
  /** Bets per player. */
  slots: number
  /** Per player id. May include players who left after this race. */
  bets: Record<string, HotBets>
  /** The first three mascots, in finishing order. */
  order: Mascot[]
  /** Whether the side bet came true. */
  side: 'yes' | 'no' | null
}

export interface HotGame extends ScoredGame {
  mode: HotMode
  races: HotRace[]
}

export interface HotDraft {
  /** Becomes the id of the completed game, so one draft can never be saved twice. */
  id: string
  startedAt: string
  playerIds: string[]
  mode: HotMode
  /** Finished races. */
  races: HotRace[]
  /** The race being played. It counts once it is moved to `races`. */
  entry: HotRace
}

/** What one player has at the end of a game of Gaudi. */
export interface GaudiInput {
  /** Victory points on each track. */
  tracks: Record<'nature' | 'catalonia' | 'religion', Entry>
  /** Tiles in the three biggest groups of one color, in any order. */
  groups: Entry[]
}

export interface GaudiGame extends ScoredGame {
  /** Expert rules count the weakest track and group double. */
  expert: boolean
  inputs: Record<string, GaudiInput>
  /** `furthest` is the most advanced track, which breaks ties. */
  results: (ScoredGame['results'][number] & { furthest: number })[]
}

export interface GaudiDraft {
  /** Becomes the id of the completed game, so one draft can never be saved twice. */
  id: string
  startedAt: string
  playerIds: string[]
  expert: boolean
  /** May also hold inputs of players removed mid-game, so re-adding restores them. */
  inputs: Record<string, GaudiInput>
}

/** Cheapest first: 1 to 5 points each. */
export const PEARLS = ['green', 'blue', 'pink', 'purple', 'white'] as const
export type Pearl = (typeof PEARLS)[number]
/** No villager tile of 12 Rivers holds more. */
export const MAX_PEARLS = 5
export const REWARD_IDS = [
  'five', 'same', 'different', 'filled', 'white', 'fairies', 'camps', 'mostFairies', 'mostPink', 'mostCamps', 'other',
] as const
/** What a villager of 12 Rivers gives points for, besides its pearls. */
export type Reward = (typeof REWARD_IDS)[number]

export interface Villager {
  pearls: Pearl[]
  /** Marked as filled. Some tiles have fewer than five spaces. */
  full: boolean
  reward: Reward
  /** Only for the reward `other`. */
  points: Entry
}

/** What one player has at the end of a game of 12 Rivers. */
export interface RiversInput {
  villagers: Villager[]
  /** Unused fairy tokens. */
  fairies: Entry
  /** Camp cards left in hand. */
  camps: Entry
  /** Alpaca goal cards won. */
  goals: Entry
}

export interface RiversGame extends ScoredGame {
  tribes: Record<string, RiversInput>
}

export interface RiversDraft {
  /** Becomes the id of the completed game, so one draft can never be saved twice. */
  id: string
  startedAt: string
  playerIds: string[]
  /** May also hold players removed mid-game, so re-adding restores their villagers. */
  tribes: Record<string, RiversInput>
}

/** Players who score and win together. */
export interface Team {
  /** Points are kept under this id. */
  id: string
  /** The name of the team, or empty. */
  name: string
  playerIds: string[]
}

/** What makes a game on the points scorecard, which works for any game with rounds. */
export interface PointsRules {
  /** The name of the game, or empty. */
  title: string
  /** Whether the highest or the lowest total wins. */
  best: 'high' | 'low'
  /** The game ends once someone has this many points. `null` when the players decide. */
  limit: number | null
  /** Names of the parts that make up the score, in order: `rounds` then has one entry per part. `null` for plain rounds. */
  parts: string[] | null
}

export interface PointsGame extends ScoredGame, PointsRules {
  /** The set this game belongs to. */
  setId: string | null
  /** Rounds then have points per team. `null` when everyone plays alone. */
  teams: Team[] | null
  rounds: BereRound[]
}

export interface PointsDraft extends PointsRules {
  setId: string | null
  teams: Team[] | null
  /** Becomes the id of the completed game, so one draft can never be saved twice. */
  id: string
  startedAt: string
  playerIds: string[]
  /** May also hold points of players removed mid-game, so re-adding restores them. */
  rounds: BereRound[]
  /** The round being entered. It counts once it is moved to `rounds`. */
  entry: BereRound
}

/** A game where only the winner is recorded. Winners have a total of 1, everyone else 0. */
export interface WinnerGame extends ScoredGame {
  /** The set this game belongs to. */
  setId: string | null
  /** `null` when everyone plays alone. */
  teams: Team[] | null
  /** The name of the game, or empty. */
  title: string
}

/** Several games on the points or winner scorecard that count towards one overall winner. */
export interface GameSet {
  id: string
  /** The name of the set, or empty. */
  title: string
  startedAt: string
  updatedAt: string
  /** `null` while more games are coming. */
  completedAt: string | null
  /** Who started the set. Others can join for later games. */
  playerIds: string[]
}

export interface WinnerDraft {
  setId: string | null
  /** Becomes the id of the completed game, so one draft can never be saved twice. */
  id: string
  startedAt: string
  playerIds: string[]
  title: string
  teams: Team[] | null
  /** The winning teams, or players when there are no teams. */
  winnerIds: string[]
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
  lastHotPlayerIds: string[]
  lastGaudiPlayerIds: string[]
  lastRiversPlayerIds: string[]
  lastPointsPlayerIds: string[]
  lastWinnerPlayerIds: string[]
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
  hotGames: HotGame[]
  hotDraft: HotDraft | null
  gaudiGames: GaudiGame[]
  gaudiDraft: GaudiDraft | null
  riversGames: RiversGame[]
  riversDraft: RiversDraft | null
  pointsGames: PointsGame[]
  pointsDraft: PointsDraft | null
  winnerGames: WinnerGame[]
  winnerDraft: WinnerDraft | null
  sets: GameSet[]
  preferences: Preferences
}

export const MIN_PLAYERS = 2
export const MAX_PLAYERS = 4
export const MAX_ENTRY = 999
export const MAX_BERE_PLAYERS = 10
export const DEFAULT_BERE_LIMIT = 60
export const MAX_BERE_ROUNDS = 500
export const MAX_HOT_PLAYERS = 20
/** The game has enough tickets for this many. */
export const MAX_TICKET_PLAYERS = 8
/** For the scorecards that work for any game. */
export const MAX_ANY_PLAYERS = 20
export const MIN_TEAMS = 2
export const MAX_TEAMS = 8
export const MAX_POINTS = 99_999
export const MAX_TITLE_LENGTH = 40
export const MAX_PARTS = 20
export const MAX_PART_LENGTH = 24
export const RACE_COUNT = 3
export const MAX_LEVELS = 10
export const MAX_NAME_LENGTH = 24
export const MAX_NOTES_LENGTH = 500
