import { winnersOf } from './scoring'
import { MAX_PEARLS, PEARLS, type Pearl, type Reward, type RiversGame, type RiversInput, type ScoredGame, type Villager } from './types'

/** What a pearl is worth on a villager. Pearls left on the alpaca score nothing, so they are never entered. */
export const PEARL_POINTS: Record<Pearl, number> = { green: 1, blue: 2, pink: 3, purple: 4, white: 5 }
export const PEARL_NAMES: Record<Pearl, string> = { green: 'Green', blue: 'Blue', pink: 'Pink', purple: 'Purple', white: 'White' }
export const GOAL_POINTS = 4
export const GOAL_CARDS = 5
export const MAX_VILLAGERS = 30

/** `here` rewards look at their own tile only. The others count everything the player has. */
export const REWARDS: Record<Reward, { points: number; text: string; here: boolean }> = {
  filled: { points: 3, text: 'for each filled villager', here: false },
  white: { points: 2, text: 'for each white pearl', here: false },
  fairies: { points: 2, text: 'for each unused fairy', here: false },
  camps: { points: 1, text: 'for each camp card in hand', here: false },
  mostFairies: { points: 6, text: 'for the most unused fairies', here: false },
  mostPink: { points: 6, text: 'for the most pink pearls', here: false },
  mostCamps: { points: 5, text: 'for the most camp cards in hand', here: false },
  five: { points: 8, text: 'for the 5 pearls shown on the tile', here: true },
  same: { points: 6, text: 'for 4 pearls of one color', here: true },
  different: { points: 5, text: 'for 5 different colors', here: true },
  other: { points: 0, text: 'Something else', here: false },
}

export const rewardText = (reward: Reward): string =>
  reward === 'other' ? 'Something else' : `${REWARDS[reward].points} ${REWARDS[reward].text}`

export const newVillager = (reward: Reward): Villager => ({ pearls: [], full: false, reward, points: null })
/** Everyone starts with a villager that scores the filled ones. */
export const emptyRiversInput = (): RiversInput => ({ villagers: [newVillager('filled')], fairies: null, camps: null, goals: null })

const mostOfOneColor = (pearls: readonly Pearl[]) => Math.max(...PEARLS.map((color) => pearls.filter((p) => p === color).length))

/** Filled for sure, whatever the player marked: five pearls fit no more, and four of a kind is what that tile asks for. */
export const isSurelyFilled = ({ pearls, reward }: Villager): boolean =>
  pearls.length >= MAX_PEARLS || (reward === 'same' && mostOfOneColor(pearls) >= 4)
export const isFilled = (villager: Villager): boolean =>
  isSurelyFilled(villager) || (villager.full && villager.pearls.length > 0)

const pearlsOf = (input: RiversInput, color: Pearl) =>
  input.villagers.reduce((sum, { pearls }) => sum + pearls.filter((p) => p === color).length, 0)
const pearlPoints = (pearls: readonly Pearl[]) => pearls.reduce((sum, p) => sum + PEARL_POINTS[p], 0)

function rewardPoints(villager: Villager, own: RiversInput, others: readonly RiversInput[]): number {
  const { reward, pearls } = villager
  const { points } = REWARDS[reward]
  /** A tie for the most gives nobody the points. */
  const ifMost = (count: (input: RiversInput) => number) =>
    others.every((other) => count(own) > count(other)) ? points : 0
  switch (reward) {
    case 'filled':
      return points * own.villagers.filter(isFilled).length
    case 'white':
      return points * pearlsOf(own, 'white')
    case 'fairies':
      return points * (own.fairies ?? 0)
    case 'camps':
      return points * (own.camps ?? 0)
    case 'mostFairies':
      return ifMost((input) => input.fairies ?? 0)
    case 'mostPink':
      return ifMost((input) => pearlsOf(input, 'pink'))
    case 'mostCamps':
      return ifMost((input) => input.camps ?? 0)
    case 'five':
      return pearls.length >= MAX_PEARLS ? points : 0
    case 'same':
      return mostOfOneColor(pearls) >= 4 ? points : 0
    case 'different':
      return new Set(pearls).size === PEARLS.length ? points : 0
    case 'other':
      return villager.points ?? 0
  }
}

export interface RiversScore {
  /** In the order the villagers were entered. */
  villagers: { pearls: number; reward: number }[]
  pearls: number
  rewards: number
  goals: number
  total: number
}

type Tribes = Record<string, RiversInput>
export const inputOf = (tribes: Tribes, id: string): RiversInput => tribes[id] ?? emptyRiversInput()

/** Some rewards compare players, so a score needs everyone's tiles. */
export function scoreRivers(playerId: string, playerIds: readonly string[], tribes: Tribes): RiversScore {
  const own = inputOf(tribes, playerId)
  const others = playerIds.filter((id) => id !== playerId).map((id) => inputOf(tribes, id))
  const villagers = own.villagers.map((v) => ({ pearls: pearlPoints(v.pearls), reward: rewardPoints(v, own, others) }))
  const pearls = villagers.reduce((sum, v) => sum + v.pearls, 0)
  const rewards = villagers.reduce((sum, v) => sum + v.reward, 0)
  const goals = GOAL_POINTS * (own.goals ?? 0)
  return { villagers, pearls, rewards, goals, total: pearls + rewards + goals }
}

/** Highest total wins, and players with equal totals share the rank. */
export function rankRivers(playerIds: readonly string[], tribes: Tribes): ScoredGame['results'] {
  const scored = playerIds.map((playerId) => ({ playerId, total: scoreRivers(playerId, playerIds, tribes).total }))
  return scored
    .map((result) => ({ ...result, rank: 1 + scored.filter((other) => other.total > result.total).length }))
    .sort((a, b) => a.rank - b.rank)
}

/** What was left blank although someone has a villager that counts it. */
export function missingRivers(playerIds: readonly string[], tribes: Tribes): { playerId: string; what: 'fairies' | 'camps' }[] {
  const inputs = playerIds.map((id) => inputOf(tribes, id))
  const counts = (...rewards: Reward[]) => inputs.some((input) => input.villagers.some((v) => rewards.includes(v.reward)))
  const wanted = [
    ...(counts('fairies', 'mostFairies') ? (['fairies'] as const) : []),
    ...(counts('camps', 'mostCamps') ? (['camps'] as const) : []),
  ]
  return wanted.flatMap((what) => playerIds.filter((_, i) => inputs[i][what] === null).map((playerId) => ({ playerId, what })))
}

export const hasPearls = (playerIds: readonly string[], tribes: Tribes): boolean =>
  playerIds.some((id) => inputOf(tribes, id).villagers.some((v) => v.pearls.length > 0))

/** More goal cards than the game has, which means a typing mistake. */
export const tooManyGoals = (playerIds: readonly string[], tribes: Tribes): boolean =>
  playerIds.reduce((sum, id) => sum + (inputOf(tribes, id).goals ?? 0), 0) > GOAL_CARDS

type RiversCore = Pick<RiversGame, 'id' | 'completedAt' | 'updatedAt' | 'playerIds'>

/** The only place finished games are built, so stored results always match their villagers. */
export function buildRiversGame({ id, completedAt, updatedAt, playerIds }: RiversCore, tribes: Tribes): RiversGame {
  const final = Object.fromEntries(
    playerIds.map((playerId): [string, RiversInput] => {
      const { villagers, fairies, camps, goals } = inputOf(tribes, playerId)
      return [
        playerId,
        {
          villagers: villagers.map((v) => ({ ...v, points: v.reward === 'other' ? (v.points ?? 0) : null })),
          fairies: fairies ?? 0,
          camps: camps ?? 0,
          goals: goals ?? 0,
        },
      ]
    }),
  )
  const results = rankRivers(playerIds, final)
  return { id, completedAt, updatedAt, playerIds, tribes: final, results, winnerIds: winnersOf(results) }
}

/** Where a player's points came from, for shared text. */
export const riversDetail =
  ({ playerIds, tribes }: Pick<RiversGame, 'playerIds' | 'tribes'>) =>
  (playerId: string): string => {
    const { pearls, rewards, goals } = scoreRivers(playerId, playerIds, tribes)
    return `Pearls ${pearls}, villager rewards ${rewards}, goal cards ${goals}`
  }
