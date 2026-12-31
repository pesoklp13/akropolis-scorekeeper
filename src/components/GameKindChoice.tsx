import { GAME_KINDS, GAME_NAMES } from '../domain/kinds'
import type { GameKind } from '../domain/types'
import { Choice } from './Choice'

export const KIND_OPTIONS = GAME_KINDS.map((kind) => [kind, GAME_NAMES[kind]] as const)

/** Scores of different games never mix: high totals win some and lose another. */
export function GameKindChoice(props: { value: GameKind; onChange: (kind: GameKind) => void }) {
  return <Choice label="Game" options={KIND_OPTIONS} {...props} />
}

const ALL_OPTIONS = [['all', 'All games'], ...KIND_OPTIONS] as const

/** The same, for statistics that also make sense across all games. */
export function AnyKindChoice(props: { value: GameKind | 'all'; onChange: (kind: GameKind | 'all') => void }) {
  return <Choice label="Game" options={ALL_OPTIONS} {...props} />
}
