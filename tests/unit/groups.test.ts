import { describe, expect, it } from 'vitest'
import { aboutPlayer, EVERYONE, FAVORITES, findPlayers, firstView, groupFor, groupNameProblem, nextGroupColor, viewOf, viewsOf } from '../../src/domain/groups'
import type { AppData, PlayerGroup } from '../../src/domain/types'
import { emptyData, migrate, parseData } from '../../src/storage/schema'
import { exportJson, mergeData, readBackup } from '../../src/storage/transfer'
import { play, player, run, withPlayers } from './helpers'

const NOW = '2027-01-02T18:00:00.000Z'
const group = (id: string, playerIds: string[], extra: Partial<PlayerGroup> = {}): PlayerGroup => ({
  id, name: id, color: '#a82059', playerIds, createdAt: NOW, updatedAt: NOW, ...extra,
})
const withGroups = (...groups: PlayerGroup[]): AppData => ({ ...withPlayers('a', 'b', 'c', 'd'), groups })
const at = (state: AppData, id: string) => viewOf(state, id).members.map((p) => p.id)

describe('what players are narrowed down to', () => {
  it('has everyone, the favorites once there are some, and the groups', () => {
    const state = withGroups(group('family', ['c', 'a']))
    expect(viewsOf(state).map((v) => v.id)).toEqual([EVERYONE, 'family'])
    const starred = run(state, { type: 'updatePlayer', id: 'b', patch: { favorite: true }, now: NOW })
    expect(viewsOf(starred).map((v) => v.id)).toEqual([EVERYONE, FAVORITES, 'family'])
    expect(at(starred, FAVORITES)).toEqual(['b'])
    expect(at(starred, 'family')).toEqual(['a', 'c'])
  })
  it('falls back to everyone when a group is gone', () => {
    expect(viewOf(run(withGroups(group('x', ['a', 'b'])), { type: 'deleteGroup', id: 'x' }), 'x').id).toBe(EVERYONE)
  })
  it('opens on the smallest group that everybody is in', () => {
    const groups = [group('big', ['a', 'b', 'c', 'd']), group('small', ['a', 'b', 'c'])]
    expect(groupFor(['a', 'b'], groups)).toBe('small')
    expect(groupFor(['a', 'd'], groups)).toBe('big')
    expect(groupFor(['a', 'z'], groups)).toBe(EVERYONE)
    expect(groupFor([], groups)).toBe(EVERYONE)
  })
  it('opens a new game on the favorite group, or the one that last played', () => {
    const state = withGroups(group('x', ['a', 'b']), group('y', ['c', 'd']))
    expect(firstView(state, ['a', 'b'])).toBe('x')
    const starred = run(state, { type: 'setPreferences', patch: { favoriteGroupId: 'y' } })
    expect(firstView(starred, ['a', 'b'])).toBe('y')
    const deleted = run(starred, { type: 'deleteGroup', id: 'y' })
    expect(deleted.preferences.favoriteGroupId).toBeNull()
    expect(firstView(deleted, ['a', 'b'])).toBe('x')
    expect(run(starred, { type: 'deleteGroup', id: 'x' }).preferences.favoriteGroupId).toBe('y')
  })
  it('finds names without accents', () => {
    expect(findPlayers([player('1', 'Žofia'), player('2', 'Ben')], 'zof').map((p) => p.id)).toEqual(['1'])
  })
  it('describes a player by their games and groups', () => {
    const state = play(withGroups(group('Family', ['a']), group('DnD', ['a', 'b'])), 'g', NOW, { a: [1, 0], b: [2, 0] })
    expect(aboutPlayer(state, 'a')).toBe('1 game, Family, DnD')
    expect(aboutPlayer(state, 'c')).toBe('0 games')
  })
})

describe('groups', () => {
  it('are added, replaced and given free colors', () => {
    const one = run(emptyData(), { type: 'saveGroup', group: group('x', []) })
    expect(nextGroupColor(one.groups)).not.toBe('#a82059')
    expect(run(one, { type: 'saveGroup', group: group('x', [], { name: 'New' }) }).groups.map((g) => g.name)).toEqual(['New'])
  })
  it('refuse empty and repeated names', () => {
    const groups = [group('Family', [])]
    expect(groupNameProblem(' ', groups, null)).not.toBeNull()
    expect(groupNameProblem('family', groups, null)).not.toBeNull()
    expect(groupNameProblem('family', groups, 'Family')).toBeNull()
  })
  it('follow what is chosen for a player', () => {
    const state = run(withGroups(group('x', ['a']), group('y', ['b'])), { type: 'setPlayerGroups', id: 'a', groupIds: ['y'], now: NOW })
    expect(state.groups.map((g) => g.playerIds)).toEqual([[], ['b', 'a']])
  })
  it('lose a deleted player, and only hide one who played', () => {
    const state = play(withGroups(group('x', ['a', 'b', 'c'])), 'g', NOW, { a: [1, 0], b: [2, 0] })
    const removed = run(state, { type: 'removePlayer', id: 'a', now: NOW }, { type: 'removePlayer', id: 'c', now: NOW })
    expect(removed.groups[0].playerIds).toEqual(['a', 'b'])
    expect(at(removed, 'x')).toEqual(['b'])
  })
})

describe('saved groups', () => {
  it('keep the favorite one, also in a backup, and work without one', () => {
    const state = run(withGroups(group('x', ['a', 'b'])), { type: 'setPreferences', patch: { favoriteGroupId: 'x' } })
    expect(readBackup(exportJson(state, NOW))).toEqual({ ok: true, data: state })
    expect(mergeData(emptyData(), state).data.preferences.favoriteGroupId).toBe('x')
    const { favoriteGroupId: _favoriteGroupId, ...preferences } = state.preferences
    expect(parseData({ ...state, preferences })).toEqual({ data: { ...state, preferences: { ...preferences, favoriteGroupId: null } }, problems: [] })
  })
  it('come with an upgrade that changes nothing else', () => {
    const state = play(withPlayers('a', 'b'), 'g', NOW, { a: [1, 0], b: [2, 0] })
    const { groups: _groups, ...old } = state
    const before = { ...old, schemaVersion: 13, players: state.players.map(({ favorite: _favorite, ...p }) => p) }
    expect(migrate(before)).toEqual(state)
    expect(parseData(before)).toEqual({ data: state, problems: [] })
  })
  it('survive a backup', () => {
    const state = run(withGroups(group('x', ['a', 'b'])), { type: 'updatePlayer', id: 'a', patch: { favorite: true }, now: NOW })
    expect(readBackup(exportJson(state, NOW))).toEqual({ ok: true, data: state })
  })
  it('leave out players that are not there, and refuse a bad color', () => {
    expect(parseData(withGroups(group('x', ['a', 'a', 'ghost']))).data.groups[0].playerIds).toEqual(['a'])
    expect(parseData(withGroups(group('x', ['a'], { color: 'url(x)' }))).problems).toHaveLength(1)
  })
  it('are merged, and the latest change wins', () => {
    const newer = withGroups(group('x', ['a', 'b'], { name: 'Newer', updatedAt: '2027-02-01T00:00:00.000Z' }), group('y', ['c']))
    const { data, updated } = mergeData(withGroups(group('x', ['a'])), newer)
    expect(data.groups.map((g) => g.name)).toEqual(['Newer', 'y'])
    expect(updated).toBe(2)
  })
})
