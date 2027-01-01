import { describe, expect, it } from 'vitest'
import { shareTotalsText } from '../../src/domain/format'
import { gameSummary } from '../../src/domain/insights'
import { allGames, kindOf } from '../../src/domain/kinds'
import { isInAnyGame } from '../../src/domain/players'
import { isFilled, missingRivers, rankRivers, riversDetail, scoreRivers, tooManyGoals } from '../../src/domain/rivers'
import type { AppData, Pearl, Reward, RiversInput, Villager } from '../../src/domain/types'
import type { Action } from '../../src/state/reducer'
import { emptyData, parseData } from '../../src/storage/schema'
import { exportJson, exportRiversCsv, mergeData, readBackup } from '../../src/storage/transfer'
import { play, run, withPlayers } from './helpers'

const NOW = '2026-03-01T18:00:00.000Z'
const COLORS: Record<string, Pearl> = { g: 'green', b: 'blue', k: 'pink', p: 'purple', w: 'white' }
/** `v('bbw', 'white')` is a villager with two blue pearls and a white one. A `!` marks it as filled. */
const v = (pearls: string, reward: Reward, points: number | null = null): Villager => ({
  pearls: [...pearls.replace('!', '')].map((c) => COLORS[c]), full: pearls.endsWith('!'), reward, points,
})
const has = (villagers: Villager[], rest: Partial<RiversInput> = {}): RiversInput => ({ villagers, fairies: null, camps: null, goals: null, ...rest })
/** The worked example in the rulebook: 35 for pearls, 29 for rewards and 4 for a goal card. */
const example = has([v('bbwp!', 'filled'), v('bbbb', 'same'), v('wkg', 'white'), v('bb!', 'fairies'), v('g', 'mostFairies')], { fairies: 2, goals: 1 })
const rewardsOf = (input: RiversInput, other = has([])) => scoreRivers('a', ['a', 'b'], { a: input, b: other }).villagers.map((x) => x.reward)
const start: Action = { type: 'startRivers', id: 'r1', playerIds: ['a', 'b'], now: NOW }
const enter = (state: AppData, tribes: Record<string, RiversInput>) =>
  run(state, { type: 'setRiversDraft', draft: { ...state.riversDraft!, tribes } })
const saved = () =>
  run(enter(run(withPlayers('a', 'b'), start), { a: example, b: has([v('gk', 'other', 7)]) }), { type: 'saveRivers', now: NOW })
const copy = (data: AppData) => JSON.parse(JSON.stringify(data))

describe('12 Rivers scoring', () => {
  it('matches the example in the rulebook', () => {
    expect(scoreRivers('a', ['a', 'b'], { a: example, b: has([], { fairies: 1 }) })).toMatchObject({ pearls: 35, rewards: 29, goals: 4, total: 68 })
  })
  it.each<[string, Reward, number]>([
    ['bbbb', 'same', 6], ['bbbwb', 'same', 6], ['bbbw', 'same', 0], ['bbb!', 'same', 0],
    ['gbkpw', 'different', 5], ['gbkpp', 'different', 0], ['gbkp!', 'different', 0],
    ['ggkkw', 'five', 8], ['ggkk', 'five', 0],
  ])('scores %s on a tile that rewards %s with %i', (pearls, reward, points) => {
    expect(rewardsOf(has([v(pearls, reward)]))).toEqual([points])
  })
  it('counts what the player has on all tiles and in hand', () => {
    const input = has([v('ww', 'white'), v('w', 'camps'), v('', 'fairies')], { camps: 7, fairies: 3 })
    expect(rewardsOf(input)).toEqual([6, 7, 6])
  })
  it('gives nothing for a tie for the most', () => {
    const input = has([v('kk', 'mostPink'), v('', 'mostCamps'), v('', 'mostFairies')], { camps: 2, fairies: 1 })
    expect(rewardsOf(input, has([v('k', 'filled')], { camps: 1 }))).toEqual([6, 5, 6])
    expect(rewardsOf(input, has([v('k', 'filled'), v('k', 'filled')], { camps: 2, fairies: 1 }))).toEqual([0, 0, 0])
    expect(rewardsOf(has([v('', 'mostPink')]))).toEqual([0])
  })
  it('knows a filled tile, and an empty one never is', () => {
    expect([v('ggggk', 'white'), v('kkkk', 'same'), v('k!', 'white'), v('kkkk', 'white'), v('!', 'white')].map(isFilled)).toEqual([true, true, true, false, false])
  })
  it('shares the rank on equal totals', () => {
    const tribes = { a: has([v('w', 'filled')]), b: has([v('bk', 'filled')]), c: has([v('g', 'filled')]) }
    expect(rankRivers(['c', 'a', 'b'], tribes).map((r) => [r.playerId, r.rank])).toEqual([['a', 1], ['b', 1], ['c', 3]])
  })
  it('asks only for blanks that a villager counts, and notices too many goal cards', () => {
    const tribes = { a: has([v('w', 'mostCamps')], { camps: 2, goals: 3 }), b: has([], { goals: 3 }) }
    expect(missingRivers(['a', 'b'], tribes)).toEqual([{ playerId: 'b', what: 'camps' }])
    expect(tooManyGoals(['a', 'b'], tribes)).toBe(true)
    expect(tooManyGoals(['a'], tribes)).toBe(false)
  })
})

describe('12 Rivers games', () => {
  it('saves once, and can be corrected', () => {
    const state = saved()
    expect(state.riversDraft).toBeNull()
    expect(state.riversGames).toMatchObject([{ id: 'r1', winnerIds: ['a'], tribes: { b: { fairies: 0, camps: 0, goals: 0 } } }])
    expect(state.riversGames[0].results.map((r) => r.total)).toEqual([68, 11])
    expect(run(state, { type: 'saveRivers', now: NOW })).toBe(state)
    const tribes = { ...state.riversGames[0].tribes, b: has([v('w', 'other', 90)]) }
    expect(run(state, { type: 'updateRiversGame', id: 'r1', tribes, now: NOW }).riversGames[0].winnerIds).toEqual(['b'])
    expect(run(state, { type: 'deleteGame', id: 'r1' }).riversGames).toEqual([])
  })
  it('is told apart from the other games, and has records', () => {
    const state = play(saved(), 'x', NOW, { a: [1, 0], b: [2, 0] })
    expect(allGames(state).map(kindOf)).toEqual(['akropolis', 'rivers'])
    expect(gameSummary(state.riversGames)!.scores!.best).toMatchObject({ value: 68, playerIds: ['a'] })
    expect(isInAnyGame(run(withPlayers('a', 'b'), start), 'a')).toBe(true)
  })
})

describe('12 Rivers data', () => {
  it('round-trips, merges, exports and shares', () => {
    const open = enter(run(saved(), { ...start, id: 'r2' } as Action), { a: has([v('w', 'other')]) })
    expect(parseData(copy(open))).toEqual({ data: open, problems: [] })
    expect(mergeData(emptyData(), open).data).toMatchObject({ riversGames: open.riversGames, riversDraft: open.riversDraft })
    const [game] = open.riversGames
    expect(exportRiversCsv([game], open.players)).toContain('2,a,1,yes,68,35,29,4,5,3,2,8,1,1,2,2,0')
    expect(shareTotalsText('rivers', game.results, (id) => id, NOW, '', riversDetail(game))).toMatch(
      /^12 Rivers, .*\nWinner: a\n\n1\. a: 68 points\n {3}Pearls 35, villager rewards 29, goal cards 4\n/,
    )
  })
  it('upgrades data from before 12 Rivers without losing anything', () => {
    const { riversGames, riversDraft, ...old } = play(withPlayers('a', 'b'), 'x', NOW, { a: [3, 1], b: [4, 2] })
    const { lastRiversPlayerIds, ...preferences } = old.preferences
    const { data, problems } = parseData({ ...old, schemaVersion: 8, preferences })
    expect(problems).toEqual([])
    expect(data).toEqual({ ...old, riversGames, riversDraft, preferences: { ...preferences, lastRiversPlayerIds } })
  })
  it.each<[string, (game: any) => void]>([
    ['six pearls', (g) => { g.tribes.a.villagers[1].pearls.push('blue', 'blue') }],
    ['an unknown pearl', (g) => { g.tribes.a.villagers[0].pearls[0] = 'gold' }],
    ['an unknown reward', (g) => { g.tribes.a.villagers[0].reward = 'totems' }],
    ['negative camp cards', (g) => { g.tribes.a.camps = -1 }],
    ['a player without villagers', (g) => { delete g.tribes.b }],
    ['an unknown player', (g) => { g.playerIds = ['a', 'ghost'] }],
  ])('refuses a backup with %s', (_label, change) => {
    const data = JSON.parse(exportJson(saved(), NOW))
    expect(readBackup(JSON.stringify(data)).ok).toBe(true)
    change(data.riversGames[0])
    expect(readBackup(JSON.stringify(data)).ok).toBe(false)
  })
})
