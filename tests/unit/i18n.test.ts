import { readdirSync, readFileSync } from 'node:fs'
import { afterEach, describe, expect, it } from 'vitest'
import { formatAverage, formatDate, formatPercent, joinNames } from '../../src/domain/format'
import { GAME_NAMES } from '../../src/domain/kinds'
import { libraryOf, ownKindOf, searchLibrary } from '../../src/domain/library'
import { choices, deviceLanguage, language, plural, setLanguage, t } from '../../src/i18n'
import { NOUNS } from '../../src/i18n/nouns'
import { SK } from '../../src/i18n/sk'
import { emptyData, MIGRATIONS } from '../../src/storage/schema'
import { exportJson, readBackup } from '../../src/storage/transfer'

afterEach(() => setLanguage('en'))

const source = readdirSync('src', { recursive: true, encoding: 'utf8' })
  .filter((file) => /\.tsx?$/.test(file) && !file.startsWith('i18n'))
  .map((file) => readFileSync(`src/${file}`, 'utf8'))
  .join('\n')
const placeholders = (text: string) => [...text.matchAll(/\{(\w+)/g)].map((match) => match[1])
const nouns = (text: string) => [...text.matchAll(/\{\w+:([^}]+)\}/g)].map((match) => match[1])

describe('the Slovak texts', () => {
  it.each(Object.entries(SK))('%s', (en, sk) => {
    expect(sk.trim()).not.toBe('')
    // Nothing that the sentence is given gets lost, and nothing is asked for that it is not given.
    expect([...new Set(placeholders(sk))].sort()).toEqual([...new Set(placeholders(en))].sort())
    expect(nouns(en).every((noun) => noun in NOUNS.en)).toBe(true)
    expect(nouns(sk).every((noun) => noun in NOUNS.sk)).toBe(true)
    expect(sk.match(/<\/?a>/g)).toEqual(en.match(/<\/?a>/g))
    expect(source.includes(en) || source.includes(en.replaceAll("'", "\\'")), 'is no longer used').toBe(true)
  })
  it('has three forms of every noun', () => {
    expect(Object.values(NOUNS.sk).every((forms) => forms.length === 3)).toBe(true)
    setLanguage('sk')
    expect([0, 1, 2, 4, 5, 22].map((n) => plural(n, 'game'))).toEqual(['0 hier', '1 hra', '2 hry', '4 hry', '5 hier', '22 hier'])
    expect(t('Search {n:game}', { n: 1 })).toBe('Hľadať v 1 hre')
  })
})

describe('the language', () => {
  it('is the first one of the device that the app speaks', () => {
    expect(deviceLanguage(['cs-CZ', 'sk-SK', 'en-US'])).toBe('sk')
    expect(deviceLanguage(['en-GB', 'sk'])).toBe('en')
    expect(deviceLanguage(['de-DE'])).toBe('en')
    expect(language()).toBe('en')
  })
  it('changes the names of games, and both names still find the game', () => {
    const names = () => [GAME_NAMES.akropolis, GAME_NAMES.bere, GAME_NAMES.hot, GAME_NAMES.gaudi, GAME_NAMES.rivers]
    expect(names()).toEqual(['Akropolis', 'Take 5', 'Hot Streak', 'Gaudí', '12 Rivers'])
    setLanguage('sk')
    expect(names()).toEqual(['Akropolis', '6 bere!', 'Hot Streak', 'Gaudí', '12 Rivers'])
    for (const name of ['Take 5', '6 bere', '6 bere!', '6 nimmt!']) expect(ownKindOf(name)).toBe('bere')
    expect(searchLibrary(libraryOf(emptyData()), 'take').map((item) => item.title)).toEqual(['6 bere!'])
  })
  it('changes texts that are kept outside of components', () => {
    const options = choices([['one', 'One game'], ['many', 'Many games']])
    expect(options[1][1]).toBe('Many games')
    setLanguage('sk')
    expect(options.map(([value, text]) => `${value} ${text}`)).toEqual(['one Jedna hra', 'many Viac hier'])
  })
  it('hides the notes that tell two meanings apart', () => {
    expect(t('Update|score')).toBe('Update')
  })
  it('changes dates and numbers', () => {
    setLanguage('sk')
    expect(formatDate('2026-03-01T12:00:00.000Z')).toBe('1. 3. 2026')
    expect(formatAverage(12.34)).toBe('12,3')
    expect(formatPercent(0.45)).toBe('45\u00a0%')
    expect(joinNames(['Ana', 'Peter', 'Eva'])).toBe('Ana, Peter a Eva')
  })
  it('follows the device in older data, and keeps a choice', () => {
    const data = emptyData()
    expect(MIGRATIONS[11]({ preferences: { theme: 'dark' } })).toEqual({ preferences: { theme: 'dark', language: null } })
    const saved = { ...data, preferences: { ...data.preferences, language: 'sk' as const } }
    const result = readBackup(exportJson(saved, '2026-03-01T12:00:00.000Z'))
    expect(result.ok && result.data.preferences.language).toBe('sk')
  })
})
