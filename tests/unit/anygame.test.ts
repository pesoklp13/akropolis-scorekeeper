import { describe, expect, it } from 'vitest'
import { shareTotalsText, shareWinnerText } from '../../src/domain/format'
import { allGames, gameName, kindOf } from '../../src/domain/kinds'
import { isInAnyGame } from '../../src/domain/players'
import { isPointsOver, partScores, rankPoints, roundName } from '../../src/domain/points'
import { gameStats } from '../../src/domain/stats'
import type { AppData, BereRound, PointsRules } from '../../src/domain/types'
import type { Action } from '../../src/state/reducer'
import { emptyData, parseData } from '../../src/storage/schema'
import { exportJson, exportPointsCsv, exportWinnerCsv, mergeData, readBackup } from '../../src/storage/transfer'
import { play, run, withPlayers } from './helpers'

const NOW = '2026-03-01T18:00:00.000Z'
const RULES: PointsRules = { title: ' Golf ', best: 'low', limit: null, parts: null }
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
    const game = { playerIds: ['a', 'b'], teams: null, rounds: [{ a: 100, b: 0 }], parts: null }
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

describe('named parts of the score', () => {
  const PARTS: PointsRules = { title: 'Cascadia', best: 'high', limit: null, parts: [' Color ', 'Village', ''] }
  const next: Action = { type: 'addPointsRound' }
  const saved = () => run(addRound(run(withPlayers('a', 'b'), startPoints(PARTS)), { a: 5, b: 3 }), next, next, { type: 'savePoints', now: NOW })

  it('counts every part once, also when nobody scored in it', () => {
    const started = run(withPlayers('a', 'b'), startPoints(PARTS))
    const all = run(addRound(started, { a: 5, b: 3 }), next, next)
    expect(isPointsOver(started.pointsDraft!)).toBe(false)
    expect(isPointsOver(all.pointsDraft!)).toBe(true)
    expect(run(all, next)).toBe(all)
    expect(saved().pointsGames[0]).toMatchObject({ parts: ['Color', 'Village', ''], rounds: [{ a: 5, b: 3 }, { a: 0, b: 0 }, { a: 0, b: 0 }], winnerIds: ['a'] })
    expect(roundName(['Color', ''], 1)).toBe('Part 2')
  })
  it('fills in zeros for a part added later', () => {
    const state = saved()
    const rules = { ...PARTS, parts: [...PARTS.parts!, 'Bonus'] }
    const { rounds } = run(state, { type: 'updatePointsGame', id: 'p1', rules, rounds: state.pointsGames[0].rounds, now: NOW }).pointsGames[0]
    expect(rounds).toHaveLength(4)
    expect(rounds[3]).toEqual({ a: 0, b: 0 })
  })
  it('round-trips, exports and shares the parts', () => {
    const state = saved()
    const open = addRound(run(state, { ...startPoints(PARTS), id: 'p2' } as Action), { a: 1 })
    expect(parseData(copy(open))).toEqual({ data: open, problems: [] })
    const [game] = state.pointsGames
    expect(exportPointsCsv([game], state.players)).toContain('a,1,yes,5,5,0,0,Color; Village; Part 3')
    expect(shareTotalsText('points', game.results, (id) => id, NOW, game.title, partScores(game))).toContain('1. a: 5 points\n   Color 5, Village 0, Part 3 0\n2. b')
  })
  it('upgrades games from before parts, and refuses damaged ones', () => {
    const state = savedPoints()
    const old = copy(state)
    delete old.pointsGames[0].parts
    expect(parseData({ ...old, schemaVersion: 5 })).toEqual({ data: state, problems: [] })
    for (const parts of [[], [1], ['x'.repeat(25)], ['only one, for two rounds'], undefined]) {
      const data = JSON.parse(exportJson(state, NOW))
      expect(readBackup(JSON.stringify(data)).ok).toBe(true)
      data.pointsGames[0].parts = parts
      expect(readBackup(JSON.stringify(data)).ok).toBe(false)
    }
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
    ['a name that is too long', (d) => { d.pointsGames[0].title = 'x'.repeat(81) }],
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
    expect(shareWinnerText(winner.winnerGames[0], ['a', 'b', 'c'], (id) => id, NOW)).toMatch(/^Chess, .*\nWinner: b\nPlayers: a, b and c$/)
  })
})
