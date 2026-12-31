import { GAME_NAMES } from '../domain/bere'
import type { GameKind } from '../domain/types'
import { Choice } from './Choice'

const OPTIONS = [
  ['akropolis', GAME_NAMES.akropolis],
  ['bere', GAME_NAMES.bere],
] as const

/** Statistics never mix the games: high totals win one and lose the other. */
export function GameKindChoice(props: { value: GameKind; onChange: (kind: GameKind) => void }) {
  return <Choice label="Game" options={OPTIONS} {...props} />
}
