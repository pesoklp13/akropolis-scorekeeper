import { describe, expect, it } from 'vitest'
import { leaderboard, playerStats } from '../../src/domain/stats'
import { play, withPlayers } from './helpers'

let state = withPlayers('a', 'b', 'c')
// Saved out of order on purpose.
state = play(state, 'g2', '2026-02-02T10:00:00Z', { a: [50, 0], b: [50, 0] })
state = play(state, 'g1', '2026-02-01T10:00:00Z', { a: [30, 2], b: [20, 0] })
state = play(state, 'g3', '2026-02-03T10:00:00Z', { a: [10, 0], b: [60, 0], c: [20, 4] })

describe('player statistics', () => {
  it('summarises every game', () => {
    const stats = playerStats('a', state.games)!
    expect(stats).toMatchObject({ gamesPlayed: 3, wins: 2, sharedWins: 1, highest: 50, lowest: 10 })
    expect(stats.winRate).toBeCloseTo(2 / 3)
    expect(stats.average).toBeCloseTo((32 + 50 + 10) / 3)
    expect(stats.categoryAverages.gardens).toBe(30)
    expect(stats.categoryAverages.stones).toBeCloseTo(2 / 3)
    expect(stats.categoryAverages.houses).toBe(0)
  })
  it('orders the progression from oldest to newest', () => {
    expect(playerStats('a', state.games)!.progression.map((p) => p.total)).toEqual([32, 50, 10])
  })
  it('filters by player count', () => {
    expect(playerStats('a', state.games, 3)).toMatchObject({ gamesPlayed: 1, wins: 0 })
    expect(playerStats('c', state.games, 2)).toBeNull()
  })
})

describe('leaderboard', () => {
  const ids = (sortBy: 'average' | 'name' | 'wins', descending: boolean, playerCount: number | null = null) =>
    leaderboard(state.players, state.games, { sortBy, descending, playerCount }).map((r) => r.player.id)
  it('sorts by any column in both directions, using the name for ties', () => {
    expect(ids('average', true)).toEqual(['b', 'a', 'c'])
    expect(ids('average', false)).toEqual(['c', 'a', 'b'])
    expect(ids('name', false)).toEqual(['a', 'b', 'c'])
    expect(ids('wins', true)).toEqual(['a', 'b', 'c'])
  })
  it('leaves out players without matching games', () => {
    expect(ids('name', false, 2)).toEqual(['a', 'b'])
  })
})
