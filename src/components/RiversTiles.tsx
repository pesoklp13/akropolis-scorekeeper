import {
  cardOf,
  countOf,
  inputOf,
  layPearls,
  PEARL_NAMES,
  PEARL_POINTS,
  rewardText,
  type RiversScore,
  type RiversState,
  type Space,
} from '../domain/rivers'
import type { Pearl, Villager } from '../domain/types'
import { useApp } from '../state/context'
import { t } from '../i18n'

/** A pearl with its points on it. Name it where it stands for something. */
export function PearlToken({ color, className = 'size-9 text-lg', plain = false }: { color: Pearl; className?: string; plain?: boolean }) {
  return (
    <span aria-hidden="true" className={`pearl pearl-${color} num inline-flex shrink-0 items-center justify-center rounded-full leading-none ${className}`}>
      {plain ? '' : PEARL_POINTS[color]}
    </span>
  )
}

export const EmptySpace = ({ space, className = 'size-9' }: { space: Space; className?: string }) => (
  <span aria-hidden="true" className={`space space-${space} inline-block shrink-0 rounded-full ${className}`} />
)

const spaceText = (space: Space) => (space === 'any' ? t('any color') : PEARL_NAMES[space].toLowerCase())
export const spacesText = (spaces: readonly Space[]): string => t('Spaces: {spaces}', { spaces: spaces.map(spaceText).join(', ') })

/** The spaces of a villager in the order of the tile, with the pearls that are on them. */
export function Spaces({ villager, className }: { villager: Villager; className?: string }) {
  const { spaces } = cardOf(villager)
  const placed = layPearls(spaces, villager.pearls, villager.mushrooms) ?? villager.pearls
  return (
    <span className="flex flex-wrap items-center gap-1.5">
      <span className="sr-only">
        {villager.pearls.length === 0 ? t('No pearls') : t('Pearls: {pearls}', { pearls: villager.pearls.map((p) => PEARL_NAMES[p].toLowerCase()).join(', ') })}
      </span>
      {spaces.map((space, index) => {
        const pearl = placed[index]
        return pearl ? <PearlToken key={index} color={pearl} className={className} /> : <EmptySpace key={index} space={space} className={className} />
      })}
    </span>
  )
}

export const villagerText = (villager: Villager): string => {
  const card = cardOf(villager)
  return card.type === 'other' ? t('Points typed in') : `${card.points} ${rewardText(card)}`
}

/** Why a villager gives its reward, or what it still needs. */
export function RewardNote({ villager, playerId, state, score }: { villager: Villager; playerId: string; state: RiversState; score: RiversScore['villagers'][number] }) {
  const { playerById } = useApp()
  const { type, points, counts, spaces } = cardOf(villager)
  const left = spaces.length - villager.pearls.length
  const own = counts ? countOf(inputOf(state.tribes, playerId), counts) : 0
  let note = ''
  if (type === 'each' || type === 'start') note = `${points} × ${own}`
  else if (type === 'most') {
    const counted = state.playerIds.map((id) => countOf(inputOf(state.tribes, id), counts!))
    const verdict = score.reward > 0 ? t('Most') : own === Math.max(...counted) ? t('Tie') : t('Not the most')
    note = `${verdict}: ${state.playerIds.map((id, i) => `${playerById(id).name} ${counted[i]}`).join(', ')}`
  } else if (type !== 'other') {
    note = score.reward > 0 ? t('Reward earned') : left > 0 ? t('{n:space} empty', { n: left }) : t('Full, but without the right colors')
  }
  return note && <span className={`block text-sm ${score.reward > 0 ? 'text-rivers' : 'text-ink-soft'}`}>{note}</span>
}

/** One villager at a glance: its pearls, its reward and what it scores. */
export function VillagerSummary(props: { villager: Villager; playerId: string; state: RiversState; score: RiversScore['villagers'][number] }) {
  const { villager, score } = props
  return (
    <span className="flex items-center gap-3">
      <span className="min-w-0 flex-1 space-y-1.5">
        <span className="block leading-snug font-semibold">{villagerText(villager)}</span>
        <Spaces villager={villager} className="size-7 text-base" />
        <RewardNote {...props} />
      </span>
      <VillagerPoints score={score} />
    </span>
  )
}

export const VillagerPoints = ({ score, label }: { score: RiversScore['villagers'][number]; label?: string }) => (
  <span className="text-right">
    <output className="num block text-2xl leading-none" aria-label={label}>
      {score.pearls + score.reward}
    </output>
    <span className="text-sm whitespace-nowrap text-ink-soft">
      {score.pearls} + {score.reward}
    </span>
  </span>
)

