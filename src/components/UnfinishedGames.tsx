import { unfinishedGames } from '../domain/drafts'
import { joinFewNames } from '../domain/format'
import { sidesOf } from '../domain/teams'
import { useApp } from '../state/context'
import { sideNamer } from '../state/TeamScope'
import { useDiscard } from '../state/useDiscard'
import { Cover } from './Cover'

/** Games that were started and not saved. With `only`, just the one of that library game. */
export function UnfinishedGames({ only }: { only?: string }) {
  const { data, playerById } = useApp()
  const discard = useDiscard()
  const games = unfinishedGames(data).filter((game) => only === undefined || game.key === only)
  return games.map((game) => {
    const players = joinFewNames(sidesOf(game.lineup).map(sideNamer(playerById, game.lineup.teams)))
    const button = 'flex min-h-12 items-center justify-center rounded-xl border-2 border-white px-2 font-bold'
    return (
      <section key={game.kind} aria-label={`${game.name} in progress`} className="space-y-3 rounded-2xl bg-[#a82059] p-3 text-white [--ink:#fff]">
        <div className="flex items-center gap-3">
          {only === undefined && <Cover game={{ key: game.key, title: game.name }} className="size-13 rounded-lg" />}
          <div className="min-w-0">
            <h2>{game.name} in progress</h2>
            <p className="text-sm">{[players, game.progress].filter(Boolean).join(', ')}</p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button className={button} aria-label={`Discard ${game.name}`} onClick={() => void discard(game)}>
            Discard
          </button>
          <a href={`#${game.path}`} aria-label={`Resume ${game.name}`} className={`${button} bg-white text-[#7d1440]`}>
            Resume
          </a>
        </div>
      </section>
    )
  })
}
