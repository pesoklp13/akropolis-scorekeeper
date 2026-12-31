import { winnersOf } from './scoring'
import { sidesOf, toPlayerResults } from './teams'
import type { WinnerGame } from './types'

type WinnerCore = Pick<WinnerGame, 'id' | 'completedAt' | 'updatedAt' | 'playerIds' | 'title' | 'setId' | 'teams'>

/** Only the winners are known, so everyone else shares the next rank. `chosen` has team ids in a game with teams. */
export function buildWinnerGame(core: WinnerCore, chosen: readonly string[]): WinnerGame {
  const sides = sidesOf(core)
  const winners = sides.filter((id) => chosen.includes(id))
  const others = sides.filter((id) => !chosen.includes(id))
  const results = toPlayerResults(
    [
      ...winners.map((playerId) => ({ playerId, total: 1, rank: 1 })),
      ...others.map((playerId) => ({ playerId, total: 0, rank: winners.length + 1 })),
    ],
    core.teams,
  )
  return {
    id: core.id,
    completedAt: core.completedAt,
    updatedAt: core.updatedAt,
    playerIds: core.playerIds,
    title: core.title.trim(),
    setId: core.setId,
    teams: core.teams,
    results,
    winnerIds: winnersOf(results),
  }
}
