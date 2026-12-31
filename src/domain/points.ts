import { bereTotal, finalizeRound } from './bere'
import { winnersOf } from './scoring'
import type { BereRound, PointsDraft, PointsGame, PointsRules } from './types'

export const DEFAULT_RULES: PointsRules = { title: '', best: 'high', limit: null }

export const rulesOf = ({ title, best, limit }: PointsRules): PointsRules => ({ title, best, limit })

/** The best total wins. Players with equal totals share the rank. */
export function rankPoints(
  playerIds: readonly string[],
  best: PointsRules['best'],
  rounds: readonly BereRound[],
): PointsGame['results'] {
  const scored = playerIds.map((playerId) => ({ playerId, total: bereTotal(playerId, rounds) }))
  const beats = (a: number, b: number) => (best === 'high' ? a > b : a < b)
  return scored
    .map((result) => ({ ...result, rank: 1 + scored.filter((other) => beats(other.total, result.total)).length }))
    .sort((a, b) => a.rank - b.rank)
}

/** Without a limit, the players decide when the game ends. */
export const isPointsOver = ({ playerIds, limit, rounds }: Pick<PointsDraft, 'playerIds' | 'limit' | 'rounds'>) =>
  limit !== null && playerIds.some((id) => bereTotal(id, rounds) >= limit)

type PointsCore = PointsRules & Pick<PointsGame, 'id' | 'completedAt' | 'updatedAt' | 'playerIds' | 'setId'>

/** The only place finished games are built, so stored results always match their rounds. */
export function buildPointsGame(core: PointsCore, rounds: readonly BereRound[]): PointsGame {
  const finalRounds = rounds.map((round) => finalizeRound(core.playerIds, round))
  const results = rankPoints(core.playerIds, core.best, finalRounds)
  return {
    id: core.id,
    completedAt: core.completedAt,
    updatedAt: core.updatedAt,
    playerIds: core.playerIds,
    title: core.title.trim(),
    setId: core.setId,
    best: core.best,
    limit: core.limit,
    rounds: finalRounds,
    results,
    winnerIds: winnersOf(results),
  }
}
