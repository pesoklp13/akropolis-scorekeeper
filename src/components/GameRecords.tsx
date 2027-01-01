import { formatAverage, formatDate, joinNames, plural } from '../domain/format'
import { gameSummary, type GameRecord } from '../domain/insights'
import { formatTotal } from '../domain/kinds'
import type { GameKind, ScoredGame } from '../domain/types'
import { useApp } from '../state/context'
import { Highlights, type Highlight } from './Facts'
import { t } from '../i18n'

/** Records and other statistics about a game rather than about one player. */
export function GameRecords({ kind, games, comparable }: { kind: GameKind; games: ScoredGame[]; comparable: boolean }) {
  const { playerById } = useApp()
  const summary = gameSummary(games, comparable)
  if (!summary) return null
  const { topWinners, scores } = summary
  const names = (ids: string[]) =>
    ids.length > 3 ? plural(ids.length, 'player') : joinNames(ids.map((id) => playerById(id).name))
  const points = (n: number) => (kind === 'hot' ? formatTotal(kind, n) : plural(n, 'point'))
  const row = (label: string, { game, playerIds, value }: GameRecord, text: string, isMargin = true): Highlight => ({
    label,
    value: `${names(playerIds)}, ${isMargin && value === 0 ? t('on the tie-break') : text}`,
    detail: formatDate(game.completedAt),
    href: `#/history/${game.id}`,
  })
  const rows: Highlight[] = [
    { label: t('Played'), value: plural(summary.played, 'game'), detail: t('last on {date}', { date: formatDate(summary.lastPlayedAt) }) },
    { label: t('Most wins'), value: names(topWinners.playerIds), detail: plural(topWinners.wins, 'win') },
  ]
  if (scores) {
    const { best, averageWinning, biggestWin, closestWin } = scores
    rows.push(row(t('Best score'), best, points(best.value), false))
    if (biggestWin) rows.push(row(t('Biggest win'), biggestWin, t('by {points}', { points: points(biggestWin.value) })))
    if (closestWin && closestWin.game !== biggestWin?.game) {
      rows.push(row(t('Closest win'), closestWin, t('by {points}', { points: points(closestWin.value) })))
    }
    rows.push({
      label: t('Average winning score'),
      value: kind === 'hot' ? `$${formatAverage(averageWinning)}` : t('{average} points', { average: formatAverage(averageWinning) }),
      detail: '',
    })
  }
  return (
    <section>
      <h2 className="mb-2">{t('Records')}</h2>
      <Highlights label={t('Records')} rows={rows} />
    </section>
  )
}
