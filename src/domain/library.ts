import { byNewest } from './games'
import { allGames, GAME_NAMES, gamesOf, isPointsGame, kindOf, titleOf } from './kinds'
import { t } from '../i18n'
import { MAX_TITLE_LENGTH, type AppData, type GameKind, type LibraryEntry, type ScoredGame } from './types'

export const OWN_KINDS = ['akropolis', 'bere', 'hot', 'gaudi', 'rivers'] as const satisfies readonly GameKind[]
export type OwnKind = (typeof OWN_KINDS)[number]

export const isOwnKind = (key: string): key is OwnKind => OWN_KINDS.some((kind) => kind === key)

/** Every name of the games with their own scorecard, whatever the language, as `normalize` leaves them. */
const NAMES: Record<string, OwnKind> = {
  akropolis: 'akropolis', 'take 5': 'bere', '6 bere': 'bere', '6 nimmt': 'bere', 'hot streak': 'hot', gaudi: 'gaudi', '12 rivers': 'rivers',
}

/** Lower case without accents and punctuation, so that "Gaudí" and "gaudi" are the same. */
export const normalize = (text: string): string =>
  text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^\p{L}\p{N}+&]+/gu, ' ')
    .trim()

/** Library keys are the kind of a game with its own scorecard, or this for any other title. Empty without a title. */
export const titleKey = (title: string): string => {
  if (!title.trim()) return ''
  // A title of symbols only, such as "!!!".
  return `~${normalize(title) || title.trim().toLowerCase()}`
}

export const isLibraryKey = (key: string): boolean => isOwnKind(key) || (key.startsWith('~') && key.length > 1)

/** The game with its own scorecard that this title means, if any. */
export const ownKindOf = (title: string): OwnKind | undefined => {
  const name = normalize(title)
  return Object.hasOwn(NAMES, name) ? NAMES[name] : undefined
}

/** The titles worth adding: not empty, not repeated, not in `known`, and without a scorecard of their own. */
export function newTitles(titles: readonly string[], known: ReadonlySet<string>): string[] {
  const seen = new Set(known)
  return titles.flatMap((raw) => {
    const title = raw.trim().replace(/\s+/g, ' ').slice(0, MAX_TITLE_LENGTH).trim()
    const key = titleKey(title)
    if (!key || ownKindOf(title) || seen.has(key)) return []
    seen.add(key)
    return [title]
  })
}

export interface LibraryItem {
  key: string
  title: string
  /** The scorecard it uses. */
  kind: GameKind
  /** Saved games, the newest first. */
  games: ScoredGame[]
  /** Whether someone added it, rather than only played it. */
  entry: LibraryEntry | null
}

export type LibraryData = Pick<
  AppData,
  'games' | 'bereGames' | 'hotGames' | 'gaudiGames' | 'riversGames' | 'pointsGames' | 'winnerGames' | 'library'
>

/** Every game there is: own scorecards, added games, and titles that were only ever played. A to Z. */
export function libraryOf(data: LibraryData): LibraryItem[] {
  const items = new Map<string, LibraryItem>()
  for (const kind of OWN_KINDS) {
    items.set(kind, { key: kind, title: GAME_NAMES[kind], kind, games: [...gamesOf(data, kind)].sort(byNewest), entry: null })
  }
  for (const entry of data.library) {
    items.set(entry.id, { key: entry.id, title: entry.title, kind: entry.how, games: [], entry })
  }
  for (const game of [...data.pointsGames, ...data.winnerGames].sort(byNewest)) {
    const title = titleOf(game)
    const key = titleKey(title)
    if (!key) continue
    const item = items.get(key)
    if (item) item.games.push(game)
    else items.set(key, { key, title, kind: kindOf(game), games: [game], entry: null })
  }
  return [...items.values()].sort(byTitle)
}

const collator = new Intl.Collator('en', { numeric: true, sensitivity: 'base' })
const byTitle = (a: LibraryItem, b: LibraryItem) => collator.compare(a.title, b.title)

export const findItem = (data: LibraryData, key: string): LibraryItem | undefined =>
  libraryOf(data).find((item) => item.key === key)

/** Games whose title has a word starting with the query. Titles that start with it come first. */
export function searchLibrary(items: readonly LibraryItem[], query: string): LibraryItem[] {
  const wanted = normalize(query)
  if (!wanted) return []
  return items
    .flatMap((item) => {
      const names = [item.title, ...Object.keys(NAMES).filter((name) => NAMES[name] === item.key)]
      const at = Math.min(
        ...names.map((name) => ` ${normalize(name)}`.indexOf(` ${wanted}`)).map((i) => (i < 0 ? Infinity : i)),
      )
      return at === Infinity ? [] : [{ item, at }]
    })
    .sort((a, b) => Number(a.at > 0) - Number(b.at > 0) || byTitle(a.item, b.item))
    .map(({ item }) => item)
}

export const favoritesOf = (items: readonly LibraryItem[], favorites: readonly string[]): LibraryItem[] =>
  favorites.flatMap((key) => items.find((item) => item.key === key) ?? [])

/** Games that were played, the latest first. */
export const recentOf = (items: readonly LibraryItem[]): LibraryItem[] =>
  items.filter((item) => item.games.length > 0).sort((a, b) => byNewest(a.games[0], b.games[0]))

/**
 * The games to choose from when looking back, A to Z: the ones with results, and `keep` even without any.
 * At the end is everything on the scorecards for any game, when some of those games have no name.
 * With `playerId`, only the games that this player was in count.
 */
export function playedItems(data: LibraryData, { keep, playerId }: { keep?: string; playerId?: string } = {}): LibraryItem[] {
  const mine = (games: ScoredGame[]) => (playerId ? games.filter((game) => game.playerIds.includes(playerId)) : games)
  const named = libraryOf(data)
    .map((item) => ({ ...item, games: mine(item.games) }))
    .filter((item) => item.games.length > 0 || item.key === keep)
  const untitled = (['points', 'winner'] as const).flatMap((kind): LibraryItem[] => {
    const games = mine(gamesOf(data, kind))
    if (kind !== keep && games.every((game) => titleOf(game))) return []
    return [{ key: kind, title: t('{kind}, any game', { kind: GAME_NAMES[kind] }), kind, games: [...games].sort(byNewest), entry: null }]
  })
  return [...named, ...untitled]
}

export const LETTERS = ['0-9', ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ']

/** Where a title is in the list. Digits, symbols and other alphabets share the first group. */
export const letterOf = (title: string): string => {
  const first = normalize(title).charAt(0).toUpperCase()
  return LETTERS.includes(first) ? first : LETTERS[0]
}

/** Up to two letters for a tile: "Ark Nova" is AN, "7 Wonders" is 7. */
export function initialsOf(title: string): string {
  const words = title.split(/[^\p{L}\p{N}]+/u).filter(Boolean)
  const number = words[0]?.match(/^\d+/)
  if (number) return number[0].slice(0, 3)
  const main = words.filter((word) => !/^(a|an|and|of|the|to)$/i.test(word))
  const [first, second] = main.length > 0 ? main : words
  if (!first) return '?'
  return (second ? first.charAt(0) + second.charAt(0) : first.slice(0, 2)).toUpperCase()
}

/** Saved games behind a key. `points` and `winner` stand for everything on those scorecards. */
export function gamesByKey(data: LibraryData, key: string): ScoredGame[] {
  if (key === 'points' || key === 'winner' || isOwnKind(key)) return gamesOf(data, key)
  return allGames(data).filter((game) => titleKey(titleOf(game)) === key)
}

/** The scorecard these games were played on. Mixed games have only their winners in common. */
export const kindOfGames = (games: readonly ScoredGame[]): GameKind =>
  games.length > 0 && games.every(isPointsGame) ? 'points' : 'winner'

/** Reads one row of comma, semicolon or tab separated values at a time, with quoted cells. */
function parseTable(text: string): string[][] {
  const firstLine = text.slice(0, (text.search(/\r?\n/) + 1 || text.length + 1) - 1)
  const count = (separator: string) => firstLine.split(separator).length
  const separator = [',', ';', '\t'].sort((a, b) => count(b) - count(a))[0]
  const rows: string[][] = [[]]
  let cell = ''
  let quoted = false
  for (let i = 0; i < text.length; i += 1) {
    const c = text[i]
    if (quoted) {
      if (c !== '"') cell += c
      else if (text[i + 1] === '"') {
        cell += '"'
        i += 1
      } else quoted = false
    } else if (c === '"' && !cell) quoted = true
    else if (c === separator || c === '\n') {
      rows[rows.length - 1].push(cell.trim())
      cell = ''
      if (c === '\n') rows.push([])
    } else cell += c
  }
  rows[rows.length - 1].push(cell.trim())
  return rows.filter((row) => row.some(Boolean))
}

const NAME_COLUMNS = ['objectname', 'name', 'title', 'game', 'nazov', 'nazev']

/** Titles in a CSV file. A BoardGameGeek collection also lists wishes, so only owned games count there. */
export function titlesInCsv(text: string): string[] {
  const rows = parseTable(text.replace(/^\uFEFF/, ''))
  const header = (rows[0] ?? []).map(normalize)
  const column = NAME_COLUMNS.map((name) => header.indexOf(name)).find((index) => index >= 0)
  if (column === undefined) return rows.map((row) => row[0]).filter(Boolean)
  const own = header.includes('objectname') ? header.indexOf('own') : -1
  return rows
    .slice(1)
    .filter((row) => own < 0 || row[own] === '1')
    .map((row) => row[column] ?? '')
    .filter(Boolean)
}

/** Titles in pasted text, one per line. A pasted BoardGameGeek collection is read as a table. */
export const titlesInText = (text: string): string[] =>
  /^\uFEFF?"?objectname\b|[,;\t]"?objectname\b/.test(text.split('\n', 1)[0])
    ? titlesInCsv(text)
    : text.split(/\r?\n/).map((line) => line.replace(/^\s*[-•*]\s+/, '').trim()).filter(Boolean)
