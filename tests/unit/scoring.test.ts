import { describe, expect, it } from 'vitest'
import {
  categoryScore, finalizeInputs, heightWeightedValue, missingEntries, rankPlayers, scorePlayer, winnersOf, wonOnStones,
} from '../../src/domain/scoring'
import { CATEGORY_IDS } from '../../src/domain/types'
import { inputs } from './helpers'

describe('height-weighted value', () => {
  it('multiplies each district by its level', () => {
    expect(heightWeightedValue([])).toBe(0)
    expect(heightWeightedValue([4])).toBe(4)
    expect(heightWeightedValue([1, 1, 1, 1])).toBe(10)
  })
  it('matches the rulebook example: 5 houses on level 1, 2 on level 2, 3 stars', () => {
    const value = heightWeightedValue([5, 2])
    expect(value).toBe(9)
    expect(categoryScore({ stars: 3, value, levels: [5, 2] })).toBe(27)
  })
})

describe('category score', () => {
  it.each(CATEGORY_IDS)('scores %s as stars × value and nothing else', (id) => {
    const result = scorePlayer('a', inputs({ [id]: [3, 7] }))
    expect(result.categories[id]).toBe(21)
    expect(result.total).toBe(21)
  })
  it('is zero without plaza stars, without districts, or when blank', () => {
    expect(categoryScore({ stars: 0, value: 12, levels: null })).toBe(0)
    expect(categoryScore({ stars: 5, value: 0, levels: null })).toBe(0)
    expect(categoryScore({ stars: null, value: 12, levels: null })).toBe(0)
  })
})

describe('total', () => {
  it('adds all five categories and one point per stone', () => {
    const result = scorePlayer(
      'a',
      inputs({ houses: [3, 9], markets: [2, 5], barracks: [4, 6], temples: [1, 8], gardens: [2, 3] }, 4),
    )
    expect(result.categories).toEqual({ houses: 27, markets: 10, barracks: 24, temples: 8, gardens: 6 })
    expect(result.stones).toBe(4)
    expect(result.total).toBe(79)
  })
  it('scores stones on their own', () => {
    expect(scorePlayer('a', inputs({}, 7)).total).toBe(7)
  })
})

describe('ranking', () => {
  it('orders by total', () => {
    const results = rankPlayers(['a', 'b', 'c'], {
      a: inputs({ houses: [1, 10] }), b: inputs({ houses: [1, 30] }), c: inputs({ houses: [1, 20] }),
    })
    expect(results.map((r) => [r.playerId, r.rank])).toEqual([['b', 1], ['c', 2], ['a', 3]])
    expect(wonOnStones(results)).toBe(false)
  })
  it('breaks a tie by most stones', () => {
    const results = rankPlayers(['a', 'b'], { a: inputs({ houses: [1, 20] }, 1), b: inputs({ houses: [1, 18] }, 3) })
    expect(results.map((r) => r.total)).toEqual([21, 21])
    expect(winnersOf(results)).toEqual(['b'])
    expect(wonOnStones(results)).toBe(true)
  })
  it('shares the win when points and stones are level, and skips the next rank', () => {
    const same = inputs({ houses: [1, 20] }, 2)
    const results = rankPlayers(['a', 'b', 'c'], { a: inputs({}, 1), b: same, c: same })
    expect(results.map((r) => [r.playerId, r.rank])).toEqual([['b', 1], ['c', 1], ['a', 3]])
    expect(winnersOf(results)).toEqual(['b', 'c'])
  })
})

describe('blank fields', () => {
  it('counts blanks but accepts an explicit zero as settling the category', () => {
    const p = inputs({ houses: [2, 3] }, 1)
    p.categories.markets = { stars: 2, value: null, levels: null }
    p.categories.temples = { stars: 0, value: null, levels: null }
    p.stones = null
    expect(missingEntries(['a'], { a: p })).toBe(2)
  })
  it('become zeros in a finished game, and removed players are dropped', () => {
    const p = inputs({})
    p.stones = null
    const final = finalizeInputs(['a'], { a: p, removed: inputs({}, 9) })
    expect(final.a.stones).toBe(0)
    expect(Object.keys(final)).toEqual(['a'])
  })
})
