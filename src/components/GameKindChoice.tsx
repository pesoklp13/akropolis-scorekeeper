import { GAME_KINDS, GAME_NAMES } from '../domain/kinds'
import type { GameKind } from '../domain/types'
import { Choice } from './Choice'

export const KIND_OPTIONS = GAME_KINDS.map((kind) => [kind, GAME_NAMES[kind]] as const)

const ALL_OPTIONS = [['all', 'All games'], ...KIND_OPTIONS] as const

/** Scores of different games never mix, but wins and places can be added up over all of them. */
export function AnyKindChoice(props: { value: GameKind | 'all'; onChange: (kind: GameKind | 'all') => void }) {
  return <Choice label="Game" options={ALL_OPTIONS} {...props} />
}
