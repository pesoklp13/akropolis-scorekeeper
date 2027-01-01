import { winnersOf } from './scoring'
import {
  MASCOTS,
  MAX_TICKET_PLAYERS,
  RACE_COUNT,
  type HotBet,
  type HotBets,
  type HotDraft,
  type HotGame,
  type HotMode,
  type HotRace,
  type Mascot,
} from './types'
import { lazy, t } from '../i18n'

/** Shared pots without tickets: what each finishing place and the side bet pay in total. */
export const PLACE_POTS = [18, 12, 6]
export const SIDE_POT = 18
export const START_MONEY: Record<HotMode, number> = { tickets: 10, pots: 0 }
export const PLACE_NAMES = lazy(['1st', '2nd', '3rd', '4th'])

export const BET_NAMES = lazy({
  gobbler: 'Gobbler',
  hurley: 'Hurley',
  dangle: 'Dangle',
  mum: 'Mum',
  yes: 'Yes',
  no: 'No',
})
export const isSideBet = (bet: HotBet): bet is 'yes' | 'no' => bet === 'yes' || bet === 'no'
/** For lists where a bare "Yes" would not say what it answers. */
export const betName = (bet: HotBet) => (isSideBet(bet) ? t('Side bet: {bet}', { bet: BET_NAMES[bet] }) : BET_NAMES[bet])

/** For example "Dangle ×2, Side bet: Yes". Empty when there are no bets. */
export const betSummary = ({ picks, double }: HotBets): string =>
  picks.flatMap((bet, slot) => (bet ? [betName(bet) + (double === slot ? ' ×2' : '')] : [])).join(', ')

export const defaultMode = (playerCount: number): HotMode => (playerCount > MAX_TICKET_PLAYERS ? 'pots' : 'tickets')

/** Everyone places two bets. With real tickets, two players take three each. */
export const slotsFor = (mode: HotMode, playerCount: number): number =>
  mode === 'tickets' && playerCount === 2 ? 3 : 2

export const newRace = (mode: HotMode, playerCount: number): HotRace => ({
  slots: slotsFor(mode, playerCount),
  bets: {},
  order: [],
  side: null,
})

export const noBets = (slots: number): HotBets => ({
  picks: Array(slots).fill(null),
  double: null,
  paid: Array(slots).fill(null),
})

export const betsOf = (race: HotRace, playerId: string): HotBets =>
  Object.hasOwn(race.bets, playerId) ? race.bets[playerId] : noBets(race.slots)

/** In the last race everyone also chooses which bet pays double. */
export const isLastRace = (index: number) => index === RACE_COUNT - 1

export function betState({ picks, double }: HotBets, last: boolean): 'none' | 'part' | 'full' {
  const placed = picks.filter((bet) => bet !== null).length
  if (placed === 0) return 'none'
  return placed === picks.length && (!last || double !== null) ? 'full' : 'part'
}

export const hasResult = (race: HotRace) => race.order.length === MASCOTS.length - 1 && race.side !== null

/** Someone who joined after a race has no bets in it, so only half-placed bets are a problem. */
export const isRaceComplete = (race: HotRace, index: number) =>
  hasResult(race) && Object.values(race.bets).every((bets) => betState(bets, isLastRace(index)) !== 'part')

/** Places the first three mascots one by one. A placed mascot is taken out again. */
export const togglePlace = (order: Mascot[], mascot: Mascot): Mascot[] => {
  if (order.includes(mascot)) return order.filter((m) => m !== mascot)
  return order.length < MASCOTS.length - 1 ? [...order, mascot] : order
}

/** 0 for first place. The fourth place follows from the other three. */
export function placeOf(order: Mascot[], mascot: Mascot): number | null {
  const place = order.indexOf(mascot)
  if (place >= 0) return place
  return order.length === MASCOTS.length - 1 ? order.length : null
}

/** The first three places win, and so does the right side of the side bet. */
export const isWon = (race: HotRace, bet: HotBet): boolean =>
  isSideBet(bet) ? race.side === bet : race.order.includes(bet)

export function setPick(bets: HotBets, slot: number, bet: HotBet): HotBets {
  // Tapping the same bet again takes it back.
  const next = bets.picks[slot] === bet ? null : bet
  return {
    picks: bets.picks.with(slot, next),
    double: next === null && bets.double === slot ? null : bets.double,
    // The amount belonged to the other ticket.
    paid: bets.paid.with(slot, null),
  }
}

/** What one bet pays. Only a wrong side bet on a real ticket can be negative. */
export function payout(mode: HotMode, race: HotRace, playerId: string, slot: number): number {
  const { picks, double, paid } = betsOf(race, playerId)
  const bet = picks[slot]
  if (!bet || !hasResult(race)) return 0
  const factor = double === slot ? 2 : 1
  const won = isWon(race, bet)
  if (mode === 'tickets') {
    const amount = factor * (paid[slot] ?? 0)
    if (won) return amount
    return isSideBet(bet) && amount > 0 ? -amount : 0
  }
  if (!won) return 0
  const pot = isSideBet(bet) ? SIDE_POT : PLACE_POTS[race.order.indexOf(bet)]
  const sharing = Object.values(race.bets).filter((other) => other.picks[slot] === bet).length
  return factor * Math.floor(pot / sharing)
}

/** A player's money after these races, and how much each race changed it. */
export function hotMoney(mode: HotMode, races: readonly HotRace[], playerId: string) {
  let total = START_MONEY[mode]
  const changes = races.map((race) => {
    const before = total
    const won = betsOf(race, playerId).picks.reduce((sum, _, slot) => sum + payout(mode, race, playerId, slot), 0)
    // Nobody can owe money.
    total = Math.max(0, total + won)
    return total - before
  })
  return { total, changes }
}

/** Most money wins. The rules have no tie-breaker, so equal totals share the rank. */
export function rankHot(playerIds: readonly string[], mode: HotMode, races: readonly HotRace[]): HotGame['results'] {
  const scored = playerIds.map((playerId) => ({ playerId, total: hotMoney(mode, races, playerId).total }))
  return scored
    .map((result) => ({ ...result, rank: 1 + scored.filter((other) => other.total > result.total).length }))
    .sort((a, b) => a.rank - b.rank)
}

export const isHotOver = ({ races }: Pick<HotDraft, 'races'>) => races.length === RACE_COUNT

/** Changes who plays. Finished races keep every bet, because the pots were split with them. */
export function withHotPlayers(draft: HotDraft, playerIds: string[]): HotDraft {
  const slots = slotsFor(draft.mode, playerIds.length)
  const resize = <T,>(list: (T | null)[]) => Array.from({ length: slots }, (_, i) => list[i] ?? null)
  const bets = Object.fromEntries(
    playerIds
      .filter((id) => Object.hasOwn(draft.entry.bets, id))
      .map((id) => {
        const { picks, double, paid } = draft.entry.bets[id]
        return [id, { picks: resize(picks), double: double !== null && double < slots ? double : null, paid: resize(paid) }]
      }),
  )
  return { ...draft, playerIds, entry: { ...draft.entry, slots, bets } }
}

type HotCore = Pick<HotGame, 'id' | 'completedAt' | 'updatedAt' | 'playerIds' | 'mode'>

/** The only place finished games are built, so stored results always match their races. */
export function buildHotGame(core: HotCore, races: HotRace[]): HotGame {
  const results = rankHot(core.playerIds, core.mode, races)
  return {
    id: core.id,
    completedAt: core.completedAt,
    updatedAt: core.updatedAt,
    playerIds: core.playerIds,
    mode: core.mode,
    races,
    results,
    winnerIds: winnersOf(results),
  }
}
