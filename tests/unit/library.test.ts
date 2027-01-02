import { describe, expect, it } from 'vitest'
import { unfinishedGames } from '../../src/domain/drafts'
import {
  favoritesOf, findItem, gamesByKey, initialsOf, kindOfGames, letterOf, libraryOf, newTitles, ownKindOf, playedItems, recentOf,
  searchLibrary, titleKey, titlesInCsv, titlesInText,
} from '../../src/domain/library'
import { DEFAULT_RULES } from '../../src/domain/points'
import type { AppData, PointsDraft } from '../../src/domain/types'
import { emptyData, MIGRATIONS } from '../../src/storage/schema'
import { exportJson, mergeData, readBackup } from '../../src/storage/transfer'
import { play, run, withPlayers } from './helpers'

const NOW = '2026-05-01T18:00:00.000Z'
const LATER = '2026-05-02T18:00:00.000Z'
const add = (state: AppData, ...titles: string[]) => run(state, { type: 'addToLibrary', titles, how: 'points', now: NOW })
const pointsDraft = (id: string, title: string, now: string): PointsDraft => ({
  ...DEFAULT_RULES, id, title, startedAt: now, playerIds: ['a', 'b'], teams: null, setId: null, rounds: [{ a: 5, b: 3 }], entry: {},
})
const uno = (state: AppData, id: string, title = 'Uno', now = NOW) =>
  run(
    state,
    { type: 'startPoints', id, playerIds: ['a', 'b'], rules: { ...DEFAULT_RULES, title }, now },
    { type: 'setPointsDraft', draft: pointsDraft(id, title, now) },
    { type: 'savePoints', now },
  )
const titles = (data: AppData) => libraryOf(data).map((item) => item.title)

describe('the library', () => {
  it('offers only played games for looking back, and the chosen one', () => {
    const data = uno(uno(add(withPlayers('a', 'b', 'c'), 'Azul'), 'p1'), 'p2', '', LATER)
    const keys = (options?: Parameters<typeof playedItems>[1]) => playedItems(data, options).map((item) => item.key)
    expect(keys()).toEqual(['~uno', 'points'])
    expect(keys({ keep: '~azul' })).toEqual(['~azul', '~uno', 'points'])
    expect(keys({ playerId: 'c' })).toEqual([])
  })
  it('starts with the games that have their own scorecard', () => {
    expect(titles(emptyData())).toEqual(['12 Rivers', 'Akropolis', 'Gaudí', 'Hot Streak', 'Take 5'])
  })
  it('adds each game once and skips games with their own scorecard', () => {
    const data = add(emptyData(), 'Azul', ' azul ', 'AZUL!', 'Gaudí', '6 nimmt!', '', 'Ark  Nova')
    expect(data.library.map((entry) => entry.title)).toEqual(['Azul', 'Ark Nova'])
    expect(add(data, 'Azul').library).toHaveLength(2)
  })
  it('also lists games that were only played, and matches them by title', () => {
    const data = uno(uno(add(withPlayers('a', 'b'), 'Azul'), 'p1'), 'p2', 'azul', LATER)
    expect(titles(data)).toContain('Uno')
    expect(findItem(data, '~uno')).toMatchObject({ kind: 'points', entry: null })
    expect(findItem(data, '~azul')).toMatchObject({ title: 'Azul', games: [{ id: 'p2' }] })
    expect(gamesByKey(data, '~azul').map((game) => game.id)).toEqual(['p2'])
    expect(recentOf(libraryOf(data)).map((item) => item.title)).toEqual(['Azul', 'Uno'])
  })
  it('renames a game together with its results and its star', () => {
    const before = run(uno(withPlayers('a', 'b'), 'p1'), { type: 'toggleFavorite', key: '~uno' })
    const data = run(before, { type: 'updateLibrary', key: '~uno', title: 'Uno Flip', how: 'winner', now: LATER })
    expect(data.pointsGames[0]).toMatchObject({ title: 'Uno Flip', updatedAt: LATER })
    expect(data.favorites).toEqual(['~uno flip'])
    expect(findItem(data, '~uno')).toBeUndefined()
    expect(findItem(data, '~uno flip')).toMatchObject({ kind: 'winner', games: [{ id: 'p1' }] })
  })
  it('keeps the newest favorite first and forgets removed games', () => {
    let data = add(emptyData(), 'Azul')
    data = run(data, { type: 'toggleFavorite', key: 'bere' }, { type: 'toggleFavorite', key: '~azul' })
    expect(favoritesOf(libraryOf(data), data.favorites).map((item) => item.title)).toEqual(['Azul', 'Take 5'])
    data = run(data, { type: 'removeFromLibrary', key: '~azul' })
    expect(data.favorites).toEqual(['bere'])
    expect(run(data, { type: 'toggleFavorite', key: 'bere' }).favorites).toEqual([])
  })
  it('finds words by their beginning, with titles that start with them first', () => {
    const items = libraryOf(add(emptyData(), 'Ticket to Ride', 'Terraforming Mars', 'Mars Open', 'Pokémon'))
    const find = (query: string) => searchLibrary(items, query).map((item) => item.title)
    expect(find('mars')).toEqual(['Mars Open', 'Terraforming Mars'])
    expect(find('poke')).toEqual(['Pokémon'])
    expect(find('6 nimmt')).toEqual(['Take 5'])
    expect(find('6 bere')).toEqual(['Take 5'])
    expect(find('ars')).toEqual([])
    expect(find(' ')).toEqual([])
  })
  it('knows initials, letters and keys', () => {
    expect(['Ark Nova', 'Azul', '7 Wonders', 'The Crew', 'A', '!!!'].map(initialsOf)).toEqual(['AN', 'AZ', '7', 'CR', 'A', '?'])
    expect(['7 Wonders', 'Ömer', 'zoo', '東京'].map(letterOf)).toEqual(['0-9', 'O', 'Z', '0-9'])
    expect(titleKey('!!!')).toBe('~!!!')
    expect(titleKey('  ')).toBe('')
    expect(ownKindOf('GAUDÍ')).toBe('gaudi')
    expect(newTitles(['x'.repeat(200)], new Set())[0]).toHaveLength(80)
  })
  it('tells which scorecard games were played on', () => {
    const data = uno(withPlayers('a', 'b'), 'p1')
    expect(kindOfGames(data.pointsGames)).toBe('points')
    expect(kindOfGames([])).toBe('winner')
  })
})

describe('reading a collection', () => {
  it('takes one title per line, with its commas', () => {
    expect(titlesInText('Azul\r\n- Tokaido\n\n7 Wonders\nRun, Fight, or Die!')).toEqual([
      'Azul', 'Tokaido', '7 Wonders', 'Run, Fight, or Die!',
    ])
  })
  it('takes only owned games from a BoardGameGeek collection', () => {
    const csv = 'objectname,objectid,own\r\n"Brass: Birmingham",1,1\r\n"Run, ""Fight""",2,1\r\nWished,3,0\r\n'
    expect(titlesInCsv(csv)).toEqual(['Brass: Birmingham', 'Run, "Fight"'])
    expect(titlesInText(csv)).toEqual(['Brass: Birmingham', 'Run, "Fight"'])
  })
  it('reads other separators, a named column and files without headings', () => {
    expect(titlesInCsv('\uFEFFHráči;Názov\n4;Azul\n2;Hive')).toEqual(['Azul', 'Hive'])
    expect(titlesInCsv('Azul,2017\nHive,2001')).toEqual(['Azul', 'Hive'])
  })
})

describe('library data', () => {
  it('upgrades older data without changing the games', () => {
    const { library: _, favorites: __, ...old } = play(withPlayers('a', 'b'), 'g1', NOW, { a: [1, 0], b: [2, 0] })
    const { top: ___, ...preferences } = old.preferences
    const result = readBackup(JSON.stringify({ ...JSON.parse(exportJson(old as AppData, NOW)), ...old, schemaVersion: 10, preferences }))
    if (!result.ok) throw new Error(result.error)
    expect(result.data.games).toHaveLength(1)
    expect(result.data).toMatchObject({ library: [], favorites: [], preferences: { top: { show: 'both', count: 8 } } })
    expect(MIGRATIONS[10]).toBeTypeOf('function')
  })
  it('merges libraries and favorites', () => {
    const star = (data: AppData, key: string) => run(data, { type: 'toggleFavorite', key })
    const here = star(add(emptyData(), 'Azul', 'Hive'), '~hive')
    const there = star(add(emptyData(), 'Hive', 'Uno'), 'bere')
    const { data, updated } = mergeData(here, there)
    expect(data.library.map((entry) => entry.title)).toEqual(['Azul', 'Hive', 'Uno'])
    expect(data.favorites).toEqual(['~hive', 'bere'])
    expect(updated).toBe(1)
  })
  it('describes unfinished games', () => {
    const data = run(
      withPlayers('a', 'b'),
      { type: 'startGaudi', id: 'x', playerIds: ['a', 'b'], expert: false, now: NOW },
      { type: 'startPoints', id: 'p', playerIds: ['a', 'b'], rules: { ...DEFAULT_RULES, title: 'Uno' }, now: NOW },
    )
    expect(unfinishedGames(data)).toMatchObject([
      { kind: 'gaudi', key: 'gaudi', path: '/gaudi' },
      { kind: 'points', key: '~uno', name: 'Uno', progress: 'at round 1', path: '/points' },
    ])
  })
})
