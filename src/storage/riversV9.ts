import type { Pearl } from '../domain/types'

/**
 * Version 9 knew rewards of 12 Rivers but not the tiles, so what a villager gave is worked out here once,
 * by the rules of that version, and kept as typed points. Totals stay as they were. Do not change this.
 */
type Json = Record<string, unknown>
interface OldVillager { pearls: Pearl[]; full: boolean; reward: string; points: number | null }
interface OldInput { villagers: OldVillager[]; fairies: number | null; camps: number | null; goals: number | null }

const COLORS: readonly Pearl[] = ['green', 'blue', 'pink', 'purple', 'white']
const sameColor = (pearls: Pearl[]) => Math.max(...COLORS.map((c) => pearls.filter((p) => p === c).length))
const filled = (v: OldVillager) =>
  v.pearls.length >= 5 || (v.reward === 'same' && sameColor(v.pearls) >= 4) || (v.full && v.pearls.length > 0)
const pearlsOf = (input: OldInput, color: Pearl) => input.villagers.flatMap((v) => v.pearls).filter((p) => p === color).length

function oldReward(v: OldVillager, own: OldInput, others: OldInput[]): number {
  const most = (points: number, count: (input: OldInput) => number) => (others.every((o) => count(own) > count(o)) ? points : 0)
  switch (v.reward) {
    case 'filled': return 3 * own.villagers.filter(filled).length
    case 'white': return 2 * pearlsOf(own, 'white')
    case 'fairies': return 2 * (own.fairies ?? 0)
    case 'camps': return own.camps ?? 0
    case 'mostFairies': return most(6, (input) => input.fairies ?? 0)
    case 'mostPink': return most(6, (input) => pearlsOf(input, 'pink'))
    case 'mostCamps': return most(5, (input) => input.camps ?? 0)
    case 'five': return v.pearls.length >= 5 ? 8 : 0
    case 'same': return sameColor(v.pearls) >= 4 ? 6 : 0
    case 'different': return new Set(v.pearls).size === 5 ? 5 : 0
    default: return v.points ?? 0
  }
}

/** Converts a game or draft. Anything damaged is left as it is, for the parser to report. */
export function upgradeRivers(x: unknown): unknown {
  try {
    const { tribes, playerIds, ...rest } = x as Json & { tribes: Record<string, OldInput>; playerIds: string[] }
    const goals: Record<Pearl, string | null> = { green: null, blue: null, pink: null, purple: null, white: null }
    // Only the number of goal cards was known, so the colors are handed out in order.
    const free = [...COLORS]
    const upgraded = Object.entries(tribes).map(([id, own]) => {
      const playing = playerIds.includes(id)
      const others = playerIds.filter((p) => p !== id && tribes[p]).map((p) => tribes[p])
      const villagers = own.villagers.map((v) => ({ card: 'other', pearls: v.pearls, mushroom: false, points: oldReward(v, own, others) }))
      let cards = playing ? (own.goals ?? 0) : 0
      for (; cards > 0 && free.length > 0; cards -= 1) goals[free.shift()!] = id
      if (cards > 0) villagers.push({ card: 'other', pearls: [], mushroom: false, points: 4 * cards })
      return [id, { villagers, fairies: own.fairies, camps: own.camps }]
    })
    return { ...rest, playerIds, tribes: Object.fromEntries(upgraded), goals }
  } catch {
    return x
  }
}
