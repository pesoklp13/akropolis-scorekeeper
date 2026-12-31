import { formatDate, joinNames } from '../domain/format'
import { formatTotal, gameName, kindOf } from '../domain/kinds'
import type { ScoredGame } from '../domain/types'
import { useApp } from '../state/context'

const KIND_COLORS = { akropolis: 'text-ink-soft', bere: 'text-bere', hot: 'text-hot', points: 'text-points', winner: 'text-winner' }

export function GameList({ games }: { games: ScoredGame[] }) {
  const { playerById } = useApp()
  return (
    <ul className="slab divide-y divide-line">
      {games.map((game) => (
        <li key={game.id}>
          <a href={`#/history/${game.id}`} className="block px-4 py-3">
            <span className="flex justify-between gap-3">
              <span className="font-semibold">
                {joinNames(game.winnerIds.map((id) => playerById(id).name))} won
              </span>
              <time dateTime={game.completedAt} className="shrink-0 text-sm text-ink-soft">
                {formatDate(game.completedAt)}
              </time>
            </span>
            <span className="mt-0.5 block text-ink-soft">
              {game.results.map((r) => `${playerById(r.playerId).name} ${formatTotal(kindOf(game), r.total)}`.trim()).join(', ')}
            </span>
            <span
              className={`mt-1 flex items-center gap-1.5 text-sm font-semibold ${KIND_COLORS[kindOf(game)]}`}
            >
              <span className="h-4.5 w-2 bg-current" aria-hidden="true" />
              {gameName(game)}
            </span>
          </a>
        </li>
      ))}
    </ul>
  )
}
