import { joinNames, pointsWon } from '../domain/format'
import { winnersOf } from '../domain/scoring'
import type { BereGame } from '../domain/types'
import { useApp } from '../state/context'
import { Ranking, Winner } from './Results'
import { t } from '../i18n'

export function BereResults({ results, limit }: Pick<BereGame, 'results' | 'limit'>) {
  const { playerById } = useApp()
  const winners = winnersOf(results)
  const names = (ids: string[]) => joinNames(ids.map((id) => playerById(id).name))
  const last = results[results.length - 1]
  const losers = results.filter((r) => r.total === last.total).map((r) => r.playerId)
  const ending =
    last.total >= limit ? t('{names} reached {total}.', { names: names(losers), total: last.total }) : t('Ended before anyone reached {limit}.', { limit })
  return (
    <div className="space-y-4">
      <Winner winnerIds={winners} detail={`${pointsWon(results[0].total, winners.length)}. ${ending}`} />
      <Ranking results={results} />
    </div>
  )
}
