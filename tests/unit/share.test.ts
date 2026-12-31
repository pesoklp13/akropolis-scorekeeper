import { expect, it } from 'vitest'
import { shareText } from '../../src/domain/format'
import { rankPlayers } from '../../src/domain/scoring'
import { inputs } from './helpers'

it('formats results as plain text', () => {
  const results = rankPlayers(['a', 'b'], { a: inputs({ houses: [3, 9] }, 2), b: inputs({ gardens: [1, 4] }, 1) })
  const text = shareText(results, (id) => ({ a: 'Anna', b: 'Ben' })[id]!, '2026-03-01T12:00:00Z', 'Close one')
  expect(text).toBe(
    [
      'Akropolis, 1 Mar 2026', 'Winner: Anna', '',
      '1. Anna: 29 points', '   Houses 27, Markets 0, Barracks 0, Temples 0, Gardens 0, Stones 2', '',
      '2. Ben: 5 points', '   Houses 0, Markets 0, Barracks 0, Temples 0, Gardens 4, Stones 1', '',
      'Close one',
    ].join('\n'),
  )
})
