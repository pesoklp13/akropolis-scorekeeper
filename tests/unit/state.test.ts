import { describe, expect, it } from 'vitest'
import { nameProblem, nextColor, PLAYER_COLORS, removedPlayer, textOn } from '../../src/domain/players'
import { playerStats } from '../../src/domain/stats'
import { parseData } from '../../src/storage/schema'
import { inputs, play, run, withPlayers } from './helpers'

const NOW = '2026-03-01T18:00:00.000Z'

describe('saving a game', () => {
  it('stores inputs, scores, ranks and winners, and clears the draft', () => {
    const state = play(withPlayers('a', 'b'), 'g1', NOW, { a: [30, 1], b: [40, 2] })
    expect(state.draft).toBeNull()
    expect(state.games).toHaveLength(1)
    expect(state.games[0]).toMatchObject({ id: 'g1', completedAt: NOW, playerIds: ['a', 'b'], winnerIds: ['b'] })
    expect(state.games[0].results.map((r) => [r.playerId, r.total, r.rank])).toEqual([['b', 42, 1], ['a', 31, 2]])
  })
  it('ignores a second press of the save button', () => {
    const once = play(withPlayers('a', 'b'), 'g1', NOW, { a: [30, 1], b: [40, 2] })
    expect(run(once, { type: 'saveDraft', now: NOW })).toBe(once)
  })
  it('keeps unfinished games out of history and statistics', () => {
    const state = run(withPlayers('a', 'b'), { type: 'startDraft', id: 'd', playerIds: ['a', 'b'], now: NOW })
    expect(state.games).toHaveLength(0)
    expect(playerStats('a', state.games)).toBeNull()
  })
})

describe('changing players mid-game', () => {
  it('restores the scores of a player who is removed and added again', () => {
    const state = run(
      withPlayers('a', 'b', 'c'),
      { type: 'startDraft', id: 'd', playerIds: ['a', 'b', 'c'], now: NOW },
      { type: 'setStones', playerId: 'c', stones: 5 },
      { type: 'setDraftPlayers', playerIds: ['a', 'b'] },
      { type: 'setDraftPlayers', playerIds: ['a', 'b', 'c'] },
    )
    expect(state.draft?.inputs.c.stones).toBe(5)
    expect(state.preferences.lastPlayerIds).toEqual(['a', 'b', 'c'])
  })
})

describe('editing a saved game', () => {
  it('recalculates ranking and statistics without adding a record', () => {
    const before = play(withPlayers('a', 'b'), 'g1', NOW, { a: [30, 0], b: [40, 0] })
    const after = run(before, {
      type: 'updateGame', id: 'g1', notes: ' Fixed ', now: '2026-03-02T10:00:00.000Z',
      inputs: { ...before.games[0].inputs, a: inputs({ temples: [5, 10] }) },
    })
    expect(after.games).toHaveLength(1)
    expect(after.games[0]).toMatchObject({ winnerIds: ['a'], completedAt: NOW, notes: 'Fixed' })
    expect(playerStats('a', after.games)).toMatchObject({ wins: 1, average: 50 })
    expect(playerStats('b', after.games)).toMatchObject({ wins: 0 })
  })
})

describe('player identity', () => {
  it('keeps results attached after renaming and archiving', () => {
    const state = run(
      play(withPlayers('a', 'b'), 'g1', NOW, { a: [30, 0], b: [10, 0] }),
      { type: 'updatePlayer', id: 'a', patch: { name: 'Renamed', archived: true }, now: NOW },
    )
    expect(state.players[0].name).toBe('Renamed')
    expect(playerStats('a', state.games)?.wins).toBe(1)
  })
  it('deletes a removed player who is in no game', () => {
    const before = withPlayers('a', 'b', 'c')
    before.preferences.lastPlayerIds = ['a', 'c']
    const state = run(before, { type: 'removePlayer', id: 'c', now: NOW })
    expect(state.players.map((p) => p.id)).toEqual(['a', 'b'])
    expect(state.preferences.lastPlayerIds).toEqual(['a'])
  })
  it('only hides a removed player who is in a saved or unfinished game', () => {
    const saved = play(withPlayers('a', 'b'), 'g1', NOW, { a: [30, 0], b: [10, 0] })
    const drafted = run(withPlayers('a', 'b'), { type: 'startDraft', id: 'd', playerIds: ['a', 'b'], now: NOW })
    for (const before of [saved, drafted]) {
      const state = run(before, { type: 'removePlayer', id: 'a', now: NOW })
      expect(state.players.map((p) => p.archived)).toEqual([true, false])
      expect(state.games).toEqual(before.games)
      expect(state.draft).toEqual(before.draft)
      expect(parseData(state).problems).toEqual([])
    }
  })
  it('offers yellow with dark text, and white text on the darker colors', () => {
    const yellow = PLAYER_COLORS.find((c) => c.name === 'Yellow')!
    expect(textOn(yellow.value)).toBe('#1c2a38')
    for (const { value } of PLAYER_COLORS.filter((c) => c !== yellow)) expect(textOn(value)).toBe('#ffffff')
    expect(nextColor(withPlayers('a').players)).not.toBe('#2563a8')
  })
  it('rejects empty and duplicate names', () => {
    const { players } = withPlayers('Anna', 'Ben')
    expect(nameProblem('  ', players)).toBeTruthy()
    expect(nameProblem(' anna ', players)).toBeTruthy()
    expect(nameProblem('anna', players, 'Anna')).toBeNull()
  })
  it('lets a new player reuse the name of a removed one, but not a rename', () => {
    const { players } = run(withPlayers('Anna', 'Ben'), {
      type: 'updatePlayer', id: 'Anna', patch: { archived: true }, now: NOW,
    })
    expect(nameProblem('anna', players)).toBeNull()
    expect(removedPlayer(' anna', players)?.id).toBe('Anna')
    expect(removedPlayer('Ben', players)).toBeUndefined()
    expect(nameProblem('anna', players, 'Ben')).toBeTruthy()
  })
})
