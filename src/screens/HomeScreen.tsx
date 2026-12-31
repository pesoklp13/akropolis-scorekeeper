import { GameList } from '../components/GameList'
import { STEPS } from '../domain/categories'
import { byNewest } from '../domain/games'
import { joinNames } from '../domain/format'
import { MIN_PLAYERS } from '../domain/types'
import { useApp } from '../state/context'
import { useStartGame } from '../state/useStartGame'

export function HomeScreen() {
  const { data, playerById } = useApp()
  const startGame = useStartGame()
  const { draft, games } = data
  const names = (ids: string[]) => joinNames(ids.map((id) => playerById(id).name))
  const lastPlayers = data.preferences.lastPlayerIds.filter((id) => !playerById(id).archived)
  const recent = [...games].sort(byNewest).slice(0, 5)

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <h1 className="sr-only">Home</h1>
      {draft && (
        <section className="slab border-2 border-ink p-4">
          <h2>Game in progress</h2>
          <p className="mb-3 text-ink-soft">
            {names(draft.playerIds)}, at {STEPS[draft.step].name.toLowerCase()}
          </p>
          <a href="#/game" className="btn btn-primary w-full text-lg">
            Resume game
          </a>
        </section>
      )}
      <section className="grid gap-2">
        <a href="#/new" className={`btn min-h-14 text-lg ${draft ? '' : 'btn-primary'}`}>
          New game
        </a>
        {lastPlayers.length >= MIN_PLAYERS && (
          <button className="btn min-h-14" onClick={() => startGame(lastPlayers)}>
            Play again with {names(lastPlayers)}
          </button>
        )}
      </section>
      <section>
        <div className="mb-2 flex items-baseline justify-between">
          <h2>Recent results</h2>
          {games.length > 0 && (
            <a href="#/history" className="py-2 underline underline-offset-4">
              All games
            </a>
          )}
        </div>
        {recent.length > 0 ? (
          <GameList games={recent} />
        ) : (
          <p className="text-ink-soft">
            Finished games appear here. Build your cities, then start a new game to score them.
          </p>
        )}
      </section>
      <p className="text-sm text-ink-soft">
        An unofficial fan-made utility, not affiliated with Gigamic.
      </p>
    </div>
  )
}
