import { describe, expect, it } from 'vitest'
import { headToHead } from '../../src/domain/insights'
import { gameStats } from '../../src/domain/stats'
import { gamesInSet, setSides } from '../../src/domain/sets'
import { addTeam, fitTeams, mixTeams, movePlayer, sideResults, winningSides } from '../../src/domain/teams'
import type { AppData, Team } from '../../src/domain/types'
import type { Action } from '../../src/state/reducer'
import { parseData } from '../../src/storage/schema'
import { exportJson, exportPointsCsv, exportWinnerCsv, readBackup } from '../../src/storage/transfer'
import { run, withPlayers } from './helpers'

const NOW = '2026-04-01T20:00:00.000Z'
const LATER = '2026-04-01T21:00:00.000Z'
const TEAMS: Team[] = [
  { id: 'x', name: 'Foxes', playerIds: ['a', 'b'] },
  { id: 'y', name: '', playerIds: ['c', 'd', 'e'] },
]
const playerIds = ['a', 'b', 'c', 'd', 'e']
const rules = { title: 'Activity', best: 'high' as const, limit: null, parts: null }
const members = (teams: Team[]) => teams.map((team) => team.playerIds.join(''))

const START: Action = { type: 'startPoints', id: 'p1', playerIds, teams: TEAMS, rules, setId: 's1', now: NOW }
const SET: Action = { type: 'startSet', id: 's1', playerIds, title: '', now: NOW }
function scored(entry: Record<string, number>): AppData {
  const open = run(withPlayers(...playerIds), SET, START)
  return run(open, { type: 'setPointsDraft', draft: { ...open.pointsDraft!, entry } }, { type: 'addPointsRound' })
}
const saved = () => run(scored({ x: 7, y: 5 }), { type: 'savePoints', now: NOW })
function withWinner(state = saved()): AppData {
  const open = run(state, { type: 'startWinner', id: 'w1', playerIds, teams: TEAMS, title: '', setId: 's1', now: LATER })
  return run(open, { type: 'setWinnerDraft', draft: { ...open.winnerDraft!, winnerIds: ['y'] } })
}

describe('making teams', () => {
  it('spreads newcomers evenly and never leaves a team empty', () => {
    const empty = TEAMS.map((team) => ({ ...team, playerIds: [] }))
    expect(members(fitTeams(empty, playerIds))).toEqual(['ace', 'bd'])
    expect(members(fitTeams(TEAMS, ['c', 'd', 'e']))).toEqual(['e', 'cd'])
    expect(members(fitTeams([...TEAMS, { id: 'z', name: '', playerIds: [] }], playerIds))).toEqual(['ab', 'cd', 'e'])
  })
  it('fills a new team from the biggest ones', () => {
    expect(members(addTeam(TEAMS, 'z'))).toEqual(['ab', 'cd', 'e'])
    expect(members(addTeam([{ ...TEAMS[0], playerIds: ['a', 'b', 'c', 'd'] }, { ...TEAMS[1], playerIds: ['e', 'f', 'g', 'h'] }], 'z'))).toEqual(['abc', 'efg', 'dh'])
  })
  it('moves a player, and swaps when a team would be left empty', () => {
    expect(members(movePlayer(TEAMS, 'a', 'y'))).toEqual(['b', 'cdea'])
    const alone = [{ ...TEAMS[0], playerIds: ['a'] }, TEAMS[1]]
    expect(members(movePlayer(alone, 'a', 'y'))).toEqual(['c', 'dea'])
  })
  it('mixes everyone into teams of nearly the same size', () => {
    const mixed = mixTeams(TEAMS, () => 0)
    expect(mixed.map((team) => [team.name, team.playerIds.length])).toEqual([['Foxes', 3], ['', 2]])
    expect(mixed.flatMap((team) => team.playerIds).sort()).toEqual(playerIds)
  })
})

describe('playing in teams', () => {
  it('gives every member the result of the team', () => {
    const [game] = saved().pointsGames
    expect(game.winnerIds).toEqual(['a', 'b'])
    expect(game.results.map((r) => [r.playerId, r.total, r.rank])).toEqual([
      ['a', 7, 1], ['b', 7, 1], ['c', 5, 2], ['d', 5, 2], ['e', 5, 2],
    ])
    expect(sideResults(game).map((r) => [r.playerId, r.rank])).toEqual([['x', 1], ['y', 2]])
  })
  it('counts a team win as a full win, and compares opponents only', () => {
    const games = saved().pointsGames
    expect(gameStats('a', games)).toMatchObject({ wins: 1, sharedWins: 0, progression: [{ field: '2 teams' }] })
    expect(headToHead('a', games).map((r) => [r.playerId, r.ahead])).toEqual([['c', 1], ['d', 1], ['e', 1]])
    const tie = run(scored({ x: 5, y: 5 }), { type: 'savePoints', now: NOW }).pointsGames
    expect(gameStats('a', tie)).toMatchObject({ wins: 1, sharedWins: 1 })
  })
  it('keeps the points of a team when its players change', () => {
    const open = scored({ x: 7, y: 5 })
    const changed = run(open, { type: 'setPointsDraft', draft: { ...open.pointsDraft!, playerIds: ['a', 'c', 'd', 'e'] } })
    expect(changed.pointsDraft).toMatchObject({ rounds: [{ x: 7, y: 5 }], teams: [{ playerIds: ['a'] }, { playerIds: ['c', 'd', 'e'] }] })
  })
  it('marks a winning team, and ranks a set by team', () => {
    const done = run(withWinner(), { type: 'saveWinner', now: LATER })
    const [game] = done.winnerGames
    expect(game.winnerIds).toEqual(['c', 'd', 'e'])
    expect(winningSides(game)).toEqual(['y'])
    const standings = setSides(done.sets[0], gamesInSet(done, 's1'))
    expect(standings.standings).toEqual([{ playerId: 'x', wins: 1, rank: 1 }, { playerId: 'y', wins: 1, rank: 1 }])
    const mixed = { ...done, winnerGames: [{ ...game, teams: null }] }
    expect(setSides(done.sets[0], gamesInSet(mixed, 's1'))).toMatchObject({ teams: null, standings: { length: 5 } })
  })
  it('round-trips saved and unfinished games', () => {
    const states = [scored({ x: 1 }), withWinner(), run(withWinner(), { type: 'saveWinner', now: LATER })]
    for (const state of states) {
      expect(parseData(JSON.parse(JSON.stringify(state)))).toEqual({ data: state, problems: [] })
    }
  })
  it('upgrades games from before teams', () => {
    const strip = ({ teams, ...game }: any) => game
    const alone = run(withPlayers('a', 'b'), { ...START, playerIds: ['a', 'b'], teams: null, setId: null } as Action)
    const { data, problems } = parseData({ ...alone, schemaVersion: 7, pointsDraft: strip(alone.pointsDraft) })
    expect(problems).toEqual([])
    expect(data).toEqual(alone)
  })
  it.each([
    ['someone in two teams', (teams: any[]) => teams[0].playerIds.push('c')],
    ['someone without a team', (teams: any[]) => teams[1].playerIds.pop()],
    ['an empty team', (teams: any[]) => teams.push({ id: 'z', name: '', playerIds: [] })],
    ['a single team', (teams: any[]) => teams.pop()],
    ['a team with the id of a player', (teams: any[]) => { teams[0].id = 'a' }],
  ])('refuses a backup with %s', (_label, change) => {
    const data = JSON.parse(exportJson(saved(), NOW))
    expect(readBackup(JSON.stringify(data)).ok).toBe(true)
    change(data.pointsGames[0].teams)
    expect(readBackup(JSON.stringify(data)).ok).toBe(false)
  })
  it('names the team in CSV exports', () => {
    const state = run(withWinner(), { type: 'saveWinner', now: LATER })
    expect(exportPointsCsv(state.pointsGames, state.players)).toContain('Activity,5,highest,,b,1,yes,7,7,,Foxes')
    expect(exportWinnerCsv(state.winnerGames, state.players)).toContain('d,yes,Team 2')
  })
})
