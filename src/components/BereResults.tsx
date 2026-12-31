import { joinNames, plural } from '../domain/format'
import { winnersOf } from '../domain/scoring'
import type { BereGame } from '../domain/types'
import { useApp } from '../state/context'
import { Ranking, Winner } from './Results'

export function BereResults({ results, limit }: Pick<BereGame, 'results' | 'limit'>) {
  const { playerById } = useApp()
  const winners = winnersOf(results)
  const names = (ids: string[]) => joinNames(ids.map((id) => playerById(id).name))
  const last = results[results.length - 1]
  const losers = results.filter((r) => r.total === last.total).map((r) => r.playerId)
  const points = `${plural(results[0].total, 'point')}${winners.length > 1 ? ' each' : ''}.`
  const ending =
    last.total >= limit ? `${names(losers)} reached ${last.total}.` : `Ended before anyone reached ${limit}.`
  return (
    <div className="space-y-4">
      <Winner winnerIds={winners} detail={`${points} ${ending}`} />
      <Ranking results={results} />
    </div>
  )
}
