import { formatAverage, formatDate, joinNames, plural } from '../domain/format'
import { gameSummary, type GameRecord } from '../domain/insights'
import { formatTotal } from '../domain/kinds'
import type { GameKind, ScoredGame } from '../domain/types'
import { useApp } from '../state/context'
import { Highlights, type Highlight } from './Facts'

/** Records and other statistics about a game rather than about one player. */
export function GameRecords({ kind, games, comparable }: { kind: GameKind; games: ScoredGame[]; comparable: boolean }) {
  const { playerById } = useApp()
  const summary = gameSummary(games, comparable)
  if (!summary) return null
  const { topWinners, scores } = summary
  const names = (ids: string[]) =>
    ids.length > 3 ? plural(ids.length, 'player') : joinNames(ids.map((id) => playerById(id).name))
  const points = (n: number) => (kind === 'hot' ? formatTotal(kind, n) : plural(n, 'point'))
  const row = (label: string, { game, playerIds, value }: GameRecord, text: string): Highlight => ({
    label,
    value: `${names(playerIds)}, ${label !== 'Best score' && value === 0 ? 'on the tie-break' : text}`,
    detail: formatDate(game.completedAt),
    href: `#/history/${game.id}`,
  })
  const rows: Highlight[] = [
    { label: 'Played', value: plural(summary.played, 'game'), detail: `last on ${formatDate(summary.lastPlayedAt)}` },
    { label: 'Most wins', value: names(topWinners.playerIds), detail: plural(topWinners.wins, 'win') },
  ]
  if (scores) {
    const { best, averageWinning, biggestWin, closestWin } = scores
    rows.push(row('Best score', best, points(best.value)))
    if (biggestWin) rows.push(row('Biggest win', biggestWin, `by ${points(biggestWin.value)}`))
    if (closestWin && closestWin.game !== biggestWin?.game) {
      rows.push(row('Closest win', closestWin, `by ${points(closestWin.value)}`))
    }
    rows.push({
      label: 'Average winning score',
      value: kind === 'hot' ? `$${formatAverage(averageWinning)}` : `${formatAverage(averageWinning)} points`,
      detail: '',
    })
  }
  return (
    <section>
      <h2 className="mb-2">Records</h2>
      <Highlights label="Records" rows={rows} />
    </section>
  )
}
