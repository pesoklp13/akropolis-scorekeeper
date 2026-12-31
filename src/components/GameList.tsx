import { formatDate, joinNames } from '../domain/format'
import type { CompletedGame } from '../domain/types'
import { useApp } from '../state/context'

export function GameList({ games }: { games: CompletedGame[] }) {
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
              {game.results.map((r) => `${playerById(r.playerId).name} ${r.total}`).join(', ')}
            </span>
          </a>
        </li>
      ))}
    </ul>
  )
}
