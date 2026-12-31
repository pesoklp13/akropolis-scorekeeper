import { describe, expect, it } from 'vitest'
import { shareTotalsText } from '../../src/domain/format'
import { gaudiDetail, missingGaudi, rankGaudi, scoreGaudi } from '../../src/domain/gaudi'
import { gameSummary } from '../../src/domain/insights'
import { allGames, kindOf } from '../../src/domain/kinds'
import { isInAnyGame } from '../../src/domain/players'
import type { AppData, Entry, GaudiInput } from '../../src/domain/types'
import type { Action } from '../../src/state/reducer'
import { emptyData, parseData } from '../../src/storage/schema'
import { exportGaudiCsv, exportJson, mergeData, readBackup } from '../../src/storage/transfer'
import { play, run, withPlayers } from './helpers'

const NOW = '2026-03-01T18:00:00.000Z'
const input = (nature: Entry, catalonia: Entry, religion: Entry, ...groups: Entry[]): GaudiInput => ({
  tracks: { nature, catalonia, religion },
  groups: [0, 1, 2].map((i) => groups[i] ?? null),
})
const start: Action = { type: 'startGaudi', id: 'g1', playerIds: ['a', 'b'], expert: false, now: NOW }
const enter = (state: AppData, inputs: Record<string, GaudiInput>) =>
  run(state, { type: 'setGaudiDraft', draft: { ...state.gaudiDraft!, inputs } })
const saved = () =>
  run(enter(run(withPlayers('a', 'b'), start), { a: input(31, 50, 33, 6, 6, 4), b: input(1, 2, 3) }), { type: 'saveGaudi', now: NOW })
const copy = (data: AppData) => JSON.parse(JSON.stringify(data))

describe('Gaudi scoring', () => {
  it('matches the examples in the rules', () => {
    expect(scoreGaudi(input(31, 50, 33, 6, 6, 4), false).total).toBe(74)
    expect(scoreGaudi(input(35, 60, 34, 7, 6, 4), true).total).toBe(117)
  })
  it('sorts the groups, and marks what counts', () => {
    const score = scoreGaudi(input(9, 5, 7, 2, 8, 3), true)
    expect(score.tracks).toEqual({
      nature: { value: 9, weight: 0 }, catalonia: { value: 5, weight: 2 }, religion: { value: 7, weight: 1 },
    })
    expect(score.groups).toEqual([{ value: 8, weight: 0 }, { value: 3, weight: 1 }, { value: 2, weight: 2 }])
    expect(score).toMatchObject({ total: 24, furthest: 9 })
  })
  it('leaves out one track only when tracks are level, and counts a missing group as 0', () => {
    expect(scoreGaudi(input(10, 10, 10, 5), false)).toMatchObject({ total: 20, furthest: 10 })
    expect(scoreGaudi(input(null, 4, 6, 5, 3), false).total).toBe(7)
  })
  it('breaks ties by the most advanced track, then shares the rank', () => {
    const inputs = { a: input(10, 10, 20), b: input(30, 5, 15), c: input(15, 5, 30), d: input(1, 1, 90) }
    expect(rankGaudi(['a', 'b', 'c', 'd'], inputs, false).map((r) => [r.playerId, r.rank])).toEqual([['b', 1], ['c', 1], ['a', 3], ['d', 4]])
  })
})

describe('Gaudi games', () => {
  it('saves once, with blanks as zeros, and can be corrected', () => {
    const state = saved()
    expect(state.gaudiDraft).toBeNull()
    expect(state.gaudiGames).toMatchObject([{ id: 'g1', winnerIds: ['a'], inputs: { b: { groups: [0, 0, 0] } } }])
    expect(run(state, { type: 'saveGaudi', now: NOW })).toBe(state)
    const inputs = { ...state.gaudiGames[0].inputs, b: input(80, 80, 80) }
    expect(run(state, { type: 'updateGaudiGame', id: 'g1', expert: true, inputs, now: NOW }).gaudiGames[0]).toMatchObject({ expert: true, winnerIds: ['b'] })
    expect(run(state, { type: 'deleteGame', id: 'g1' }).gaudiGames).toEqual([])
  })
  it('counts empty fields of the players in the game', () => {
    expect(missingGaudi(['a', 'b'], { a: input(1, null, 0, 2), c: input(null, null, null) })).toBe(9)
  })
  it('is told apart from the other games, and has records', () => {
    const state = play(saved(), 'x', NOW, { a: [1, 0], b: [2, 0] })
    expect(allGames(state).map(kindOf)).toEqual(['akropolis', 'gaudi'])
    expect(gameSummary(state.gaudiGames)!.scores!.best).toMatchObject({ value: 74, playerIds: ['a'] })
    expect(isInAnyGame(run(withPlayers('a', 'b'), start), 'a')).toBe(true)
  })
})

describe('Gaudi data', () => {
  it('round-trips, merges, exports and shares', () => {
    const open = enter(run(saved(), { ...start, id: 'g2' } as Action), { a: input(4, null, null) })
    expect(parseData(copy(open))).toEqual({ data: open, problems: [] })
    expect(mergeData(emptyData(), open).data).toMatchObject({ gaudiGames: open.gaudiGames, gaudiDraft: open.gaudiDraft })
    const [game] = open.gaudiGames
    expect(exportGaudiCsv([game], open.players)).toContain('2,casual,a,1,yes,74,31,50,33,6,6,4')
    expect(shareTotalsText('gaudi', game.results, (id) => id, NOW, '', gaudiDetail(game))).toMatch(
      /^Gaudi, .*\nWinner: a\n\n1\. a: 74 points\n {3}Nature 31, Catalonia 50, Religion 33, color groups 6\/6\/4\n/,
    )
  })
  it('upgrades data from before Gaudi without losing anything', () => {
    const { gaudiGames, gaudiDraft, ...old } = play(withPlayers('a', 'b'), 'x', NOW, { a: [3, 1], b: [4, 2] })
    const { lastGaudiPlayerIds, ...preferences } = old.preferences
    const { data, problems } = parseData({ ...old, schemaVersion: 6, preferences })
    expect(problems).toEqual([])
    expect(data).toEqual({ ...old, gaudiGames, gaudiDraft, preferences: { ...preferences, lastGaudiPlayerIds } })
  })
  it.each<[string, (game: any) => void]>([
    ['four groups', (g) => { g.inputs.a.groups.push(1) }],
    ['negative points', (g) => { g.inputs.a.tracks.nature = -1 }],
    ['a missing track', (g) => { delete g.inputs.a.tracks.religion }],
    ['a player without scores', (g) => { delete g.inputs.b }],
    ['unknown rules', (g) => { g.expert = 'yes' }],
    ['an unknown player', (g) => { g.playerIds = ['a', 'ghost'] }],
  ])('refuses a backup with %s', (_label, change) => {
    const data = JSON.parse(exportJson(saved(), NOW))
    expect(readBackup(JSON.stringify(data)).ok).toBe(true)
    change(data.gaudiGames[0])
    expect(readBackup(JSON.stringify(data)).ok).toBe(false)
  })
})
