import { emptyInputs } from '../../src/domain/scoring'
import { CATEGORY_IDS, type AppData, type CategoryId, type Player, type PlayerInputs } from '../../src/domain/types'
import { reducer, type Action } from '../../src/state/reducer'
import { emptyData } from '../../src/storage/schema'

export const player = (id: string, name = id, extra: Partial<Player> = {}): Player => ({
  id,
  name,
  color: '#2563a8',
  symbol: null,
  favorite: false,
  archived: false,
  createdAt: '2026-01-01T10:00:00.000Z',
  updatedAt: '2026-01-01T10:00:00.000Z',
  ...extra,
})

export function inputs(
  categories: Partial<Record<CategoryId, [stars: number, value: number]>>,
  stones = 0,
): PlayerInputs {
  const result = emptyInputs()
  for (const id of CATEGORY_IDS) {
    const [stars, value] = categories[id] ?? [0, 0]
    result.categories[id] = { stars, value, levels: null }
  }
  result.stones = stones
  return result
}

export const run = (state: AppData, ...actions: Action[]): AppData => actions.reduce(reducer, state)

/** Plays and saves one game through the real reducer. Scores are [points, stones]. */
export function play(
  state: AppData,
  id: string,
  completedAt: string,
  scores: Record<string, [points: number, stones: number]>,
): AppData {
  const playerIds = Object.keys(scores)
  return run(
    state,
    { type: 'startDraft', id, playerIds, now: completedAt },
    ...Object.entries(scores).flatMap(([playerId, [points, stones]]): Action[] => [
      { type: 'setCategory', playerId, category: 'gardens', input: { stars: 1, value: points, levels: null } },
      { type: 'setStones', playerId, stones },
    ]),
    { type: 'saveDraft', now: completedAt },
  )
}

export const withPlayers = (...ids: string[]): AppData => ({
  ...emptyData(),
  players: ids.map((id) => player(id)),
})
