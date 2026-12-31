import { describe, expect, it } from 'vitest'
import { isBereOver, rankBere } from '../../src/domain/bere'
import { shareTotalsText } from '../../src/domain/format'
import { isInAnyGame } from '../../src/domain/players'
import { gameStats, leaderboard } from '../../src/domain/stats'
import type { AppData, BereRound } from '../../src/domain/types'
import type { Action } from '../../src/state/reducer'
import { emptyData, parseData } from '../../src/storage/schema'
import { exportBereCsv, exportJson, mergeData, readBackup } from '../../src/storage/transfer'
import { play, run, withPlayers } from './helpers'

const NOW = '2026-03-01T18:00:00.000Z'
const start: Action = { type: 'startBere', id: 'b1', playerIds: ['a', 'b'], limit: 60, now: NOW }
const round = (points: BereRound): Action[] => [
  ...Object.entries(points).map(([playerId, p]): Action => ({ type: 'setBereEntry', playerId, points: p })),
  { type: 'addBereRound' },
]
const saved = () =>
  run(withPlayers('a', 'b'), start, ...round({ a: 5, b: 30 }), ...round({ b: 34 }), { type: 'saveBere', now: NOW })

describe('6 bere scoring', () => {
  it('ranks the lowest total first and shares ties', () => {
    expect(rankBere(['a', 'b', 'c'], [{ a: 9, b: 2, c: 1 }, { a: 0, b: 1, c: 2 }])).toEqual([
      { playerId: 'b', total: 3, rank: 1 },
      { playerId: 'c', total: 3, rank: 1 },
      { playerId: 'a', total: 9, rank: 3 },
    ])
  })
  it('is over once someone reaches the limit', () => {
    const game = { playerIds: ['a', 'b'], limit: 60 }
    expect(isBereOver({ ...game, rounds: [] })).toBe(false)
    expect(isBereOver({ ...game, rounds: [{ a: 59, b: 0 }] })).toBe(false)
    expect(isBereOver({ ...game, rounds: [{ a: 59, b: 0 }, { a: 1, b: 0 }] })).toBe(true)
  })
})

describe('6 bere rounds', () => {
  it('counts blanks as zero and ignores a second press', () => {
    const state = run(withPlayers('a', 'b'), start, ...round({ a: 7 }), { type: 'addBereRound' })
    expect(state.bereDraft).toMatchObject({ rounds: [{ a: 7, b: 0 }], entry: {} })
  })
  it('corrects an earlier round without touching the one being entered', () => {
    const state = run(
      withPlayers('a', 'b'), start, ...round({ a: 7 }),
      { type: 'setBereEntry', playerId: 'b', points: 4 },
      { type: 'updateBereRound', index: 0, round: { a: 1, b: null } },
    )
    expect(state.bereDraft).toMatchObject({ rounds: [{ a: 1, b: 0 }], entry: { b: 4 } })
  })
  it('restores the points of a player who leaves and returns, and drops them if they do not', () => {
    const left = run(
      withPlayers('a', 'b', 'c'), { ...start, playerIds: ['a', 'b', 'c'] } as Action,
      ...round({ a: 1, b: 2, c: 3 }), { type: 'setBerePlayers', playerIds: ['a', 'b'] },
    )
    expect(parseData(JSON.parse(JSON.stringify(left)))).toEqual({ data: left, problems: [] })
    const back = run(left, ...round({ a: 1 }), { type: 'setBerePlayers', playerIds: ['a', 'b', 'c'] })
    expect(back.bereDraft?.rounds).toEqual([{ a: 1, b: 2, c: 3 }, { a: 1, b: 0, c: 0 }])
    expect(run(left, { type: 'saveBere', now: NOW }).bereGames[0].rounds).toEqual([{ a: 1, b: 2 }])
  })
  it('saves once, and leaves an unfinished Akropolis game alone', () => {
    const state = run(
      withPlayers('a', 'b'), { type: 'startDraft', id: 'g1', playerIds: ['a', 'b'], now: NOW },
      start, ...round({ a: 5, b: 64 }), { type: 'saveBere', now: NOW },
    )
    expect(state.bereGames).toMatchObject([{ id: 'b1', limit: 60, winnerIds: ['a'] }])
    expect(state.bereDraft).toBeNull()
    expect(state.draft?.id).toBe('g1')
    expect(run(state, { type: 'saveBere', now: NOW })).toBe(state)
  })
  it('recalculates the winner when a saved game is edited, and can delete it', () => {
    const state = run(saved(), { type: 'updateBereGame', id: 'b1', rounds: [{ a: 61, b: 3 }], now: NOW })
    expect(state.bereGames[0].winnerIds).toEqual(['b'])
    expect(run(state, { type: 'deleteGame', id: 'b1' }).bereGames).toEqual([])
  })
  it('keeps the profile of a player who only played 6 bere', () => {
    expect(isInAnyGame(saved(), 'a')).toBe(true)
    expect(isInAnyGame(run(withPlayers('a', 'b'), start), 'a')).toBe(true)
  })
})

describe('6 bere data', () => {
  it('round-trips saved and unfinished games', () => {
    const state = run(saved(), { ...start, id: 'b2' } as Action, ...round({ a: 3 }), {
      type: 'setBereEntry', playerId: 'b', points: 8,
    })
    expect(parseData(JSON.parse(JSON.stringify(state)))).toEqual({ data: state, problems: [] })
  })
  it('upgrades data from before 6 bere without losing anything', () => {
    const { bereGames, bereDraft, ...old } = play(withPlayers('a', 'b'), 'g1', NOW, { a: [30, 1], b: [40, 2] })
    const { lastBerePlayerIds, lastGame, ...preferences } = old.preferences
    const { data, problems } = parseData({ ...old, schemaVersion: 1, preferences })
    expect(problems).toEqual([])
    expect(data).toEqual({ ...old, bereGames, bereDraft, preferences: { ...preferences, lastBerePlayerIds, lastGame } })
  })
  it.each<[string, (game: any) => void]>([
    ['negative points', (g) => { g.rounds[0].a = -1 }],
    ['a missing player in a round', (g) => { delete g.rounds[0].a }],
    ['no rounds', (g) => { g.rounds = [] }],
    ['a limit of zero', (g) => { g.limit = 0 }],
    ['an unknown player', (g) => { g.playerIds = ['a', 'ghost'] }],
  ])('refuses a backup with %s', (_label, change) => {
    const data = JSON.parse(exportJson(saved(), NOW))
    change(data.bereGames[0])
    expect(readBackup(JSON.stringify(data)).ok).toBe(false)
  })
  it('merges a backup without duplicates', () => {
    const first = mergeData(emptyData(), saved())
    expect(first.addedGames).toBe(1)
    expect(mergeData(first.data, saved())).toMatchObject({ addedGames: 0, updated: 0 })
  })
  it('exports a column for each round', () => {
    const lines = exportBereCsv(saved().bereGames, saved().players).trim().split('\r\n')
    expect(lines[0]).toBe('Game ID,Date,Players,Ends at,Player,Rank,Winner,Total,Round 1,Round 2')
    expect(lines[1]).toBe(`b1,${NOW},2,60,a,1,yes,5,5,0`)
  })
  it('shares results and keeps statistics separate from Akropolis', () => {
    const state: AppData = play(saved(), 'g1', NOW, { a: [30, 1], b: [40, 2] })
    expect(shareTotalsText('bere', state.bereGames[0].results, (id) => id.toUpperCase(), NOW)).toBe(
      '6 bere, 1 Mar 2026\nWinner: A\n\n1. A: 5 points\n2. B: 64 points',
    )
    expect(gameStats('a', state.bereGames)).toMatchObject({ gamesPlayed: 1, wins: 1, lowest: 5 })
    const rows = leaderboard(state.players, state.games, { playerCount: null, sortBy: 'wins', descending: true })
    expect(rows[0].player.id).toBe('b')
  })
})
