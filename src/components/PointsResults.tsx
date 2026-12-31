import { plural } from '../domain/format'
import { winnersOf } from '../domain/scoring'
import type { PointsGame } from '../domain/types'
import { Ranking, Winner } from './Results'

export function PointsResults({
  results,
  best,
  rounds,
  parts,
}: Pick<PointsGame, 'results' | 'best' | 'rounds' | 'parts'>) {
  const winners = winnersOf(results)
  const points = `${plural(results[0].total, 'point')}${winners.length > 1 ? ' each' : ''}`
  return (
    <div className="space-y-4">
      <Winner
        winnerIds={winners}
        detail={`${points}${parts ? '' : ` after ${plural(rounds.length, 'round')}`}. ${best === 'high' ? 'Highest' : 'Lowest'} total wins.`}
      />
      <Ranking results={results} />
    </div>
  )
}
