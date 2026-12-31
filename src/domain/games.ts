import { finalizeInputs, rankPlayers, winnersOf } from './scoring'
import type { CompletedGame, GameDraft, GameInputs, ScoredGame } from './types'

type GameCore = Pick<CompletedGame, 'id' | 'completedAt' | 'updatedAt' | 'playerIds' | 'notes'>

/** The only place completed games are built, so stored results always match their inputs. */
export function buildGame(core: GameCore, inputs: GameInputs): CompletedGame {
  const finalInputs = finalizeInputs(core.playerIds, inputs)
  const results = rankPlayers(core.playerIds, finalInputs)
  return {
    id: core.id,
    completedAt: core.completedAt,
    updatedAt: core.updatedAt,
    playerIds: core.playerIds,
    notes: core.notes,
    inputs: finalInputs,
    results,
    winnerIds: winnersOf(results),
  }
}

export const completeDraft = (draft: GameDraft, now: string): CompletedGame =>
  buildGame(
    {
      id: draft.id,
      completedAt: now,
      updatedAt: now,
      playerIds: draft.playerIds,
      notes: draft.notes.trim(),
    },
    draft.inputs,
  )

export const byNewest = (a: ScoredGame, b: ScoredGame): number =>
  Date.parse(b.completedAt) - Date.parse(a.completedAt)
