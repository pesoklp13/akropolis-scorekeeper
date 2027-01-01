import { CATEGORIES } from './categories'
import { formatTotal, gameName, GAME_NAMES } from './kinds'
import { setName, type Standing } from './sets'
import { CATEGORY_IDS, type GameSet, type PlayerResult, type ScoredGame, type WinnerGame } from './types'
import { language, plural, t } from '../i18n'

export { plural }

const inEveryLanguage = (options: Intl.DateTimeFormatOptions) => ({
  en: new Intl.DateTimeFormat('en-GB', options),
  // "1. 1. 2027". The names of the months would be long.
  sk: new Intl.DateTimeFormat('sk-SK', options),
})
const dateFormat = inEveryLanguage({ dateStyle: 'medium' })
const dateTimeFormat = inEveryLanguage({ dateStyle: 'medium', timeStyle: 'short' })

export const formatDate = (iso: string) => dateFormat[language()].format(new Date(iso))
export const formatDateTime = (iso: string) => dateTimeFormat[language()].format(new Date(iso))
export const formatAverage = (n: number) => (language() === 'sk' ? n.toFixed(1).replace('.', ',') : n.toFixed(1))
export const formatPercent = (rate: number) => (language() === 'sk' ? `${Math.round(rate * 100)}\u00a0%` : `${Math.round(rate * 100)}%`)
/** What the winners have. Together they have it each. */
export const pointsWon = (n: number, winners: number): string =>
  winners > 1 ? t('{n:point} each', { n }) : plural(n, 'point')

export function joinNames(names: readonly string[]): string {
  if (names.length < 2) return names[0] ?? ''
  return t('{names} and {last}', { names: names.slice(0, -1).join(', '), last: names[names.length - 1] })
}

/** Names while they fit on a button, otherwise only how many players there are. */
export const joinFewNames = (names: readonly string[]): string =>
  names.length > 6 ? plural(names.length, 'player') : joinNames(names)

const shareHeader = (
  game: string,
  results: ScoredGame['results'],
  nameOf: (id: string) => string,
  date: string,
): string[] => {
  const winners = results.filter((r) => r.rank === 1).map((r) => nameOf(r.playerId))
  return [
    `${game}, ${formatDate(date)}`,
    `${winners.length > 1 ? t('Shared win') : t('Winner')}: ${joinNames(winners)}`,
  ]
}

const shareLine = (r: ScoredGame['results'][number], nameOf: (id: string) => string) =>
  `${r.rank}. ${nameOf(r.playerId)}: ${plural(r.total, 'point')}`

/** For games whose total says it all. */
export const shareTotalsText = (
  kind: 'bere' | 'hot' | 'gaudi' | 'rivers' | 'points',
  results: ScoredGame['results'],
  nameOf: (id: string) => string,
  date: string,
  title = '',
  /** More about a player's score, on a line of its own. */
  detail?: (playerId: string) => string,
): string =>
  [
    ...shareHeader(title || GAME_NAMES[kind], results, nameOf, date),
    '',
    ...results.flatMap((r) => [
      kind === 'hot' ? `${r.rank}. ${nameOf(r.playerId)}: ${formatTotal(kind, r.total)}` : shareLine(r, nameOf),
      ...(detail ? [`   ${detail(r.playerId)}`] : []),
    ]),
  ].join('\n')

/** For games where only the winner is known. */
export const shareWinnerText = (
  { results, title, teams }: Pick<WinnerGame, 'results' | 'title' | 'teams'>,
  sideIds: readonly string[],
  nameOf: (id: string) => string,
  date: string,
): string =>
  [
    ...shareHeader(title || t('Game'), results, nameOf, date),
    `${teams ? t('Teams') : t('Players')}: ${joinNames(sideIds.map(nameOf))}`,
  ].join('\n')

/** The standings of a set, and who won each game. */
export const shareSetText = (
  set: Pick<GameSet, 'title' | 'startedAt' | 'completedAt'>,
  standings: readonly Standing[],
  games: readonly ScoredGame[],
  nameOf: (id: string) => string,
  winnersOfGame: (game: ScoredGame) => string,
): string =>
  [
    `${setName(set)}, ${formatDate(set.completedAt ?? set.startedAt)}`,
    '',
    ...standings.map((s) => t('{rank}. {name}: {n:game} won', { rank: s.rank, name: nameOf(s.playerId), n: s.wins })),
    '',
    ...games.map((game, index) => t('Game {n}, {name}: {winners}', { n: index + 1, name: gameName(game), winners: winnersOfGame(game) })),
  ].join('\n')

/** Plain-text summary for the share sheet or clipboard. */
export function shareText(
  results: PlayerResult[],
  nameOf: (id: string) => string,
  date: string,
  notes = '',
): string {
  const lines = shareHeader(GAME_NAMES.akropolis, results, nameOf, date)
  for (const r of results) {
    const parts = CATEGORY_IDS.map((id) => `${CATEGORIES[id].name} ${r.categories[id]}`)
    lines.push('', shareLine(r, nameOf))
    lines.push(`   ${[...parts, t('Stones {stones}', { stones: r.stones })].join(', ')}`)
  }
  if (notes.trim()) lines.push('', notes.trim())
  return lines.join('\n')
}
