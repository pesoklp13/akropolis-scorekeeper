import { useState } from 'react'
import { formatDate } from '../domain/format'
import type { GamePoint } from '../domain/stats'
import { t } from '../i18n'

const WIDTH = 340
const HEIGHT = 170

/** Total score per game, oldest to newest. Tap, hover or use the arrow keys to read a game. */
export function ProgressionChart({ points }: { points: GamePoint[] }) {
  const [selected, setSelected] = useState(points.length - 1)
  const index = Math.min(selected, points.length - 1)
  const active = points[index]

  const max = Math.max(...points.map((p) => p.total), 0)
  // Some games have negative totals.
  const min = Math.min(...points.map((p) => p.total), 0)
  const step = niceStep((max - min) / 3)
  const top = Math.max(Math.ceil(max / step) * step, min < 0 ? 0 : step)
  const bottom = Math.floor(min / step) * step
  const ticks = Array.from({ length: Math.round((top - bottom) / step) + 1 }, (_, i) => bottom + i * step)
  const longest = Math.max(...ticks.map((tick) => String(tick).length))
  const PAD = { top: 12, right: 14, bottom: 24, left: Math.max(34, 10 + longest * 7) }
  const plotWidth = WIDTH - PAD.left - PAD.right
  const x = (i: number) =>
    PAD.left + (points.length === 1 ? plotWidth / 2 : (i / (points.length - 1)) * plotWidth)
  const y = (value: number) => PAD.top + ((top - value) / (top - bottom)) * (HEIGHT - PAD.top - PAD.bottom)

  const pick = (event: React.PointerEvent<SVGSVGElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    const position = ((event.clientX - box.left) / box.width) * WIDTH - PAD.left
    const nearest = Math.round((position / plotWidth) * (points.length - 1))
    setSelected(Math.max(0, Math.min(points.length - 1, nearest)))
  }

  return (
    <figure>
      <figcaption className="mb-1" aria-live="polite">
        <span className="num text-2xl">{active.total}</span>{' '}
        <span className="text-ink-soft">{t('{date}, {field}, rank {rank}', { date: formatDate(active.completedAt), field: active.field, rank: active.rank })}</span>
      </figcaption>
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="w-full max-w-xl touch-pan-y text-ink"
        role="group"
        tabIndex={0}
        aria-label={t('Total score over {n:game}. Use the arrow keys to move between games.', { n: points.length })}
        onPointerDown={pick}
        onPointerMove={pick}
        onKeyDown={(event) => {
          const delta = { ArrowLeft: -1, ArrowRight: 1 }[event.key]
          if (!delta) return
          event.preventDefault()
          setSelected(Math.max(0, Math.min(points.length - 1, index + delta)))
        }}
      >
        {ticks.map((tick) => (
          <g key={tick}>
            <line x1={PAD.left} x2={WIDTH - PAD.right} y1={y(tick)} y2={y(tick)} className="stroke-line" />
            <text x={PAD.left - 6} y={y(tick) + 4} textAnchor="end" className="fill-ink-soft text-[11px]">
              {tick}
            </text>
          </g>
        ))}
        <line x1={x(index)} x2={x(index)} y1={PAD.top} y2={HEIGHT - PAD.bottom} className="stroke-ink-soft" />
        <polyline
          points={points.map((p, i) => `${x(i)},${y(p.total)}`).join(' ')}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        {points.length <= 20 &&
          points.map((p, i) => <circle key={p.gameId} cx={x(i)} cy={y(p.total)} r="2.5" fill="currentColor" />)}
        <circle cx={x(index)} cy={y(active.total)} r="5" fill="currentColor" className="stroke-slab" strokeWidth="2" />
        <text x={PAD.left} y={HEIGHT - 6} className="fill-ink-soft text-[11px]">
          {points.length > 1 ? t('First game') : ''}
        </text>
        <text x={WIDTH - PAD.right} y={HEIGHT - 6} textAnchor="end" className="fill-ink-soft text-[11px]">
          {points.length > 1 ? t('Latest game') : ''}
        </text>
      </svg>
    </figure>
  )
}

function niceStep(rough: number): number {
  const magnitude = 10 ** Math.floor(Math.log10(Math.max(rough, 1)))
  return magnitude * ([1, 2, 5, 10].find((m) => m * magnitude >= rough) ?? 10)
}
