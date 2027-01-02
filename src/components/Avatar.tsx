import { textOn } from '../domain/players'
import type { Player } from '../domain/types'

export const HEXAGON = 'polygon(50% 0, 100% 25%, 100% 75%, 50% 100%, 0 75%, 0 25%)'

/** What stands for a player in their hexagon. */
export const symbolOf = ({ name, symbol }: Pick<Player, 'name' | 'symbol'>): string =>
  symbol ?? (Array.from(name.trim())[0] ?? '?').toLocaleUpperCase()

/** A hexagonal tile in the player's color. Decorative: the name is always shown next to it. */
export function Avatar({
  player,
  className = 'size-9 text-lg',
}: {
  player: Pick<Player, 'name' | 'color' | 'symbol'>
  className?: string
}) {
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center font-display font-bold ${className}`}
      style={{ backgroundColor: player.color, color: textOn(player.color), clipPath: HEXAGON }}
    >
      {symbolOf(player)}
    </span>
  )
}
