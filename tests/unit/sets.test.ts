import { describe, expect, it } from 'vitest'
import { joinNames, shareSetText } from '../../src/domain/format'
import { isInAnyGame } from '../../src/domain/players'
import { gamesInSet, standingsOf } from '../../src/domain/sets'
import type { AppData } from '../../src/domain/types'
import type { Action } from '../../src/state/reducer'
import { emptyData, parseData } from '../../src/storage/schema'
import { exportJson, mergeData, readBackup } from '../../src/storage/transfer'
import { run, withPlayers } from './helpers'

const at = (hour: number) => `2026-03-01T${String(hour).padStart(2, '0')}:00:00.000Z`
const START: Action = { type: 'startSet', id: 's1', playerIds: ['a', 'b'], title: 'Friday', now: at(1) }

function winnerGame(state: AppData, id: string, hour: number, winnerIds: string[], playerIds = ['a', 'b']): AppData {
  const open = run(state, { type: 'startWinner', id, playerIds, title: 'Chess', setId: 's1', now: at(hour) })
  return run(open, { type: 'setWinnerDraft', draft: { ...open.winnerDraft!, winnerIds } }, { type: 'saveWinner', now: at(hour) })
}
function pointsGame(state: AppData, id: string, hour: number, entry: Record<string, number>): AppData {
  const rules = { title: 'Uno', best: 'high' as const, limit: null, parts: null }
  const open = run(state, { type: 'startPoints', id, playerIds: Object.keys(entry), rules, setId: 's1', now: at(hour) })
  return run(
    open, { type: 'setPointsDraft', draft: { ...open.pointsDraft!, entry } },
    { type: 'addPointsRound' }, { type: 'savePoints', now: at(hour) },
  )
}
const sample = () =>
  winnerGame(pointsGame(winnerGame(run(withPlayers('a', 'b', 'c'), START), 'g1', 2, ['a']), 'g2', 3, { a: 1, b: 5 }), 'g3', 4, ['b', 'c'], ['a', 'b', 'c'])
const standings = (state: AppData) =>
  standingsOf(state.sets[0], gamesInSet(state, 's1')).map((s) => [s.playerId, s.wins, s.rank])

describe('sets of games', () => {
  it('counts the games won on both scorecards, in the order played', () => {
    const state = sample()
    expect(gamesInSet(state, 's1').map((g) => g.id)).toEqual(['g1', 'g2', 'g3'])
    // A shared win counts for both, and c joined for the last game.
    expect(standings(state)).toEqual([['b', 2, 1], ['a', 1, 2], ['c', 1, 2]])
  })
  it('follows corrections and deleted games', () => {
    const state = run(sample(), { type: 'updateWinnerGame', id: 'g3', title: '', winnerIds: ['a'], now: at(5) })
    expect(standings(state)[0]).toEqual(['a', 2, 1])
    expect(standings(run(state, { type: 'deleteGame', id: 'g1' }))).toEqual([['a', 1, 1], ['b', 1, 1], ['c', 0, 3]])
  })
  it('keeps the games when a set is deleted', () => {
    const open = run(sample(), { type: 'startWinner', id: 'g4', playerIds: ['a', 'b'], title: '', setId: 's1', now: at(5) })
    const state = run(open, { type: 'deleteSet', id: 's1', now: at(6) })
    expect(state.sets).toEqual([])
    expect([...state.pointsGames, ...state.winnerGames].map((g) => g.setId)).toEqual([null, null, null])
    expect(state.winnerDraft?.setId).toBeNull()
  })
  it('keeps the profiles of players in a set without games', () => {
    expect(isInAnyGame(run(withPlayers('a', 'b'), START), 'a')).toBe(true)
  })
  it('round-trips, and can be finished and continued', () => {
    const done = run(sample(), { type: 'updateSet', id: 's1', patch: { completedAt: at(9) }, now: at(9) })
    const open = run(done, { type: 'startWinner', id: 'g4', playerIds: ['a', 'b'], title: '', setId: 's1', now: at(9) })
    expect(parseData(JSON.parse(JSON.stringify(open)))).toEqual({ data: open, problems: [] })
    expect(run(done, { type: 'updateSet', id: 's1', patch: { completedAt: null }, now: at(10) }).sets[0].completedAt).toBeNull()
  })
  it('upgrades games from before sets to single games', () => {
    const { sets, ...old } = sample()
    const strip = ({ setId, parts, teams, ...game }: any) => game
    const { data, problems } = parseData({
      ...old, schemaVersion: 4, pointsGames: old.pointsGames.map(strip), winnerGames: old.winnerGames.map(strip),
    })
    expect(problems).toEqual([])
    expect(data.sets).toEqual([])
    expect(data.winnerGames).toEqual(old.winnerGames.map((g) => ({ ...g, setId: null })))
  })
  it('treats a game whose set is missing as a single game, and refuses a damaged set', () => {
    const data = JSON.parse(exportJson(sample(), at(9)))
    expect(readBackup(JSON.stringify({ ...data, sets: [] }))).toMatchObject({ ok: true, data: { winnerGames: [{ setId: null }, { setId: null }] } })
    data.sets[0].playerIds = ['a', 'ghost']
    expect(readBackup(JSON.stringify(data)).ok).toBe(false)
  })
  it('merges a set with its games', () => {
    expect(standings(mergeData(emptyData(), sample()).data)).toEqual(standings(sample()))
  })
  it('shares the standings and who won each game', () => {
    const state = sample()
    const games = gamesInSet(state, 's1')
    const text = shareSetText(state.sets[0], standingsOf(state.sets[0], games), games, (id) => id, (game) => joinNames(game.winnerIds))
    expect(text).toMatch(/^Friday, /)
    expect(text).toContain('1. b: 2 games won\n2. a: 1 game won')
    expect(text).toContain('Game 2, Uno: b\nGame 3, Chess: b and c')
  })
})
