import type { WinnerGame } from './types'

type WinnerCore = Pick<WinnerGame, 'id' | 'completedAt' | 'updatedAt' | 'playerIds' | 'title' | 'setId'>

/** Only the winners are known, so everyone else shares the next rank. */
export function buildWinnerGame(core: WinnerCore, chosen: readonly string[]): WinnerGame {
  const winnerIds = core.playerIds.filter((id) => chosen.includes(id))
  const others = core.playerIds.filter((id) => !chosen.includes(id))
  return {
    id: core.id,
    completedAt: core.completedAt,
    updatedAt: core.updatedAt,
    playerIds: core.playerIds,
    title: core.title.trim(),
    setId: core.setId,
    results: [
      ...winnerIds.map((playerId) => ({ playerId, total: 1, rank: 1 })),
      ...others.map((playerId) => ({ playerId, total: 0, rank: winnerIds.length + 1 })),
    ],
    winnerIds,
  }
}
