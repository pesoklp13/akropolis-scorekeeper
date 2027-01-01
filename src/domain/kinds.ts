import {
  MAX_ANY_PLAYERS,
  MAX_BERE_PLAYERS,
  MAX_HOT_PLAYERS,
  MAX_PLAYERS,
  type AppData,
  type BereGame,
  type GameKind,
  type GaudiGame,
  type HotGame,
  type PointsGame,
  type Preferences,
  type RiversGame,
  type ScoredGame,
  type WinnerGame,
} from './types'
import { lazy } from '../i18n'

export const GAME_KINDS = ['akropolis', 'bere', 'hot', 'gaudi', 'rivers', 'points', 'winner'] as const satisfies readonly GameKind[]
/** The names on BoardGameGeek. Where it has no Slovak name, the game keeps its own. */
export const GAME_NAMES = lazy({
  akropolis: 'Akropolis',
  bere: 'Take 5',
  hot: 'Hot Streak',
  gaudi: 'Gaudí',
  rivers: '12 Rivers',
  points: 'Points',
  winner: 'Winner',
})

export const MOST_PLAYERS: Record<GameKind, number> = {
  akropolis: MAX_PLAYERS,
  bere: MAX_BERE_PLAYERS,
  hot: MAX_HOT_PLAYERS,
  gaudi: MAX_PLAYERS,
  rivers: MAX_PLAYERS,
  points: MAX_ANY_PLAYERS,
  winner: MAX_ANY_PLAYERS,
}

export const isHotGame = (game: ScoredGame): game is HotGame => 'races' in game
export const isGaudiGame = (game: ScoredGame): game is GaudiGame => 'expert' in game
export const isRiversGame = (game: ScoredGame): game is RiversGame => 'tribes' in game
export const isBereGame = (game: ScoredGame): game is BereGame => 'rounds' in game && !('best' in game)
export const isPointsGame = (game: ScoredGame): game is PointsGame => 'best' in game
export const isWinnerGame = (game: ScoredGame): game is WinnerGame => 'title' in game && !('best' in game)

export const kindOf = (game: ScoredGame): GameKind =>
  isHotGame(game)
    ? 'hot'
    : isGaudiGame(game)
      ? 'gaudi'
      : isRiversGame(game)
        ? 'rivers'
        : isBereGame(game)
          ? 'bere'
          : isPointsGame(game)
            ? 'points'
            : isWinnerGame(game)
              ? 'winner'
              : 'akropolis'

/** The name someone gave the game, or empty. */
export const titleOf = (game: ScoredGame): string => (isPointsGame(game) || isWinnerGame(game) ? game.title : '')

/** What to call a saved game in lists and shared text. */
export const gameName = (game: ScoredGame): string => titleOf(game) || GAME_NAMES[kindOf(game)]

type SavedGames = Pick<AppData, 'games' | 'bereGames' | 'hotGames' | 'gaudiGames' | 'riversGames' | 'pointsGames' | 'winnerGames'>

/** Saved games of one kind. */
export const gamesOf = (data: SavedGames, kind: GameKind): ScoredGame[] =>
  ({
    akropolis: data.games,
    bere: data.bereGames,
    hot: data.hotGames,
    gaudi: data.gaudiGames,
    rivers: data.riversGames,
    points: data.pointsGames,
    winner: data.winnerGames,
  })[kind]

/** Saved games of every kind. */
export const allGames = (data: SavedGames): ScoredGame[] => GAME_KINDS.flatMap((kind) => gamesOf(data, kind))

/** Who played this kind of game last. */
export const lastPlayersOf = (preferences: Preferences, kind: GameKind): string[] =>
  ({
    akropolis: preferences.lastPlayerIds,
    bere: preferences.lastBerePlayerIds,
    hot: preferences.lastHotPlayerIds,
    gaudi: preferences.lastGaudiPlayerIds,
    rivers: preferences.lastRiversPlayerIds,
    points: preferences.lastPointsPlayerIds,
    winner: preferences.lastWinnerPlayerIds,
  })[kind]

/** Hot Streak is scored in money, and a game with only a winner has no score to show. */
export const formatTotal = (kind: GameKind, total: number): string =>
  kind === 'hot' ? `$${total}` : kind === 'winner' ? '' : String(total)
