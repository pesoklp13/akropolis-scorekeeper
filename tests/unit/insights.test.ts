import { describe, expect, it } from 'vitest'
import { favouriteGames, finishingPlaces, gamesByName, gameSummary, headToHead, overallBoard, setRecord, winningStreaks } from '../../src/domain/insights'
import type { GameSet, PointsGame, WinnerGame } from '../../src/domain/types'
import { play, withPlayers } from './helpers'

const day = (n: number) => `2026-03-${String(n).padStart(2, '0')}T10:00:00.000Z`

function points(id: string, n: number, totals: Record<string, number>, title = 'Uno', best: 'high' | 'low' = 'high', setId: string | null = null): PointsGame {
  const playerIds = Object.keys(totals)
  const better = (a: number, b: number) => (best === 'high' ? a > b : a < b)
  const results = playerIds
    .map((playerId) => ({
      playerId, total: totals[playerId],
      rank: 1 + playerIds.filter((other) => better(totals[other], totals[playerId])).length,
    }))
    .sort((a, b) => a.rank - b.rank)
  return {
    id, completedAt: day(n), updatedAt: day(n), playerIds, results, title, best, setId, teams: null, limit: null, parts: null, rounds: [totals],
    winnerIds: results.filter((r) => r.rank === 1).map((r) => r.playerId),
  }
}
const winner = (id: string, n: number, winnerIds: string[], title = 'Chess', setId: string | null = null): WinnerGame => ({
  id, completedAt: day(n), updatedAt: day(n), playerIds: ['a', 'b', 'c'], title, setId, teams: null, winnerIds,
  results: ['a', 'b', 'c'].map((playerId) => ({ playerId, total: winnerIds.includes(playerId) ? 1 : 0, rank: winnerIds.includes(playerId) ? 1 : winnerIds.length + 1 })),
})

describe('player insights', () => {
  it('counts winning streaks in the order played, over every game', () => {
    // Saved out of order on purpose. By date: win, win, loss, shared win.
    const games = [winner('4', 4, ['a', 'b']), points('1', 1, { a: 5, b: 1 }), winner('3', 3, ['c']), winner('2', 2, ['a'])]
    expect(winningStreaks('a', games)).toEqual({ current: 1, longest: 2 })
    expect(winningStreaks('c', games)).toEqual({ current: 0, longest: 1 })
    expect(winningStreaks('nobody', games)).toEqual({ current: 0, longest: 0 })
  })
  it('averages places and counts last ones, but only where everyone has a place', () => {
    const games = [points('1', 1, { a: 1, b: 3, c: 1 }), points('2', 2, { a: 9, b: 3, c: 1 }), points('3', 3, { a: 2, b: 2 }), winner('4', 4, ['b'])]
    expect(finishingPlaces('a', games)).toEqual({ average: 4 / 3, last: 1 })
    expect(finishingPlaces('a', [winner('4', 4, ['b'])])).toBeNull()
  })
  it('compares two players, and skips winner games that neither won', () => {
    const games = [points('1', 1, { a: 1, b: 3 }), points('2', 2, { a: 1, b: 3 }, 'Golf', 'low'), winner('3', 3, ['a', 'b']), winner('4', 4, ['c'])]
    expect(headToHead('a', games)).toEqual([
      { playerId: 'b', ahead: 1, level: 1, behind: 1 },
      { playerId: 'c', ahead: 1, level: 0, behind: 1 },
    ])
  })
  it('finds the game played most and the one won most often after three games', () => {
    const uno = [1, 2, 3, 4].map((n) => points(`u${n}`, n, { a: n === 1 ? 9 : 1, b: 5 }))
    const chess = [5, 6, 7].map((n) => winner(`c${n}`, n, n === 5 ? ['b'] : ['a']))
    const { favourite, best } = favouriteGames('a', [...uno, ...chess, winner('d', 8, ['a'], 'Darts')])
    expect(favourite).toEqual({ name: 'Uno', played: 4, wins: 1 })
    expect(best).toEqual({ name: 'Chess', played: 3, wins: 2 })
    expect(favouriteGames('a', uno.slice(0, 2)).best).toBeNull()
  })
  it('counts finished sets the player took part in', () => {
    const set = (id: string, completedAt: string | null): GameSet =>
      ({ id, title: '', startedAt: day(1), updatedAt: day(1), completedAt, playerIds: ['a', 'b'] })
    const data = {
      sets: [set('s1', day(9)), set('s2', day(9)), set('open', null), set('empty', day(9))],
      winnerGames: [winner('1', 1, ['a'], '', 's1'), winner('2', 2, ['b'], '', 's2'), winner('3', 3, ['a'], '', 'open')],
      pointsGames: [],
    }
    expect(setRecord('a', data)).toEqual({ played: 2, won: 1 })
    expect(setRecord('nobody', data)).toEqual({ played: 0, won: 0 })
  })
})

describe('all games together', () => {
  const state = {
    ...play(withPlayers('a', 'b', 'c', 'd'), 'x', day(1), { a: [9, 0], b: [5, 0] }),
    pointsGames: [points('p', 2, { a: 4, b: 2 })],
    winnerGames: [winner('w', 3, ['c']), winner('v', 4, ['a', 'c'])],
  }
  const board = (...args: ['wins' | 'averagePlace' | 'name', boolean]) => overallBoard(state, ...args)
  it('adds up every player, and leaves out those without games', () => {
    expect(board('wins', true).map((r) => [r.player.id, r.values])).toEqual([
      ['a', { wins: 3, gamesPlayed: 4, winRate: 0.75, averagePlace: 1, last: 0, longestStreak: 2, setsWon: 0 }],
      ['c', { wins: 2, gamesPlayed: 2, winRate: 1, averagePlace: null, last: null, longestStreak: 2, setsWon: 0 }],
      ['b', { wins: 0, gamesPlayed: 4, winRate: 0, averagePlace: 2, last: 2, longestStreak: 0, setsWon: 0 }],
    ])
  })
  it('sorts both ways and keeps empty values at the end', () => {
    expect(board('averagePlace', false).map((r) => r.player.id)).toEqual(['a', 'b', 'c'])
    expect(board('averagePlace', true).map((r) => r.player.id)).toEqual(['b', 'a', 'c'])
    expect(board('name', true).map((r) => r.player.id)).toEqual(['c', 'b', 'a'])
  })
  it('counts games by name, for everyone or one player', () => {
    const games = [...state.games, ...state.pointsGames, ...state.winnerGames]
    expect(gamesByName(games).map((r) => [r.name, r.played])).toEqual([['Chess', 2], ['Uno', 1], ['Akropolis', 1]])
    expect(gamesByName(games, 'c')).toEqual([{ name: 'Chess', played: 2, wins: 2 }])
  })
})

describe('game records', () => {
  it('finds the best score, the average winning score and the margins', () => {
    const games = [points('2', 2, { a: 20, b: 60 }), points('1', 1, { a: 50, b: 45 }), points('3', 3, { a: 60, b: 60, c: 1 })]
    const summary = gameSummary(games)!
    expect(summary).toMatchObject({
      played: 3, lastPlayedAt: day(3), topWinners: { wins: 2 },
      // The first to reach 60 keeps the record.
      scores: { best: { value: 60, playerIds: ['b'] }, biggestWin: { value: 40 }, closestWin: { value: 5, playerIds: ['a'] } },
    })
    expect(summary.topWinners.playerIds.sort()).toEqual(['a', 'b'])
    expect(summary.scores!.averageWinning).toBeCloseTo(170 / 3)
  })
  it('knows that the lowest total can be the best', () => {
    expect(gameSummary([points('1', 1, { a: -3, b: 4 }, 'Golf', 'low')])!.scores).toMatchObject({ best: { value: -3 }, biggestWin: { value: 7 } })
  })
  it('leaves scores out when they cannot be compared', () => {
    expect(gameSummary([winner('1', 1, ['a'])])!.scores).toBeNull()
    expect(gameSummary([points('1', 1, { a: 1, b: 2 })], false)!.scores).toBeNull()
    expect(gameSummary([points('1', 1, { a: 1, b: 2 }), points('2', 2, { a: 1, b: 2 }, 'Uno', 'low')])!.scores).toBeNull()
    expect(gameSummary([])).toBeNull()
  })
  it('has no margin when every win was shared, and none on a tie-break', () => {
    expect(gameSummary([points('1', 1, { a: 2, b: 2 })])!.scores).toMatchObject({ biggestWin: null, closestWin: null })
    const state = play(withPlayers('a', 'b'), 'g', day(1), { a: [10, 3], b: [12, 1] })
    expect(gameSummary(state.games)!.scores!.closestWin).toMatchObject({ value: 0, playerIds: ['a'] })
  })
})
