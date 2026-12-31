import { beforeEach, describe, expect, it } from 'vitest'
import type { AppData } from '../../src/domain/types'
import { emptyData, migrate, NewerSchemaError, SchemaError } from '../../src/storage/schema'
import { clearStorage, loadData, RECOVERY_KEY, saveData, STORAGE_KEY } from '../../src/storage/store'
import { exportCsv, exportJson, mergeData, readBackup } from '../../src/storage/transfer'
import { play, player, run, withPlayers } from './helpers'

const NOW = '2026-03-01T18:00:00.000Z'
const sample = () => play(withPlayers('a', 'b'), 'g1', NOW, { a: [30, 1], b: [40, 2] })
const read = (text: string) => {
  const result = readBackup(text)
  if (!result.ok) throw new Error(result.error)
  return result.data
}

beforeEach(() => localStorage.clear())

describe('persistence', () => {
  it('round-trips games, players and a draft', () => {
    const state = run(
      sample(),
      { type: 'startDraft', id: 'd1', playerIds: ['b', 'a'], now: NOW },
      { type: 'setCategory', playerId: 'a', category: 'houses', input: { stars: 3, value: 9, levels: [5, 2] } },
      { type: 'setStep', step: 4 },
    )
    expect(saveData(localStorage, state)).toBe('ok')
    expect(loadData(localStorage)).toEqual({ data: state, status: 'ok' })
  })
  it('starts empty on first use', () => {
    expect(loadData(localStorage)).toEqual({ data: emptyData(), status: 'ok' })
  })
  it('works in memory when storage is unavailable', () => {
    expect(loadData(null)).toEqual({ data: emptyData(), status: 'unavailable' })
    expect(saveData(null, emptyData())).toBe('unavailable')
  })
  it('reports a full quota instead of throwing', () => {
    const full = {
      getItem: () => null,
      setItem: () => { throw new DOMException('full', 'QuotaExceededError') },
    } as unknown as Storage
    expect(saveData(full, sample())).toBe('quota')
  })
  it('keeps a copy of unreadable data', () => {
    localStorage.setItem(STORAGE_KEY, '{oops')
    expect(loadData(localStorage)).toEqual({ data: emptyData(), status: 'recovered' })
    expect(localStorage.getItem(RECOVERY_KEY)).toBe('{oops')
  })
  it('salvages valid records next to damaged ones', () => {
    const raw = { ...sample(), games: [...sample().games, { id: 'broken' }], draft: { nope: 1 } }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(raw))
    const { data, status } = loadData(localStorage)
    expect(status).toBe('recovered')
    expect(data.games.map((g) => g.id)).toEqual(['g1'])
    expect(data.draft).toBeNull()
  })
  it('does not treat data from a newer version as damaged', () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...sample(), schemaVersion: 99 }))
    expect(loadData(localStorage).status).toBe('newer')
    expect(localStorage.getItem(RECOVERY_KEY)).toBeNull()
  })
  it('clears everything on reset', () => {
    saveData(localStorage, sample())
    clearStorage(localStorage)
    expect(localStorage.length).toBe(0)
  })
})

describe('migrations', () => {
  it('runs each step in order', () => {
    const steps = { 1: (d: object) => ({ ...d, trail: ['1'] }), 2: (d: any) => ({ ...d, trail: [...d.trail, '2'] }) }
    expect(migrate({ schemaVersion: 1 }, steps, 3)).toEqual({ schemaVersion: 3, trail: ['1', '2'] })
  })
  it('refuses missing steps, bad versions and newer data', () => {
    expect(() => migrate({ schemaVersion: 1 }, {}, 2)).toThrow(SchemaError)
    expect(() => migrate({ schemaVersion: 'x' })).toThrow(SchemaError)
    expect(() => migrate({ schemaVersion: 2 }, {}, 1)).toThrow(NewerSchemaError)
  })
})

describe('import validation', () => {
  const tampered = (change: (data: any) => void) => {
    const data = JSON.parse(exportJson(sample(), NOW))
    change(data)
    return readBackup(JSON.stringify(data))
  }
  it('accepts its own export', () => {
    expect(read(exportJson(sample(), NOW))).toEqual(sample())
  })
  it.each<[string, (data: any) => void]>([
    ['another app', (d) => { d.app = 'other' }],
    ['negative stars', (d) => { d.games[0].inputs.a.categories.houses.stars = -1 }],
    ['fractional stones', (d) => { d.games[0].inputs.a.stones = 1.5 }],
    ['an unknown player', (d) => { d.games[0].playerIds = ['a', 'ghost'] }],
    ['an inherited property as player', (d) => { d.players[0].id = 'constructor'; d.games[0].playerIds = ['constructor', 'b'] }],
    ['a single player', (d) => { d.games[0].playerIds = ['a'] }],
    ['the same player twice', (d) => { d.games[0].playerIds = ['a', 'a'] }],
    ['a bad date', (d) => { d.games[0].completedAt = 'yesterday' }],
    ['a duplicated game', (d) => { d.games.push(d.games[0]) }],
    ['a color that is not a color', (d) => { d.players[0].color = 'url(x)' }],
    ['missing lists', (d) => { delete d.players }],
    ['levels that contradict the value', (d) => { d.games[0].inputs.a.categories.houses = { stars: 1, value: 9, levels: [1] } }],
  ])('rejects %s', (_label, change) => {
    expect(tampered(change).ok).toBe(false)
  })
  it('rejects text that is not JSON', () => {
    expect(readBackup('hello').ok).toBe(false)
    expect(readBackup('null').ok).toBe(false)
  })
  it('recalculates scores rather than trusting the file', () => {
    const result = tampered((d) => { d.games[0].results = []; d.games[0].winnerIds = ['a'] })
    expect(result.ok && result.data.games[0].winnerIds).toEqual(['b'])
  })
})

describe('merging', () => {
  it('adds nothing when the same backup is imported twice', () => {
    const backup = read(exportJson(sample(), NOW))
    const first = mergeData(emptyData(), backup)
    expect([first.addedPlayers, first.addedGames]).toEqual([2, 1])
    const second = mergeData(first.data, backup)
    expect([second.addedPlayers, second.addedGames, second.updated]).toEqual([0, 0, 0])
    expect(second.data).toEqual(first.data)
  })
  it('keeps the most recently edited version from either side', () => {
    const older: AppData = { ...emptyData(), players: [player('a', 'Old')] }
    const newer: AppData = { ...emptyData(), players: [player('a', 'New', { updatedAt: '2026-05-01T00:00:00Z' })] }
    expect(mergeData(older, newer).data.players[0].name).toBe('New')
    expect(mergeData(newer, older).data.players[0].name).toBe('New')
  })
  it('drops an unfinished game that the other side already saved', () => {
    const draft = run(withPlayers('a', 'b'), { type: 'startDraft', id: 'g1', playerIds: ['a', 'b'], now: NOW })
    expect(mergeData(draft, sample()).data.draft).toBeNull()
  })
})

describe('CSV', () => {
  it('writes one row per player and neutralises special characters', () => {
    const state = sample()
    state.players[0].name = '=SUM(1,2)'
    state.players[1].name = 'Bo "B"'
    const lines = exportCsv(state.games, state.players).trim().split('\r\n')
    expect(lines).toHaveLength(3)
    expect(lines[1]).toContain('"Bo ""B""",1,yes')
    expect(lines[2]).toContain(`"'=SUM(1,2)",2,no`)
    expect(lines[1]).toContain('1,40,40,2,42')
  })
})
