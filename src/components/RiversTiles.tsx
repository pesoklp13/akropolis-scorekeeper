import { isFilled, PEARL_NAMES, PEARL_POINTS, rewardText, type RiversScore } from '../domain/rivers'
import { MAX_PEARLS, type Pearl, type Villager } from '../domain/types'

/** A pearl with its points on it. Name it where it stands for something. */
export function PearlToken({ color, className = 'size-9 text-lg' }: { color: Pearl; className?: string }) {
  return (
    <span aria-hidden="true" className={`pearl pearl-${color} num inline-flex shrink-0 items-center justify-center rounded-full leading-none ${className}`}>
      {PEARL_POINTS[color]}
    </span>
  )
}

export const EmptySpace = ({ className = 'size-9' }: { className?: string }) => (
  <span aria-hidden="true" className={`inline-block shrink-0 rounded-full border-2 border-dashed border-field-line ${className}`} />
)

export const pearlText = (pearls: readonly Pearl[]): string =>
  pearls.length === 0 ? 'no pearls' : pearls.map((p) => PEARL_NAMES[p].toLowerCase()).join(', ')

/** One villager at a glance: its pearls, its reward and what it scores. */
export function VillagerSummary({ villager, score, spaces = false }: { villager: Villager; score: RiversScore['villagers'][number]; spaces?: boolean }) {
  const { pearls, reward } = villager
  const filled = isFilled(villager)
  return (
    <span className="flex items-center gap-3">
      <span className="min-w-0 flex-1 space-y-1.5">
        <span className="block leading-snug font-semibold">{rewardText(reward)}</span>
        <span className="flex flex-wrap items-center gap-1.5">
          <span className="sr-only">{pearlText(pearls)}</span>
          {pearls.map((color, index) => (
            <PearlToken key={index} color={color} className="size-7 text-base" />
          ))}
          {spaces && !filled && Array.from({ length: MAX_PEARLS - pearls.length }, (_, i) => <EmptySpace key={i} className="size-7" />)}
          {pearls.length === 0 && !spaces && <span className="text-sm text-ink-soft" aria-hidden="true">No pearls</span>}
          {filled && <span className="text-sm text-ink-soft">Filled</span>}
        </span>
      </span>
      <span className="text-right">
        <span className="num block text-2xl leading-none">{score.pearls + score.reward}</span>
        <span className="text-sm whitespace-nowrap text-ink-soft">
          {score.pearls} + {score.reward}
        </span>
      </span>
    </span>
  )
}
