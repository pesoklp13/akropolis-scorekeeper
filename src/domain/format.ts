import { CATEGORIES } from './categories'
import { CATEGORY_IDS, type PlayerResult } from './types'

const dateFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium' })
const dateTimeFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' })

export const formatDate = (iso: string) => dateFormat.format(new Date(iso))
export const formatDateTime = (iso: string) => dateTimeFormat.format(new Date(iso))
export const formatAverage = (n: number) => n.toFixed(1)
export const formatPercent = (rate: number) => `${Math.round(rate * 100)}%`
export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

export function joinNames(names: readonly string[]): string {
  if (names.length < 2) return names[0] ?? ''
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`
}

/** Plain-text summary for the share sheet or clipboard. */
export function shareText(
  results: readonly PlayerResult[],
  nameOf: (id: string) => string,
  date: string,
  notes = '',
): string {
  const winners = results.filter((r) => r.rank === 1).map((r) => nameOf(r.playerId))
  const lines = [
    `Akropolis, ${formatDate(date)}`,
    `${winners.length > 1 ? 'Shared win' : 'Winner'}: ${joinNames(winners)}`,
  ]
  for (const r of results) {
    const parts = CATEGORY_IDS.map((id) => `${CATEGORIES[id].name} ${r.categories[id]}`)
    lines.push('', `${r.rank}. ${nameOf(r.playerId)}: ${plural(r.total, 'point')}`)
    lines.push(`   ${[...parts, `Stones ${r.stones}`].join(', ')}`)
  }
  if (notes.trim()) lines.push('', notes.trim())
  return lines.join('\n')
}
