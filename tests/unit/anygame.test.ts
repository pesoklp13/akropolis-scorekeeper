import { describe, expect, it } from 'vitest'
import { shareTotalsText, shareWinnerText } from '../../src/domain/format'
import { allGames, gameName, kindOf } from '../../src/domain/kinds'
import { isInAnyGame } from '../../src/domain/players'
import { isPointsOver, rankPoints } from '../../src/domain/points'
import { gameStats } from '../../src/domain/stats'
import type { AppData, BereRound, PointsRules } from '../../src/domain/types'
import type { Action } from '../../src/state/reducer'
import { emptyData, parseData } from '../../src/storage/schema'
import { exportJson, exportPointsCsv, exportWinnerCsv, mergeData, readBackup } from '../../src/storage/transfer'
import { play, run, withPlayers } from './helpers'

const NOW = '2026-03-01T18:00:00.000Z'
const RULES: PointsRules = { title: ' Golf ', best: 'low', limit: null }
const startPoints = (rules = RULES, playerIds = ['a', 'b']): Action =>
  ({ type: 'startPoints', id: 'p1', playerIds, rules, now: NOW })
const addRound = (state: AppData, entry: BereRound) =>
  run(state, { type: 'setPointsDraft', draft: { ...state.pointsDraft!, entry } }, { type: 'addPointsRound' })
const savedPoints = () =>
  run(addRound(addRound(run(withPlayers('a', 'b'), startPoints()), { a: 5, b: -3 }), { b: 4 }), { type: 'savePoints', now: NOW })

const startWinner: Action = { type: 'startWinner', id: 'w1', playerIds: ['a', 'b', 'c'], title: 'Chess', now: NOW }
const choose = (state: AppData, winnerIds: string[]) =>
  run(state, { type: 'setWinnerDraft', draft: { ...state.winnerDraft!, winnerIds } })
const savedWinner = (winnerIds = ['b']) =>
  run(choose(run(withPlayers('a', 'b', 'c'), startWinner), winnerIds), { type: 'saveWinner', now: NOW })
const copy = (data: AppData) => JSON.parse(JSON.stringify(data))

describe('points for any game', () => {
  it('ranks the highest or the lowest total first and shares ties', () => {
    const rounds = [{ a: 1, b: 2, c: -4 }, { a: 1, b: 0, c: 0 }]
    expect(rankPoints(['a', 'b', 'c'], 'high', rounds).map((r) => [r.playerId, r.total, r.rank])).toEqual([['a', 2, 1], ['b', 2, 1], ['c', -4, 3]])
    expect(rankPoints(['a', 'b', 'c'], 'low', rounds).map((r) => [r.playerId, r.rank])).toEqual([['c', 1], ['a', 2], ['b', 2]])
  })
  it('only ends by itself with a limit', () => {
    const game = { playerIds: ['a', 'b'], rounds: [{ a: 100, b: 0 }] }
    expect(isPointsOver({ ...game, limit: null })).toBe(false)
    expect(isPointsOver({ ...game, limit: 101 })).toBe(false)
    expect(isPointsOver({ ...game, limit: 100 })).toBe(true)
  })
  it('saves once with a tidy name, and never without a round', () => {
    const state = savedPoints()
    expect(state.pointsGames).toMatchObject([{ id: 'p1', title: 'Golf', winnerIds: ['b'], rounds: [{ a: 5, b: -3 }, { a: 0, b: 4 }] }])
    expect(state.pointsDraft).toBeNull()
    expect(run(state, { type: 'savePoints', now: NOW })).toBe(state)
    const empty = run(withPlayers('a', 'b'), startPoints())
    expect(run(empty, { type: 'addPointsRound' }, { type: 'savePoints', now: NOW })).toBe(empty)
  })
  it('restores the points of a player who leaves and returns', () => {
    const state = addRound(run(withPlayers('a', 'b', 'c'), startPoints(RULES, ['a', 'b', 'c'])), { a: 1, b: 2, c: 3 })
    const left = run(state, { type: 'setPointsDraft', draft: { ...state.pointsDraft!, playerIds: ['a', 'b'] } })
    expect(parseData(copy(left))).toEqual({ data: left, problems: [] })
    const back = run(left, { type: 'setPointsDraft', draft: { ...left.pointsDraft!, playerIds: ['a', 'b', 'c'] } })
    expect(back.pointsDraft?.rounds).toEqual([{ a: 1, b: 2, c: 3 }])
    expect(run(left, { type: 'savePoints', now: NOW }).pointsGames[0].rounds).toEqual([{ a: 1, b: 2 }])
  })
  it('recalculates the winner when the rules of a saved game change', () => {
    const state = savedPoints()
    const { rounds } = state.pointsGames[0]
    const edited = run(state, { type: 'updatePointsGame', id: 'p1', rules: { ...RULES, best: 'high' }, rounds, now: NOW })
    expect(edited.pointsGames[0].winnerIds).toEqual(['a'])
  })
})

describe('winner only', () => {
  it('puts winners first and everyone else on the next rank', () => {
    expect(savedWinner(['c', 'b']).winnerGames).toMatchObject([
      { title: 'Chess', winnerIds: ['b', 'c'], results: [{ playerId: 'b', rank: 1 }, { playerId: 'c', rank: 1 }, { playerId: 'a', rank: 3 }] },
    ])
  })
  it('needs a winner, and forgets one who leaves', () => {
    const open = run(withPlayers('a', 'b', 'c'), startWinner)
    expect(run(open, { type: 'saveWinner', now: NOW })).toBe(open)
    const chosen = choose(open, ['c'])
    const left = run(chosen, { type: 'setWinnerDraft', draft: { ...chosen.winnerDraft!, playerIds: ['a', 'b'] } })
    expect(left.winnerDraft?.winnerIds).toEqual([])
  })
  it('counts wins and can be corrected', () => {
    const state = run(savedWinner(), { type: 'updateWinnerGame', id: 'w1', title: 'Go', winnerIds: ['a'], now: NOW })
    expect(gameStats('a', state.winnerGames)).toMatchObject({ gamesPlayed: 1, wins: 1 })
    expect(gameStats('b', state.winnerGames)).toMatchObject({ gamesPlayed: 1, wins: 0 })
    expect(gameName(state.winnerGames[0])).toBe('Go')
  })
})

describe('data of the scorecards for any game', () => {
  const both = () => run(savedWinner(), startPoints())
  it('tells every kind of game apart, and deletes the right one', () => {
    const all = { ...play(savedPoints(), 'g1', NOW, { a: [1, 0], b: [2, 0] }), winnerGames: savedWinner().winnerGames }
    expect(allGames(all).map(kindOf)).toEqual(['akropolis', 'points', 'winner'])
    const rest = run(all, { type: 'deleteGame', id: 'p1' }, { type: 'deleteGame', id: 'w1' })
    expect(allGames(rest).map((g) => g.id)).toEqual(['g1'])
  })
  it('round-trips saved and unfinished games', () => {
    for (const state of [both(), run(savedPoints(), { ...startWinner, playerIds: ['a', 'b'] } as Action)]) {
      expect(parseData(copy(state))).toEqual({ data: state, problems: [] })
    }
  })
  it('keeps the profiles of players in these games', () => {
    for (const state of [savedPoints(), savedWinner(), run(withPlayers('a', 'b'), startPoints())]) {
      expect(isInAnyGame(state, 'a')).toBe(true)
    }
  })
  it('upgrades data from before these scorecards without losing anything', () => {
    const { pointsGames, pointsDraft, winnerGames, winnerDraft, ...old } = play(withPlayers('a', 'b'), 'g1', NOW, { a: [3, 1], b: [4, 2] })
    const { lastPointsPlayerIds, lastWinnerPlayerIds, ...preferences } = old.preferences
    const { data, problems } = parseData({ ...old, schemaVersion: 3, preferences })
    expect(problems).toEqual([])
    expect(data).toEqual({
      ...old, pointsGames, pointsDraft, winnerGames, winnerDraft,
      preferences: { ...preferences, lastPointsPlayerIds, lastWinnerPlayerIds },
    })
  })
  it.each<[string, (data: any) => void]>([
    ['fractional points', (d) => { d.pointsGames[0].rounds[0].a = 1.5 }],
    ['no rounds', (d) => { d.pointsGames[0].rounds = [] }],
    ['a limit of zero', (d) => { d.pointsGames[0].limit = 0 }],
    ['an unknown way to win', (d) => { d.pointsGames[0].best = 'middle' }],
    ['a name that is too long', (d) => { d.pointsGames[0].title = 'x'.repeat(41) }],
    ['nobody winning', (d) => { d.winnerGames[0].winnerIds = [] }],
    ['a winner who did not play', (d) => { d.winnerGames[0].winnerIds = ['z'] }],
  ])('refuses a backup with %s', (_label, change) => {
    const data = JSON.parse(exportJson({ ...savedPoints(), players: savedWinner().players, winnerGames: savedWinner().winnerGames }, NOW))
    expect(readBackup(JSON.stringify(data)).ok).toBe(true)
    change(data)
    expect(readBackup(JSON.stringify(data)).ok).toBe(false)
  })
  it('merges both kinds', () => {
    expect(mergeData(emptyData(), savedWinner())).toMatchObject({ addedGames: 1, data: { winnerGames: [{ id: 'w1' }] } })
    const draft = run(withPlayers('a', 'b'), startPoints())
    expect(mergeData(draft, savedPoints())).toMatchObject({ addedGames: 1, data: { pointsDraft: null } })
  })
  it('writes CSV and shared text with the name of the game', () => {
    const points = savedPoints()
    expect(exportPointsCsv(points.pointsGames, points.players)).toContain('Golf,2,lowest,,b,1,yes,1,-3,4')
    const winner = savedWinner()
    expect(exportWinnerCsv(winner.winnerGames, winner.players)).toContain('Chess,3,b,yes')
    expect(shareTotalsText('points', points.pointsGames[0].results, (id) => id, NOW, 'Golf')).toMatch(/^Golf, .*\nWinner: b\n\n1\. b: 1 point\n/)
    expect(shareWinnerText(winner.winnerGames[0], (id) => id, NOW)).toMatch(/^Chess, .*\nWinner: b\nPlayers: a, b and c$/)
  })
})
