import { textOn } from '../domain/players'
import type { Player } from '../domain/types'
import { HEXAGON, symbolOf } from './Avatar'
import { Icon } from './icons'

/** By the number of players: how many hexagons are in each row, and how wide they are in percent. */
const LAYOUTS: [rows: number[], width: number][] = [
  [[], 0], [[1], 74], [[2], 42], [[1, 2], 42], [[1, 2, 1], 38], [[2, 3], 30], [[1, 2, 3], 30], [[2, 3, 2], 30],
]

/** The picture of a player is one hexagon. The picture of a group is a honeycomb of its players.
 * Decorative: the name is always shown next to it. `className` sets the size. */
export function Honeycomb({
  people,
  star = false,
  letters = false,
  on = false,
  className,
}: {
  people: readonly Pick<Player, 'name' | 'color' | 'symbol'>[]
  /** A star instead, for the favorites. */
  star?: boolean
  /** Whether the hexagons of a group are big enough for letters. One player always has one. */
  letters?: boolean
  /** Whether it is on something in a strong color. */
  on?: boolean
  className: string
}) {
  const [rows, width] = LAYOUTS[Math.min(people.length, LAYOUTS.length - 1)]
  const top = (100 - width * (1 + 0.75 * (rows.length - 1))) / 2
  const spots = rows.flatMap((count, row) =>
    Array.from({ length: count }, (_, i) => ({ left: 50 - (count * width) / 2 + i * width, top: top + row * width * 0.75 })),
  )
  return (
    <span
      aria-hidden="true"
      className={`@container relative block shrink-0 overflow-hidden ${on ? 'bg-[#140c1e]/42' : 'bg-well'} ${className}`}
    >
      {star ? (
        <span className={`absolute inset-0 grid place-items-center ${on ? 'text-[#ffd34d]' : 'text-star'}`}>
          <Icon name="star" filled className="size-3/5" />
        </span>
      ) : (
        spots.map((spot, index) => {
          const player = people[index]
          return (
            <span
              key={index}
              className="absolute grid place-items-center leading-none font-bold"
              style={{
                left: `${spot.left + width * 0.03}%`,
                top: `${spot.top + width * 0.03}%`,
                width: `${width * 0.94}%`,
                height: `${width * 0.94}%`,
                fontSize: `${width * 0.5}cqw`,
                backgroundColor: player.color,
                color: textOn(player.color),
                clipPath: HEXAGON,
              }}
            >
              {(letters || people.length === 1) && symbolOf(player)}
            </span>
          )
        })
      )}
    </span>
  )
}
