import { winnersOf } from './scoring'
import type { AppData, BereDraft, BereGame, BereRound, ScoredGame } from './types'

export const GAME_NAMES = { akropolis: 'Akropolis', bere: '6 bere' } as const

export const isBereGame = (game: ScoredGame): game is BereGame => 'rounds' in game

/** Saved games of both kinds. */
export const allGames = (data: Pick<AppData, 'games' | 'bereGames'>): ScoredGame[] => [
  ...data.games,
  ...data.bereGames,
]

export const isBlankRound = (playerIds: readonly string[], round: BereRound): boolean =>
  playerIds.every((id) => (round[id] ?? null) === null)

/** One value per participant, with blanks as zeros. */
export const finalizeRound = (playerIds: readonly string[], round: BereRound): BereRound =>
  Object.fromEntries(playerIds.map((id) => [id, round[id] ?? 0]))

export const bereTotal = (playerId: string, rounds: readonly BereRound[]): number =>
  rounds.reduce((sum, round) => sum + (round[playerId] ?? 0), 0)

/** Lowest total wins. Players with equal totals share the rank. */
export function rankBere(playerIds: readonly string[], rounds: readonly BereRound[]): BereGame['results'] {
  const scored = playerIds.map((playerId) => ({ playerId, total: bereTotal(playerId, rounds) }))
  return scored
    .map((result) => ({
      ...result,
      rank: 1 + scored.filter((other) => other.total < result.total).length,
    }))
    .sort((a, b) => a.rank - b.rank)
}

/** Checked after complete rounds only: the round being entered doesn't count yet. */
export const isBereOver = ({ playerIds, rounds, limit }: Pick<BereDraft, 'playerIds' | 'rounds' | 'limit'>) =>
  playerIds.some((id) => bereTotal(id, rounds) >= limit)

type BereCore = Pick<BereGame, 'id' | 'completedAt' | 'updatedAt' | 'playerIds' | 'limit'>

/** The only place finished games are built, so stored results always match their rounds. */
export function buildBereGame(core: BereCore, rounds: readonly BereRound[]): BereGame {
  const finalRounds = rounds.map((round) => finalizeRound(core.playerIds, round))
  const results = rankBere(core.playerIds, finalRounds)
  return {
    id: core.id,
    completedAt: core.completedAt,
    updatedAt: core.updatedAt,
    playerIds: core.playerIds,
    limit: core.limit,
    rounds: finalRounds,
    results,
    winnerIds: winnersOf(results),
  }
}
