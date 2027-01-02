import { winnersOf } from './scoring'
import { PEARLS, type Entry, type Pearl, type RiversGame, type RiversInput, type ScoredGame, type Villager } from './types'
import { lazy, t } from '../i18n'

/** What a pearl is worth on a villager. Pearls left on the alpaca score nothing, so they are never entered. */
export const PEARL_POINTS: Record<Pearl, number> = { green: 1, blue: 2, pink: 3, purple: 4, white: 5 }
export const PEARL_NAMES = lazy({ green: 'Green', blue: 'Blue', pink: 'Pink', purple: 'Purple', white: 'White' })
export const GOAL_POINTS = 4
/** How many pearls of its color the first player needed on their alpaca to win a goal card. */
export const GOAL_PEARLS: Record<Pearl, number> = { green: 4, blue: 4, pink: 4, purple: 3, white: 3 }
export const MAX_VILLAGERS = 30

/** A space takes one color, or any. */
export type Space = Pearl | 'any'
/** What a villager can count besides its own pearls. */
export type Counted = Pearl | 'fairies' | 'camps' | 'full'
export const VILLAGER_TYPES = ['all', 'same', 'this', 'each', 'most', 'start'] as const
export type VillagerType = (typeof VILLAGER_TYPES)[number]
export const TYPE_NAMES = lazy({
  all: 'All 5 colors', same: '4 the same', this: 'This full', each: 'For each', most: 'Most', start: 'Starting',
})
export const TYPE_HINTS = lazy({
  all: 'Counts with one pearl of every color on this villager.',
  same: 'Counts with 4 pearls of one color on this villager.',
  this: 'Counts when every space of this villager has a pearl.',
  each: 'Counts everything the player has, even when this villager is not full.',
  most: 'Counts for having more than every other player. A tie gives nobody the points.',
  start: 'The villager a player began the game with.',
})

export interface VillagerCard {
  id: string
  /** `other` is not a real tile: it holds points typed in before the app knew the tiles. */
  type: VillagerType | 'other'
  points: number
  counts?: Counted
  spaces: readonly Space[]
  /** Printed on the starting villagers. */
  number?: number
}

const SPACES: Record<string, Space> = { G: 'green', B: 'blue', K: 'pink', P: 'purple', W: 'white', '*': 'any' }
const card = (id: string, type: VillagerCard['type'], points: number, spaces: string, more: Partial<VillagerCard> = {}): VillagerCard => ({
  id, type, points, spaces: [...spaces].map((letter) => SPACES[letter]), ...more,
})
const counting = (type: 'each' | 'most', tiles: readonly [Counted, number, string][]) =>
  tiles.map(([counts, points, spaces]) => card(`${type}-${counts}`, type, points, spaces, { counts }))

/** All 30 tiles of the 2025 edition, each of which is in the game once. */
export const CARDS: readonly VillagerCard[] = [
  ...[3, 4, 5, 6].map((points) => card(`all-${points}`, 'all', points, '*****')),
  ...[3, 4, 5, 6].map((points) => card(`same-${points}`, 'same', points, '****')),
  ...(['WKBGG', 'PKBBG', 'PPBGG', 'WKKGG'] as const).map((spaces, i) => card(`this-${i + 5}`, 'this', i + 5, spaces)),
  ...counting('each', [
    ['white', 2, 'BG*'], ['purple', 2, 'BB*'], ['pink', 2, 'WG*'], ['blue', 1, 'PG*'], ['green', 1, 'KB*'], ['fairies', 2, 'PPB'], ['camps', 1, 'PKB'],
  ]),
  ...counting('most', [
    ['white', 5, 'PPK*'], ['purple', 6, 'WKB*'], ['pink', 6, 'WBB*'], ['blue', 7, 'WPG*'], ['green', 8, 'PKK*'], ['fairies', 6, 'WWPG'], ['camps', 5, 'WWKG'],
  ]),
  ...(['WPGG', 'WKBB', 'WKKG', 'PPKB'] as const).map((spaces, i) => card(`start-${i + 1}`, 'start', 3, spaces, { counts: 'full', number: i + 1 })),
]
export const OTHER_CARD = card('other', 'other', 0, '*****')
const BY_ID = new Map([...CARDS, OTHER_CARD].map((c) => [c.id, c]))
export const findCard = (id: unknown): VillagerCard | undefined => (typeof id === 'string' ? BY_ID.get(id) : undefined)
export const cardOf = (villager: Villager): VillagerCard => BY_ID.get(villager.card) ?? OTHER_CARD

const EACH_TEXTS = lazy({
  white: 'for each white pearl',
  purple: 'for each purple pearl',
  pink: 'for each pink pearl',
  blue: 'for each blue pearl',
  green: 'for each green pearl',
  fairies: 'for each unused fairy',
  camps: 'for each camp card in hand',
  full: 'for each full villager',
})
const MOST_TEXTS = lazy({
  white: 'for the most white pearls',
  purple: 'for the most purple pearls',
  pink: 'for the most pink pearls',
  blue: 'for the most blue pearls',
  green: 'for the most green pearls',
  fairies: 'for the most unused fairies',
  camps: 'for the most camp cards in hand',
  full: 'for the most full villagers',
})
/** The reward in words, without its points. */
export function rewardText({ type, counts }: VillagerCard): string {
  switch (type) {
    case 'all':
      return t('for all 5 colors')
    case 'same':
      return t('for 4 of the same color')
    case 'this':
      return t('if this villager is full')
    case 'start':
    case 'each':
      return EACH_TEXTS[counts!]
    case 'most':
      return MOST_TEXTS[counts!]
    case 'other':
      return t('points typed in')
  }
}

export const newVillager = (cardId: string): Villager => ({ card: cardId, pearls: [], mushrooms: 0, points: null })
export const emptyRiversInput = (): RiversInput => ({ villagers: [], fairies: null, camps: null })
export const noGoals = (): RiversGame['goals'] => ({ green: null, blue: null, pink: null, purple: null, white: null })

/**
 * Puts pearls on spaces: on their own color first, then on rainbow spaces, and last the pearls
 * that Mushroom fairies allow anywhere, one for each. Null when they do not fit.
 */
export function layPearls(spaces: readonly Space[], pearls: readonly Pearl[], mushrooms: number): (Pearl | null)[] | null {
  const placed: (Pearl | null)[] = spaces.map(() => null)
  const place = (pearl: Pearl, fits: (space: Space) => boolean) => {
    const index = spaces.findIndex((space, i) => placed[i] === null && fits(space))
    if (index >= 0) placed[index] = pearl
    return index >= 0
  }
  const left = pearls.filter((pearl) => !place(pearl, (s) => s === pearl)).filter((pearl) => !place(pearl, (s) => s === 'any'))
  return left.length <= mushrooms && left.every((pearl) => place(pearl, () => true)) ? placed : null
}
export const fits = (villager: Villager): boolean =>
  layPearls(cardOf(villager).spaces, villager.pearls, villager.mushrooms) !== null
export const canAdd = (villager: Villager, pearl: Pearl): boolean =>
  fits({ ...villager, pearls: [...villager.pearls, pearl] })

/** How many Mushroom fairies can be used on a villager: one for each space that asks for a color. */
export const maxMushrooms = (villager: Villager): number => cardOf(villager).spaces.filter((space) => space !== 'any').length

/** Taking a Mushroom fairy back takes off the pearl that needed it. */
export function setMushrooms(villager: Villager, mushrooms: number): Villager {
  const { pearls } = villager
  if (fits({ ...villager, mushrooms })) return { ...villager, mushrooms }
  const next = { ...villager, mushrooms: villager.mushrooms - 1 }
  if (fits(next)) return setMushrooms(next, mushrooms)
  const needy = pearls.findLastIndex((_, i) => fits({ ...next, pearls: pearls.toSpliced(i, 1) }))
  return setMushrooms({ ...next, pearls: pearls.toSpliced(needy, 1) }, mushrooms)
}

export const isFull = (villager: Villager): boolean => villager.pearls.length >= cardOf(villager).spaces.length

/** How much of something a player has. Pearls count on all their villagers. */
export function countOf(input: RiversInput, what: Counted): number {
  if (what === 'fairies' || what === 'camps') return input[what] ?? 0
  if (what === 'full') return input.villagers.filter(isFull).length
  return input.villagers.reduce((sum, { pearls }) => sum + pearls.filter((p) => p === what).length, 0)
}

export type Tribes = Record<string, RiversInput>
/** Some rewards compare players, so a score needs everyone's tiles. */
export type RiversState = Pick<RiversGame, 'playerIds' | 'tribes' | 'goals'>
export const inputOf = (tribes: Tribes, id: string): RiversInput => tribes[id] ?? emptyRiversInput()

function rewardPoints(villager: Villager, playerId: string, { playerIds, tribes }: RiversState): number {
  const { type, points, counts } = cardOf(villager)
  const { pearls } = villager
  const own = counts ? countOf(inputOf(tribes, playerId), counts) : 0
  const kinds = new Set(pearls).size
  switch (type) {
    case 'start':
    case 'each':
      return points * own
    case 'most':
      return playerIds.every((id) => id === playerId || own > countOf(inputOf(tribes, id), counts!)) ? points : 0
    case 'this':
      return isFull(villager) ? points : 0
    case 'same':
      return isFull(villager) && kinds === 1 ? points : 0
    case 'all':
      return kinds === PEARLS.length ? points : 0
    case 'other':
      return villager.points ?? 0
  }
}

export interface RiversScore {
  /** In the order the villagers were added. */
  villagers: { pearls: number; reward: number }[]
  pearls: number
  rewards: number
  goals: number
  total: number
}

export function scoreRivers(playerId: string, state: RiversState): RiversScore {
  const villagers = inputOf(state.tribes, playerId).villagers.map((v) => ({
    pearls: v.pearls.reduce((sum, p) => sum + PEARL_POINTS[p], 0),
    reward: rewardPoints(v, playerId, state),
  }))
  const pearls = villagers.reduce((sum, v) => sum + v.pearls, 0)
  const rewards = villagers.reduce((sum, v) => sum + v.reward, 0)
  const goals = GOAL_POINTS * PEARLS.filter((color) => state.goals[color] === playerId).length
  return { villagers, pearls, rewards, goals, total: pearls + rewards + goals }
}

/** Highest total wins, and players with equal totals share the rank. */
export function rankRivers(state: RiversState): ScoredGame['results'] {
  const scored = state.playerIds.map((playerId) => ({ playerId, total: scoreRivers(playerId, state).total }))
  return scored
    .map((result) => ({ ...result, rank: 1 + scored.filter((other) => other.total > result.total).length }))
    .sort((a, b) => a.rank - b.rank)
}

/** Who has each tile. Every tile is in the game once. */
export const ownersOf = (playerIds: readonly string[], tribes: Tribes): Map<string, string> =>
  new Map(playerIds.flatMap((id) => inputOf(tribes, id).villagers.map((v): [string, string] => [v.card, id])))

/** Someone who comes back may have a tile that another player took meanwhile. The later player loses it. */
export function withoutDoubles(playerIds: readonly string[], tribes: Tribes): Tribes {
  const seen = new Set<string>()
  const kept = playerIds.filter((id) => tribes[id]).map((id): [string, RiversInput] => {
    const villagers = tribes[id].villagers.filter(({ card: cardId }) => {
      if (cardId === OTHER_CARD.id) return true
      if (seen.has(cardId)) return false
      seen.add(cardId)
      return true
    })
    return [id, { ...tribes[id], villagers }]
  })
  return { ...tribes, ...Object.fromEntries(kept) }
}

/** What was left blank although someone has a villager that counts it. */
export function missingRivers({ playerIds, tribes }: Pick<RiversState, 'playerIds' | 'tribes'>): { playerId: string; what: 'fairies' | 'camps' }[] {
  const counted = new Set(playerIds.flatMap((id) => inputOf(tribes, id).villagers.map((v) => cardOf(v).counts)))
  return (['fairies', 'camps'] as const)
    .filter((what) => counted.has(what))
    .flatMap((what) => playerIds.filter((id) => inputOf(tribes, id)[what] === null).map((playerId) => ({ playerId, what })))
}

export const hasPearls = (playerIds: readonly string[], tribes: Tribes): boolean =>
  playerIds.some((id) => inputOf(tribes, id).villagers.some((v) => v.pearls.length > 0))

type RiversCore = Pick<RiversGame, 'id' | 'completedAt' | 'updatedAt' | 'playerIds' | 'goals'>

/** The only place finished games are built, so stored results always match their villagers. */
export function buildRiversGame({ id, completedAt, updatedAt, playerIds, goals }: RiversCore, tribes: Tribes): RiversGame {
  const zero = (entry: Entry) => entry ?? 0
  const final = Object.fromEntries(
    playerIds.map((playerId): [string, RiversInput] => {
      const { villagers, fairies, camps } = inputOf(tribes, playerId)
      return [
        playerId,
        {
          villagers: villagers.map((v) => ({ ...v, points: v.card === OTHER_CARD.id ? zero(v.points) : null })),
          fairies: zero(fairies),
          camps: zero(camps),
        },
      ]
    }),
  )
  const won = { ...goals }
  for (const color of PEARLS) if (!playerIds.includes(won[color] ?? '')) won[color] = null
  const results = rankRivers({ playerIds, tribes: final, goals: won })
  return { id, completedAt, updatedAt, playerIds, tribes: final, goals: won, results, winnerIds: winnersOf(results) }
}

/** Where a player's points came from, for shared text. */
export const riversDetail =
  (state: RiversState) =>
  (playerId: string): string => {
    const { pearls, rewards, goals } = scoreRivers(playerId, state)
    return t('Pearls {pearls}, villager rewards {rewards}, goal cards {goals}', { pearls, rewards, goals })
  }
