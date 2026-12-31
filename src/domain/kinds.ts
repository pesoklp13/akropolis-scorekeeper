import {
  MAX_BERE_PLAYERS,
  MAX_HOT_PLAYERS,
  MAX_PLAYERS,
  type AppData,
  type BereGame,
  type GameKind,
  type HotGame,
  type Preferences,
  type ScoredGame,
} from './types'

export const GAME_KINDS = ['akropolis', 'bere', 'hot'] as const satisfies readonly GameKind[]
export const GAME_NAMES = { akropolis: 'Akropolis', bere: '6 bere', hot: 'Hot Streak' } as const

export const MOST_PLAYERS: Record<GameKind, number> = {
  akropolis: MAX_PLAYERS,
  bere: MAX_BERE_PLAYERS,
  hot: MAX_HOT_PLAYERS,
}

export const isHotGame = (game: ScoredGame): game is HotGame => 'races' in game
export const isBereGame = (game: ScoredGame): game is BereGame => 'rounds' in game

export const kindOf = (game: ScoredGame): GameKind =>
  isHotGame(game) ? 'hot' : isBereGame(game) ? 'bere' : 'akropolis'

type SavedGames = Pick<AppData, 'games' | 'bereGames' | 'hotGames'>

/** Saved games of one kind. */
export const gamesOf = (data: SavedGames, kind: GameKind): ScoredGame[] =>
  ({ akropolis: data.games, bere: data.bereGames, hot: data.hotGames })[kind]

/** Saved games of every kind. */
export const allGames = (data: SavedGames): ScoredGame[] => GAME_KINDS.flatMap((kind) => gamesOf(data, kind))

/** Who played this kind of game last. */
export const lastPlayersOf = (preferences: Preferences, kind: GameKind): string[] =>
  ({
    akropolis: preferences.lastPlayerIds,
    bere: preferences.lastBerePlayerIds,
    hot: preferences.lastHotPlayerIds,
  })[kind]

/** Hot Streak is scored in money, the other games in points. */
export const formatTotal = (kind: GameKind, total: number): string => (kind === 'hot' ? `$${total}` : String(total))
