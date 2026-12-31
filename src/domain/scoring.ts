import {
  CATEGORY_IDS,
  type CategoryId,
  type CategoryInput,
  type GameInputs,
  type PlayerInputs,
  type PlayerResult,
} from './types'

export const emptyCategory = (): CategoryInput => ({ stars: null, value: null, levels: null })

export const emptyInputs = (): PlayerInputs => ({
  categories: Object.fromEntries(CATEGORY_IDS.map((id) => [id, emptyCategory()])) as Record<
    CategoryId,
    CategoryInput
  >,
  stones: null,
})

/** A district is worth its construction height: level 1 = 1, level 2 = 2, and so on. */
export const heightWeightedValue = (levels: readonly number[]): number =>
  levels.reduce((sum, count, index) => sum + count * (index + 1), 0)

/** Plaza stars × height-weighted value. Without a matching plaza the districts score nothing. */
export const categoryScore = (input: CategoryInput): number =>
  (input.stars ?? 0) * (input.value ?? 0)

export function scorePlayer(playerId: string, inputs: PlayerInputs): Omit<PlayerResult, 'rank'> {
  const categories = Object.fromEntries(
    CATEGORY_IDS.map((id) => [id, categoryScore(inputs.categories[id])]),
  ) as Record<CategoryId, number>
  const stones = inputs.stones ?? 0
  const total = CATEGORY_IDS.reduce((sum, id) => sum + categories[id], stones)
  return { playerId, categories, stones, total }
}

/**
 * Highest total wins; a tie goes to the player with the most stones. The rulebook has no
 * further tie-breaker, so players level on both share the rank.
 */
export function rankPlayers(playerIds: readonly string[], inputs: GameInputs): PlayerResult[] {
  const scored = playerIds.map((id) => scorePlayer(id, inputs[id] ?? emptyInputs()))
  return scored
    .map((result) => ({
      ...result,
      rank:
        1 +
        scored.filter(
          (other) =>
            other.total > result.total ||
            (other.total === result.total && other.stones > result.stones),
        ).length,
    }))
    .sort((a, b) => a.rank - b.rank)
}

export const winnersOf = (results: readonly Pick<PlayerResult, 'playerId' | 'rank'>[]): string[] =>
  results.filter((r) => r.rank === 1).map((r) => r.playerId)

/** True when first place was decided by stones rather than by points. */
export function wonOnStones(results: readonly PlayerResult[]): boolean {
  const best = results.find((r) => r.rank === 1)
  return best !== undefined && results.some((r) => r.rank > 1 && r.total === best.total)
}

/** Number of values that were left blank for the given players. */
export const missingEntries = (playerIds: readonly string[], inputs: GameInputs): number =>
  playerIds.reduce((count, id) => {
    const player = inputs[id] ?? emptyInputs()
    const blanks = CATEGORY_IDS.reduce((n, category) => {
      const { stars, value } = player.categories[category]
      // One explicit zero settles the category, whatever the other value is.
      if (stars === 0 || value === 0) return n
      return n + (stars === null ? 1 : 0) + (value === null ? 1 : 0)
    }, 0)
    return count + blanks + (player.stones === null ? 1 : 0)
  }, 0)

/** Keeps only the participants' inputs and turns blanks into zeros. */
export const finalizeInputs = (playerIds: readonly string[], inputs: GameInputs): GameInputs =>
  Object.fromEntries(
    playerIds.map((id) => {
      const player = inputs[id] ?? emptyInputs()
      const categories = Object.fromEntries(
        CATEGORY_IDS.map((category) => {
          const { stars, value, levels } = player.categories[category]
          return [category, { stars: stars ?? 0, value: value ?? 0, levels }]
        }),
      ) as Record<CategoryId, CategoryInput>
      return [id, { categories, stones: player.stones ?? 0 }]
    }),
  )
