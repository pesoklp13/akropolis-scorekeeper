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
  favorite: boolean
  /** Removed, but kept because games refer to them. Adding the same name brings them back. */
  archived: boolean
  createdAt: string
  updatedAt: string
}

/** People who play together. Someone can be in several groups. */
export interface PlayerGroup {
  id: string
  name: string
  color: string
  /** Removed players stay in, for when they come back. */
  playerIds: string[]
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

/** One villager tile of 12 Rivers and the pearls on it. */
export interface Villager {
  /** Which tile, as listed in `CARDS`. */
  card: string
  /** In the order they were added. */
  pearls: Pearl[]
  /** How many Mushroom fairies were used here. Each lets one pearl go on a space of another color. */
  mushrooms: number
  /** Only for the card `other`. */
  points: Entry
}

/** What one player has at the end of a game of 12 Rivers. */
export interface RiversInput {
  villagers: Villager[]
  /** Unused fairy tokens. */
  fairies: Entry
  /** Camp cards left in hand. */
  camps: Entry
}

/** Who won the goal card of each color, if anyone. */
export type RiversGoals = Record<Pearl, string | null>

export interface RiversGame extends ScoredGame {
  tribes: Record<string, RiversInput>
  goals: RiversGoals
}

export interface RiversDraft {
  /** Becomes the id of the completed game, so one draft can never be saved twice. */
  id: string
  startedAt: string
  playerIds: string[]
  /** May also hold players removed mid-game, so re-adding restores their villagers. */
  tribes: Record<string, RiversInput>
  goals: RiversGoals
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

/** A game someone owns. Games with their own scorecard are always in the library and need no entry. */
export interface LibraryEntry {
  /** Made from the title by `titleKey`, so the same game is never in the library twice. */
  id: string
  title: string
  /** Which of the scorecards for any game it uses. */
  how: 'points' | 'winner'
  createdAt: string
  updatedAt: string
}

export const LIBRARY_COUNTS = [4, 8, 12, 20] as const

/** What the library shows above the full list. */
export interface LibraryTop {
  show: 'favorites' | 'recent' | 'both'
  /** With `both`, which one opens first. */
  first: 'favorites' | 'recent'
  count: (typeof LIBRARY_COUNTS)[number]
}

export type Theme = 'system' | 'light' | 'dark'
export type Language = 'en' | 'sk'

export interface Preferences {
  theme: Theme
  /** `null` follows the device. */
  language: Language | null
  lastPlayerIds: string[]
  lastBerePlayerIds: string[]
  lastHotPlayerIds: string[]
  lastGaudiPlayerIds: string[]
  lastRiversPlayerIds: string[]
  lastPointsPlayerIds: string[]
  lastWinnerPlayerIds: string[]
  /** The game started most recently, offered first next time. */
  lastGame: GameKind
  /** The group that new games open on. Without one, it is the group that last played the game. */
  favoriteGroupId: string | null
  top: LibraryTop
}

export interface AppData {
  schemaVersion: number
  players: Player[]
  groups: PlayerGroup[]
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
  library: LibraryEntry[]
  /** Keys of library games, the latest favorite first. */
  favorites: string[]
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
export const MAX_TITLE_LENGTH = 80
export const MAX_LIBRARY = 5000
export const MAX_PARTS = 20
export const MAX_PART_LENGTH = 24
export const RACE_COUNT = 3
export const MAX_LEVELS = 10
export const MAX_NAME_LENGTH = 24
export const MAX_NOTES_LENGTH = 500
