import { describe, expect, it } from 'vitest'
import { shareTotalsText } from '../../src/domain/format'
import { betState, hotMoney, payout, placeOf, rankHot, setPick, slotsFor, togglePlace } from '../../src/domain/hot'
import { allGames, kindOf } from '../../src/domain/kinds'
import { isInAnyGame } from '../../src/domain/players'
import { gameStats, leaderboard } from '../../src/domain/stats'
import type { AppData, HotBet, HotBets, HotMode, HotRace, Mascot } from '../../src/domain/types'
import type { Action } from '../../src/state/reducer'
import { emptyData, parseData } from '../../src/storage/schema'
import { exportHotCsv, exportJson, mergeData, readBackup } from '../../src/storage/transfer'
import { play, run, withPlayers } from './helpers'

const NOW = '2026-03-01T18:00:00.000Z'
const ORDER: Mascot[] = ['dangle', 'gobbler', 'mum']
const bets = (picks: HotBet[], double: number | null = null, paid: (number | null)[] = picks.map(() => null)): HotBets =>
  ({ picks, double, paid })
const race = (all: Record<string, HotBets>, order = ORDER, side: 'yes' | 'no' = 'yes', slots = 2): HotRace =>
  ({ slots, bets: all, order, side })
const start = (playerIds: string[], mode: HotMode = 'pots'): Action =>
  ({ type: 'startHot', id: 'h1', playerIds, mode, now: NOW })
const playRace = (value: HotRace): Action[] => [{ type: 'setHotEntry', race: value }, { type: 'addHotRace' }]

const first = race({ a: bets(['dangle', 'yes']), b: bets(['hurley', 'no']) })
const final = race({ a: bets(['hurley', 'no'], 0), b: bets(['mum', 'yes'], 1) })
const saved = () =>
  run(withPlayers('a', 'b'), start(['a', 'b']), ...playRace(first), ...playRace(first), ...playRace(final), { type: 'saveHot', now: NOW })

describe('Hot Streak shared pots', () => {
  it('splits every pot between those who bet on it, rounded down', () => {
    const five = Object.fromEntries(['a', 'b', 'c', 'd', 'e'].map((id) => [id, bets(['dangle', 'yes'])]))
    const r = race({ ...five, f: bets(['gobbler', 'no']), g: bets(['mum', 'no']), h: bets(['hurley', 'no']) })
    const paid = (id: string) => [payout('pots', r, id, 0), payout('pots', r, id, 1)]
    expect(paid('a')).toEqual([3, 3])
    expect(paid('f')).toEqual([12, 0])
    expect(paid('g')).toEqual([6, 0])
    expect(paid('h')).toEqual([0, 0])
  })
  it('doubles the chosen share only', () => {
    const r = race({ a: bets(['dangle', 'yes'], 0), b: bets(['dangle', 'yes'], 1) })
    expect(payout('pots', r, 'a', 0)).toBe(18)
    expect(payout('pots', r, 'a', 1)).toBe(9)
    expect(payout('pots', r, 'b', 1)).toBe(18)
  })
  it('pays nothing before the result is complete or to someone without bets', () => {
    expect(payout('pots', { ...first, side: null }, 'a', 0)).toBe(0)
    expect(hotMoney('pots', [first], 'ghost')).toEqual({ total: 0, changes: [0] })
  })
})

describe('Hot Streak tickets', () => {
  it('starts with $10, pays winners, and takes money for a wrong side bet', () => {
    const r = race({ a: bets(['dangle', 'no'], null, [11, 4]), b: bets(['hurley', 'yes'], null, [5, 2]) })
    expect(hotMoney('tickets', [r], 'a')).toEqual({ total: 17, changes: [7] })
    // Fourth place pays nothing, whatever was typed.
    expect(hotMoney('tickets', [r], 'b')).toEqual({ total: 12, changes: [2] })
  })
  it('doubles a loss too, but nobody goes below zero', () => {
    const lost = race({ a: bets(['hurley', 'no'], 1, [null, 7]) })
    const won = race({ a: bets(['dangle', 'yes'], null, [3, null]) })
    expect(hotMoney('tickets', [lost, won], 'a')).toEqual({ total: 3, changes: [-10, 3] })
  })
  it('gives two players three tickets', () => {
    expect([slotsFor('tickets', 2), slotsFor('tickets', 3), slotsFor('pots', 2)]).toEqual([3, 2, 2])
  })
})

describe('Hot Streak betting', () => {
  it('needs a doubled bet in the last race only', () => {
    expect(betState(bets(['dangle', 'yes']), false)).toBe('full')
    expect(betState(bets(['dangle', 'yes']), true)).toBe('part')
  })
  it('forgets the amount and the doubling with the bet', () => {
    expect(setPick(bets(['dangle', 'yes'], 0, [5, 2]), 0, 'dangle')).toEqual({ picks: [null, 'yes'], double: null, paid: [null, 2] })
    expect(setPick(bets(['dangle', 'yes'], 0, [5, 2]), 0, 'mum')).toEqual({ picks: ['mum', 'yes'], double: 0, paid: [null, 2] })
  })
  it('works out fourth place from the first three', () => {
    expect(placeOf(['dangle', 'mum'], 'hurley')).toBeNull()
    expect(placeOf(ORDER, 'hurley')).toBe(3)
    expect(togglePlace(ORDER, 'hurley')).toEqual(ORDER)
    expect(togglePlace(ORDER, 'dangle')).toEqual(['gobbler', 'mum'])
  })
  it('ranks the most money first and shares ties', () => {
    const r = race({ a: bets(['hurley', 'no']), b: bets(['dangle', 'no']), c: bets(['hurley', 'yes']) })
    expect(rankHot(['a', 'b', 'c'], 'pots', [r])).toEqual([
      { playerId: 'b', total: 18, rank: 1 },
      { playerId: 'c', total: 18, rank: 1 },
      { playerId: 'a', total: 0, rank: 3 },
    ])
  })
})

describe('Hot Streak game', () => {
  it('saves once after three races, and highest money wins', () => {
    const state = saved()
    expect(state.hotDraft).toBeNull()
    expect(state.hotGames).toMatchObject([{ id: 'h1', winnerIds: ['a'], results: [{ playerId: 'a', total: 72 }, { playerId: 'b', total: 42 }] }])
    expect(run(state, { type: 'saveHot', now: NOW })).toBe(state)
    expect(allGames(state).map(kindOf)).toEqual(['hot'])
  })
  it('does not add an unfinished race or a fourth one, or save early', () => {
    const open = run(withPlayers('a', 'b'), start(['a', 'b']), ...playRace({ ...first, side: null }))
    expect(open.hotDraft?.races).toEqual([])
    expect(run(open, { type: 'saveHot', now: NOW }).hotGames).toEqual([])
    const noDouble = run(withPlayers('a', 'b'), start(['a', 'b']), ...playRace(first), ...playRace(first), ...playRace(first))
    expect(noDouble.hotDraft?.races).toHaveLength(2)
    const over = run(noDouble, ...playRace(final), ...playRace(final))
    expect(over.hotDraft?.races).toHaveLength(3)
  })
  it('keeps earlier pots as they were split when someone leaves, and restores their money', () => {
    const all = race({ a: bets(['dangle', 'yes']), b: bets(['dangle', 'no']), c: bets(['dangle', 'yes']) })
    const left = run(
      withPlayers('a', 'b', 'c'), start(['a', 'b', 'c']), ...playRace(all),
      { type: 'setHotEntry', race: all }, { type: 'setHotPlayers', playerIds: ['a', 'b'] },
    )
    expect(Object.keys(left.hotDraft!.entry.bets)).toEqual(['a', 'b'])
    expect(hotMoney('pots', left.hotDraft!.races, 'a').total).toBe(15)
    expect(parseData(JSON.parse(JSON.stringify(left)))).toEqual({ data: left, problems: [] })
    const back = run(left, { type: 'setHotPlayers', playerIds: ['a', 'b', 'c'] })
    expect(hotMoney('pots', back.hotDraft!.races, 'c').total).toBe(15)
  })
  it('changes the number of tickets with the number of players', () => {
    const three = race({ a: bets(['dangle', 'yes', 'mum'], 2, [1, 2, 3]) }, [], 'yes', 3)
    const state = run(
      withPlayers('a', 'b', 'c'), start(['a', 'b'], 'tickets'), { type: 'setHotEntry', race: { ...three, side: null } },
      { type: 'setHotPlayers', playerIds: ['a', 'b', 'c'] },
    )
    expect(state.hotDraft?.entry).toMatchObject({ slots: 2, bets: { a: bets(['dangle', 'yes'], null, [1, 2]) } })
    expect(parseData(JSON.parse(JSON.stringify(state)))).toEqual({ data: state, problems: [] })
  })
  it('recalculates an edited game, deletes it, and leaves other games alone', () => {
    const mixed = play(saved(), 'g1', NOW, { a: [30, 0], b: [40, 0] })
    const swapped = race({ a: bets(['hurley', 'no']), b: bets(['dangle', 'yes']) })
    const edited = run(mixed, { type: 'updateHotGame', id: 'h1', races: [swapped, swapped, final], now: NOW })
    expect(edited.hotGames[0].winnerIds).toEqual(['b'])
    const deleted = run(edited, { type: 'deleteGame', id: 'h1' })
    expect([deleted.hotGames.length, deleted.games.length]).toEqual([0, 1])
  })
  it('keeps the profile of a player who only played Hot Streak', () => {
    expect(isInAnyGame(saved(), 'a')).toBe(true)
    expect(isInAnyGame(run(withPlayers('a', 'b'), start(['a', 'b'])), 'a')).toBe(true)
  })
  it('counts the most money as the best result', () => {
    const { players, hotGames } = saved()
    expect(gameStats('a', hotGames)).toMatchObject({ wins: 1, highest: 72 })
    const rows = leaderboard(players, hotGames, { playerCount: null, sortBy: 'winRate', descending: true })
    expect(rows.map((r) => r.player.id)).toEqual(['a', 'b'])
  })
})

describe('Hot Streak data', () => {
  it('round-trips saved and unfinished games', () => {
    const state = run(saved(), { ...start(['a', 'b']), id: 'h2' } as Action, ...playRace(first))
    expect(parseData(JSON.parse(JSON.stringify(state)))).toEqual({ data: state, problems: [] })
  })
  it('upgrades data from before Hot Streak without losing anything', () => {
    const { hotGames, hotDraft, ...old } = play(withPlayers('a', 'b'), 'g1', NOW, { a: [30, 1], b: [40, 2] })
    const { lastHotPlayerIds, ...preferences } = old.preferences
    const { data, problems } = parseData({ ...old, schemaVersion: 2, preferences })
    expect(problems).toEqual([])
    expect(data).toEqual({ ...old, hotGames, hotDraft, preferences: { ...preferences, lastHotPlayerIds } })
  })
  it.each<[string, (game: any) => void]>([
    ['two races', (g) => { g.races.pop() }],
    ['an unknown mascot', (g) => { g.races[0].bets.a.picks[0] = 'pickle' }],
    ['a side bet in place of the mascot', (g) => { g.races[0].bets.a.picks[0] = 'yes' }],
    ['half a bet', (g) => { g.races[0].bets.a.picks[0] = null }],
    ['a doubled bet in the first race', (g) => { g.races[0].bets.a.double = 0 }],
    ['the same mascot twice', (g) => { g.races[0].order = ['mum', 'mum', 'dangle'] }],
    ['no side bet result', (g) => { g.races[0].side = null }],
    ['negative amounts', (g) => { g.races[0].bets.a.paid[0] = -1 }],
    ['an unknown player', (g) => { g.playerIds = ['a', 'ghost'] }],
    ['another way of betting', (g) => { g.mode = 'cards' }],
  ])('refuses a backup with %s', (_label, change) => {
    const data = JSON.parse(exportJson(saved(), NOW))
    change(data.hotGames[0])
    expect(readBackup(JSON.stringify(data)).ok).toBe(false)
  })
  it('merges, and drops an unfinished game that the other side already saved', () => {
    const merged = mergeData(emptyData(), saved())
    expect([merged.addedPlayers, merged.addedGames]).toEqual([2, 1])
    const draft: AppData = run(withPlayers('a', 'b'), start(['a', 'b']))
    expect(mergeData(draft, saved()).data.hotDraft).toBeNull()
  })
  it('writes the bets and money of every race to CSV, and dollars to the shared text', () => {
    const { hotGames, players } = saved()
    const lines = exportHotCsv(hotGames, players).trim().split('\r\n')
    expect(lines).toHaveLength(3)
    expect(lines[1]).toContain('pots,a,1,yes,72,"Dangle, Side bet: Yes",36')
    expect(lines[2]).toContain('"Mum, Side bet: Yes ×2",42')
    expect(shareTotalsText('hot', hotGames[0].results, (id) => id, NOW)).toContain('1. a: $72')
  })
})
