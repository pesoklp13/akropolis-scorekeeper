import { describe, expect, it } from 'vitest'
import { EXAMPLE_CITIES } from '../../src/domain/exampleCities'
import { CATEGORY_IDS, type CategoryId } from '../../src/domain/types'

type Cell = [row: number, column: number]
const at = (id: CategoryId, [row, column]: Cell) => EXAMPLE_CITIES[id][row]?.[column]
const cells = (id: CategoryId): Cell[] => EXAMPLE_CITIES[id].flatMap((row, y) => [...row].map((_, x): Cell => [y, x]))
/** The middle row is one longer and starts half a tile further left. */
const around = ([y, x]: Cell): Cell[] => [
  [y, x - 1], [y, x + 1],
  ...(y === 1 ? ([[0, x - 1], [0, x], [2, x - 1], [2, x]] as Cell[]) : y === 0 ? ([[1, x], [1, x + 1], [-1, x], [-1, x + 1]] as Cell[]) : ([[1, x], [1, x + 1], [3, x], [3, x + 1]] as Cell[])),
]
const districts = (id: CategoryId) => cells(id).filter((cell) => at(id, cell) !== '.')
const sameAround = (id: CategoryId, cell: Cell) => around(cell).filter((c) => (at(id, c) ?? '.') !== '.')
const onEdge = (id: CategoryId, cell: Cell) => around(cell).some((c) => at(id, c) === undefined)

function group(id: CategoryId, start: Cell): number {
  const seen = new Set<string>([start.join()])
  const queue = [start]
  for (const cell of queue) {
    for (const next of sameAround(id, cell)) {
      if (!seen.has(next.join())) { seen.add(next.join()); queue.push(next) }
    }
  }
  return seen.size
}

const RULES: Record<CategoryId, (cell: Cell) => boolean> = {
  houses: (cell) => group('houses', cell) === Math.max(...districts('houses').map((c) => group('houses', c))),
  markets: (cell) => sameAround('markets', cell).length === 0,
  barracks: (cell) => onEdge('barracks', cell),
  temples: (cell) => !onEdge('temples', cell),
  gardens: () => true,
}

describe('pictures of what counts', () => {
  it.each(CATEGORY_IDS)('follows the rule for %s', (id) => {
    expect(EXAMPLE_CITIES[id].map((row) => row.length)).toEqual([4, 5, 4])
    for (const cell of districts(id)) expect([cell, at(id, cell)]).toEqual([cell, RULES[id](cell) ? '+' : '-'])
    expect(districts(id).some((cell) => at(id, cell) === '-')).toBe(id !== 'gardens')
  })
})
