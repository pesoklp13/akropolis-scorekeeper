import { describe, expect, it } from 'vitest'
import { shareTotalsText } from '../../src/domain/format'
import { gameSummary } from '../../src/domain/insights'
import { allGames, kindOf } from '../../src/domain/kinds'
import { isInAnyGame } from '../../src/domain/players'
import {
  canAdd, CARDS, countOf, layPearls, missingRivers, noGoals, rankRivers, rewardText, riversDetail, scoreRivers, setMushrooms, withoutDoubles,
} from '../../src/domain/rivers'
import type { AppData, Pearl, RiversDraft, RiversInput, Villager } from '../../src/domain/types'
import type { Action } from '../../src/state/reducer'
import { emptyData, parseData } from '../../src/storage/schema'
import { exportJson, exportRiversCsv, mergeData, readBackup } from '../../src/storage/transfer'
import { play, run, withPlayers } from './helpers'

const NOW = '2026-03-01T18:00:00.000Z'
const COLORS: Record<string, Pearl> = { G: 'green', B: 'blue', K: 'pink', P: 'purple', W: 'white' }
const v = (card: string, pearls = '', more: Partial<Villager> = {}): Villager => ({
  card, pearls: [...pearls].map((c) => COLORS[c]), mushrooms: 0, points: null, ...more,
})
const has = (villagers: Villager[], rest: Partial<RiversInput> = {}): RiversInput => ({ villagers, fairies: null, camps: null, ...rest })
const game = (tribes: Record<string, RiversInput>, goals = {}) => ({ playerIds: Object.keys(tribes), tribes, goals: { ...noGoals(), ...goals } })
/** The worked example in the rulebook: 35 for pearls, 29 for rewards and 4 for a goal card. */
const example = has(
  [v('start-2', 'WKBB'), v('same-6', 'BBBB'), v('each-white', 'BGW'), v('each-fairies', 'PB'), v('most-fairies', 'G')], { fairies: 2 },
)
const rewardsOf = (input: RiversInput, other = has([])) => scoreRivers('a', game({ a: input, b: other })).villagers.map((x) => x.reward)
const start: Action = { type: 'startRivers', id: 'r1', playerIds: ['a', 'b'], now: NOW }
const enter = (state: AppData, patch: Partial<RiversDraft>) =>
  run(state, { type: 'setRiversDraft', draft: { ...state.riversDraft!, ...patch } })
const goals = { ...noGoals(), blue: 'a' }
const saved = () =>
  run(enter(run(withPlayers('a', 'b'), start), { tribes: { a: example, b: has([v('start-1', 'WP')]) }, goals }), { type: 'saveRivers', now: NOW })
const copy = (data: AppData) => JSON.parse(JSON.stringify(data))

describe('12 Rivers tiles', () => {
  it('has the 30 tiles of the game', () => {
    const letters: Record<string, string> = { ...Object.fromEntries(Object.entries(COLORS).map(([a, b]) => [b, a])), any: '*' }
    const list = CARDS.map((c) => `${c.points} ${rewardText(c)} ${c.spaces.map((s) => letters[s]).join('')}`)
    expect(new Set(CARDS.map((c) => c.id)).size).toBe(30)
    expect(list).toEqual([
      ...[3, 4, 5, 6].map((n) => `${n} for all 5 colors *****`),
      ...[3, 4, 5, 6].map((n) => `${n} for 4 of the same color ****`),
      '5 if this villager is full WKBGG', '6 if this villager is full PKBBG', '7 if this villager is full PPBGG', '8 if this villager is full WKKGG',
      '2 for each white pearl BG*', '2 for each purple pearl BB*', '2 for each pink pearl WG*', '1 for each blue pearl PG*', '1 for each green pearl KB*',
      '2 for each unused fairy PPB', '1 for each camp card in hand PKB',
      '5 for the most white pearls PPK*', '6 for the most purple pearls WKB*', '6 for the most pink pearls WBB*', '7 for the most blue pearls WPG*',
      '8 for the most green pearls PKK*', '6 for the most unused fairies WWPG', '5 for the most camp cards in hand WWKG',
      '3 for each full villager WPGG', '3 for each full villager WKBB', '3 for each full villager WKKG', '3 for each full villager PPKB',
    ])
  })
  const open = (villager: Villager) => Object.entries(COLORS).filter(([, c]) => canAdd(villager, c)).map(([letter]) => letter).join('')
  it.each([
    ['start-1', '', 'GPW'], ['start-1', 'W', 'GP'], ['start-1', 'WG', 'GP'], ['start-1', 'WGG', 'P'], ['start-1', 'WGGP', ''],
    ['each-white', '', 'GBKPW'], ['each-white', 'W', 'GB'], ['each-white', 'B', 'GBKPW'], ['same-6', 'BB', 'GBKPW'], ['same-6', 'BBBB', ''],
  ])('offers on %s with %s only %s', (card, pearls, offered) => {
    expect(open(v(card, pearls))).toBe(offered)
  })
  it('lets the Mushroom fairy put one pearl anywhere, and takes it off again', () => {
    const mushroom = { mushrooms: 1 }
    expect(open(v('start-1', 'W', mushroom))).toBe('GBKPW')
    expect(open(v('start-1', 'WB', mushroom))).toBe('GP')
    expect(open(v('start-1', 'BGG', mushroom))).toBe('PW')
    expect(open(v('start-1', 'BGGP', mushroom))).toBe('')
    expect(setMushrooms(v('start-1', 'BGW', mushroom), 0)).toEqual(v('start-1', 'GW'))
    expect(setMushrooms(v('start-1', 'GW', mushroom), 0)).toEqual(v('start-1', 'GW'))
  })
  it('lets several Mushroom fairies help one villager', () => {
    const wild = v('start-1', 'BBKK', { mushrooms: 4 })
    expect(open(v('start-1', 'BB', { mushrooms: 2 }))).toBe('GPW')
    expect(open(v('start-1', 'BB', { mushrooms: 3 }))).toBe('GBKPW')
    expect(setMushrooms(wild, 2)).toEqual(v('start-1', 'BB', { mushrooms: 2 }))
    expect(setMushrooms(wild, 0)).toEqual(v('start-1'))
    // Pearls that fit without a fairy stay.
    expect(setMushrooms(v('start-1', 'BBGW', { mushrooms: 4 }), 1)).toEqual(v('start-1', 'BGW', { mushrooms: 1 }))
    // A wild pearl scores as its own color and fills the villager.
    expect(scoreRivers('a', game({ a: has([wild]), b: has([]) }))).toMatchObject({ pearls: 10, rewards: 3 })
  })
  it('puts pearls on their own color before a rainbow space', () => {
    expect(layPearls(['blue', 'green', 'any'], ['green', 'green', 'blue'], 0)).toEqual(['blue', 'green', 'green'])
    expect(layPearls(['blue', 'green', 'any'], ['pink', 'pink'], 0)).toBeNull()
  })
})

describe('12 Rivers scoring', () => {
  it('matches the example in the rulebook', () => {
    expect(scoreRivers('a', game({ a: example, b: has([], { fairies: 1 }) }, { blue: 'a' }))).toMatchObject({ pearls: 35, rewards: 29, goals: 4, total: 68 })
  })
  it.each<[string, string, number]>([
    ['same-6', 'BBBB', 6], ['same-3', 'BBB', 0], ['same-6', 'BBBW', 0], ['all-4', 'GBKPW', 4], ['all-4', 'GBKPP', 0], ['all-4', 'GBKP', 0],
    ['this-8', 'WKKGG', 8], ['this-8', 'WKKG', 0], ['start-1', 'WPGG', 3], ['start-1', 'WPG', 0],
  ])('scores %s with %s as %i', (card, pearls, points) => {
    expect(rewardsOf(has([v(card, pearls)]))).toEqual([points])
  })
  it('counts what the player has on all villagers and in hand', () => {
    const input = has([v('each-pink', 'WGK'), v('each-blue', 'K'), v('same-3', 'BB'), v('each-camps'), v('each-fairies')], { camps: 7, fairies: 3 })
    expect(rewardsOf(input)).toEqual([4, 2, 0, 7, 6])
    expect(countOf(input, 'full')).toBe(1)
  })
  it('recalculates the most as others add pearls, and gives nothing for a tie', () => {
    const input = has([v('most-green', 'G'), v('most-camps'), v('most-fairies')], { camps: 2, fairies: 1 })
    expect(rewardsOf(input)).toEqual([8, 5, 6])
    expect(rewardsOf(input, has([v('start-1', 'G')], { camps: 2, fairies: 1 }))).toEqual([0, 0, 0])
    expect(rewardsOf(has([v('most-green')]))).toEqual([0])
  })
  it('shares the rank on equal totals', () => {
    const tribes = { c: has([v('same-3', 'G')]), a: has([v('same-4', 'W')]), b: has([v('same-5', 'BK')]) }
    expect(rankRivers(game(tribes)).map((r) => [r.playerId, r.rank])).toEqual([['a', 1], ['b', 1], ['c', 3]])
  })
  it('asks only for blanks that a villager counts', () => {
    expect(missingRivers(game({ a: has([v('most-camps')], { camps: 2 }), b: has([]) }))).toEqual([{ playerId: 'b', what: 'camps' }])
  })
  it('keeps a tile with one player when someone comes back', () => {
    const tribes = { a: has([v('all-3')]), b: has([v('all-3'), v('all-4')]), gone: has([v('all-3')]) }
    expect(withoutDoubles(['a', 'b'], tribes)).toEqual({ ...tribes, b: has([v('all-4')]) })
  })
})

describe('12 Rivers games', () => {
  it('saves once, and can be corrected', () => {
    const state = saved()
    expect(state.riversDraft).toBeNull()
    expect(state.riversGames).toMatchObject([{ id: 'r1', winnerIds: ['a'], goals, tribes: { b: { fairies: 0, camps: 0 } } }])
    expect(state.riversGames[0].results.map((r) => r.total)).toEqual([68, 9])
    expect(run(state, { type: 'saveRivers', now: NOW })).toBe(state)
    const tribes = { a: has([]), b: has([v('start-1', 'W')]) }
    const fixed = run(state, { type: 'updateRiversGame', id: 'r1', tribes, goals: { ...goals, pink: 'ghost' }, now: NOW }).riversGames[0]
    expect(fixed).toMatchObject({ winnerIds: ['b'], goals })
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
    const open = enter(run(saved(), { ...start, id: 'r2' } as Action), { tribes: { a: has([v('start-3', 'WB', { mushrooms: 1 })]) } })
    expect(parseData(copy(open))).toEqual({ data: open, problems: [] })
    expect(mergeData(emptyData(), open).data).toMatchObject({ riversGames: open.riversGames, riversDraft: open.riversDraft })
    const [done] = open.riversGames
    expect(exportRiversCsv([done], open.players)).toContain('2,a,1,yes,68,35,29,4,5,3,2,8,1,1,2,2,0')
    expect(shareTotalsText('rivers', done.results, (id) => id, NOW, '', riversDetail(done))).toMatch(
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
  it('counts the Mushroom fairy of older data as one', () => {
    const now = enter(run(saved(), { ...start, id: 'r2' } as Action), { tribes: { a: has([v('start-3', 'WB', { mushrooms: 1 }), v('same-6', 'B')]) } })
    const old = JSON.parse(JSON.stringify(now), (_key, x) => {
      if (!x || typeof x !== 'object' || !('mushrooms' in x)) return x
      const { mushrooms, ...rest } = x
      return { ...rest, mushroom: mushrooms === 1 }
    })
    expect(parseData({ ...old, schemaVersion: 12 })).toEqual({ data: now, problems: [] })
  })
  it('keeps the totals of games saved before the tiles were known', () => {
    const old = (pearls: string, reward: string, more = {}) => ({ pearls: v('', pearls).pearls, full: false, reward, points: null, ...more })
    const a = { villagers: [old('BBWP', 'filled', { full: true }), old('BBBB', 'same'), old('WKG', 'white'), old('KK', 'mostPink'), old('', 'mostFairies')], fairies: 2, camps: 3, goals: 1 }
    const b = { villagers: [old('GBKPW', 'different'), old('GGKKW', 'five'), old('', 'camps'), old('W', 'other', { points: 9 })], fairies: 2, camps: 4, goals: 2 }
    const { riversGames, riversDraft, ...rest } = withPlayers('a', 'b')
    const raw = { id: 'r1', completedAt: NOW, updatedAt: NOW, playerIds: ['a', 'b'], tribes: { a, b } }
    const draft = { id: 'r2', startedAt: NOW, playerIds: ['a', 'b'], tribes: { a: { ...a, goals: null } } }
    const { data, problems } = parseData({ ...rest, schemaVersion: 9, riversGames: [raw], riversDraft: draft })
    expect(problems).toEqual([])
    // a: pearls 13 + 8 + 9 + 6, rewards 2 × 3, 6, 2 × 2 and no most, as both are level on fairies, one goal
    // b: pearls 15 + 13 + 5, rewards 5, 8, 4 and 9, two goals. Pink is 3 for each of them.
    expect(data.riversGames[0].results).toEqual([{ playerId: 'b', total: 67, rank: 1 }, { playerId: 'a', total: 56, rank: 2 }])
    expect(data.riversGames[0].goals).toEqual({ green: 'a', blue: 'b', pink: 'b', purple: null, white: null })
    expect(data.riversDraft!.tribes.a.villagers.map((x) => x.points)).toEqual([6, 6, 4, 6, 6])
    expect(parseData({ ...rest, schemaVersion: 9, riversGames: [{ ...raw, tribes: null }], riversDraft: null }).problems).toHaveLength(1)
  })
  it.each<[string, (game: any) => void]>([
    ['too many pearls', (g) => { g.tribes.a.villagers[1].pearls.push('blue') }],
    ['a pearl that does not fit', (g) => { g.tribes.b.villagers[0].pearls.push('pink') }],
    ['more Mushroom fairies than spaces', (g) => { g.tribes.b.villagers[0].mushrooms = 5 }],
    ['an unknown pearl', (g) => { g.tribes.a.villagers[0].pearls[0] = 'gold' }],
    ['an unknown tile', (g) => { g.tribes.a.villagers[0].card = 'totems' }],
    ['the same tile twice', (g) => { g.tribes.b.villagers.push(g.tribes.a.villagers[0]) }],
    ['a missing goal card', (g) => { delete g.goals.white }],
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
