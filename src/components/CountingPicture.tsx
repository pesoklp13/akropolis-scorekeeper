import { EXAMPLE_CITIES } from '../domain/exampleCities'
import type { CategoryId } from '../domain/types'

const WIDTH = Math.sqrt(3)
const HEXAGON = Array.from({ length: 6 }, (_, i) => {
  const angle = (Math.PI / 3) * i + Math.PI / 6
  return `${(Math.cos(angle) * 0.93).toFixed(3)},${(Math.sin(angle) * 0.93).toFixed(3)}`
}).join(' ')

/** Our own drawing of which districts count, on light paper in both themes. The rule next to it says the same. */
export function CountingPicture({ id, className = 'w-22 min-[360px]:w-28' }: { id: CategoryId | 'stones'; className?: string }) {
  return (
    <span className={`cat-${id} shrink-0 rounded-md bg-slab p-1.5 [--ink:#1c2a38] [--line:#c3cdd5] [--slab:#fbfcfd] ${className}`} aria-hidden="true" data-testid="what-counts">
      {id === 'stones' ? <Stones /> : <City rows={EXAMPLE_CITIES[id]} />}
    </span>
  )
}

function City({ rows }: { rows: string[] }) {
  return (
    <svg viewBox={`0 0 ${5 * WIDTH} 5`} className="block w-full">
      {rows.flatMap((row, y) =>
        [...row].map((cell, x) => (
          <g key={`${x}-${y}`} transform={`translate(${(x + (y === 1 ? 0.5 : 1)) * WIDTH} ${1 + y * 1.5})`}>
            <polygon points={HEXAGON} fill={cell === '.' ? 'var(--line)' : 'var(--cat)'} opacity={cell === '+' ? 1 : cell === '-' ? 0.35 : 0.7} />
            {cell === '+' && <path d="M-.42 .02 -.1 .34 .44 -.3" fill="none" stroke="var(--on-cat)" strokeWidth=".24" strokeLinecap="round" strokeLinejoin="round" />}
            {cell === '-' && <path d="M-.3-.3 .3 .3M.3-.3-.3 .3" stroke="var(--ink)" strokeWidth=".2" strokeLinecap="round" />}
          </g>
        )),
      )}
    </svg>
  )
}

/** Three stones, each worth a point. */
function Stones() {
  return (
    <svg viewBox="0 0 8.66 5" className="block w-full">
      {[1.5, 4.33, 7.16].map((x) => (
        <g key={x} transform={`translate(${x} 2.5)`} strokeLinejoin="round" stroke="var(--slab)" strokeWidth=".1">
          <path d="M0-1.5 1.25-.8 0-.1-1.25-.8Z" fill="var(--cat)" opacity=".55" />
          <path d="M-1.25-.8 0-.1V1.5L-1.25 .8Z" fill="var(--cat)" />
          <path d="M1.25-.8 0-.1V1.5L1.25 .8Z" fill="var(--cat)" opacity=".8" />
        </g>
      ))}
    </svg>
  )
}
