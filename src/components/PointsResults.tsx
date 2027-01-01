import { pointsWon } from '../domain/format'
import { winnersOf } from '../domain/scoring'
import type { PointsGame } from '../domain/types'
import { Ranking, Winner } from './Results'
import { t } from '../i18n'

export function PointsResults({
  results,
  best,
  rounds,
  parts,
}: Pick<PointsGame, 'results' | 'best' | 'rounds' | 'parts'>) {
  const winners = winnersOf(results)
  const points = pointsWon(results[0].total, winners.length)
  return (
    <div className="space-y-4">
      <Winner
        winnerIds={winners}
        detail={`${parts ? `${points}.` : t('{points} after {n:round}.', { points, n: rounds.length })} ${
          best === 'high' ? t('Highest total wins.') : t('Lowest total wins.')
        }`}
      />
      <Ranking results={results} />
    </div>
  )
}
