import { bereTotal, finalizeRound } from './bere'
import { winnersOf } from './scoring'
import { sidesOf, toPlayerResults } from './teams'
import type { BereRound, PointsDraft, PointsGame, PointsRules } from './types'
import { t } from '../i18n'

export const DEFAULT_RULES: PointsRules = { title: '', best: 'high', limit: null, parts: null }

export const rulesOf = ({ title, best, limit, parts }: PointsRules): PointsRules => ({ title, best, limit, parts })

/** What to call a round, or a part of the score. */
export const roundName = (parts: PointsRules['parts'], index: number): string =>
  parts ? parts[index]?.trim() || t('Part {n}', { n: index + 1 }) : t('Round {n}', { n: index + 1 })

/** Every part has points, zeros if nothing was entered. */
export const fitToParts = (parts: PointsRules['parts'], rounds: readonly BereRound[]): readonly BereRound[] =>
  parts ? parts.map((_, index) => rounds[index] ?? {}) : rounds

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

/** A game in parts ends with the last part. Without a limit, the players decide when any other game ends. */
export const isPointsOver = ({ limit, parts, rounds, ...lineup }: Pick<PointsDraft, 'playerIds' | 'teams' | 'limit' | 'parts' | 'rounds'>) =>
  parts ? rounds.length >= parts.length : limit !== null && sidesOf(lineup).some((id) => bereTotal(id, rounds) >= limit)

type PointsCore = PointsRules & Pick<PointsGame, 'id' | 'completedAt' | 'updatedAt' | 'playerIds' | 'setId' | 'teams'>

/** The only place finished games are built, so stored results always match their rounds. */
export function buildPointsGame(core: PointsCore, rounds: readonly BereRound[]): PointsGame {
  const finalRounds = fitToParts(core.parts, rounds).map((round) => finalizeRound(sidesOf(core), round))
  const results = toPlayerResults(rankPoints(sidesOf(core), core.best, finalRounds), core.teams)
  return {
    id: core.id,
    completedAt: core.completedAt,
    updatedAt: core.updatedAt,
    playerIds: core.playerIds,
    title: core.title.trim(),
    setId: core.setId,
    teams: core.teams,
    best: core.best,
    limit: core.parts ? null : core.limit,
    parts: core.parts && core.parts.map((part) => part.trim()),
    rounds: finalRounds,
    results,
    winnerIds: winnersOf(results),
  }
}

/** What a player or team scored in each part, for shared text. */
export const partScores = ({ parts, rounds }: Pick<PointsGame, 'parts' | 'rounds'>) =>
  parts
    ? (sideId: string) =>
        rounds.map((round, index) => `${roundName(parts, index)} ${round[sideId] ?? 0}`).join(', ')
    : undefined
