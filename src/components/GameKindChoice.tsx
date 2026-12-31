import { GAME_KINDS, GAME_NAMES } from '../domain/kinds'
import type { GameKind } from '../domain/types'
import { Choice } from './Choice'

export const KIND_OPTIONS = GAME_KINDS.map((kind) => [kind, GAME_NAMES[kind]] as const)

/** Statistics never mix the games: high totals win some and lose another. */
export function GameKindChoice(props: { value: GameKind; onChange: (kind: GameKind) => void }) {
  return <Choice label="Game" options={KIND_OPTIONS} {...props} />
}
