import { GameList } from '../components/GameList'
import { STEPS } from '../domain/categories'
import { allGames, isBereOver } from '../domain/bere'
import { byNewest } from '../domain/games'
import { joinNames } from '../domain/format'
import { DEFAULT_BERE_LIMIT, MIN_PLAYERS } from '../domain/types'
import { useApp } from '../state/context'
import { useStartBere, useStartGame } from '../state/useStartGame'

export function HomeScreen() {
  const { data, playerById } = useApp()
  const startGame = useStartGame()
  const startBere = useStartBere()
  const { draft, bereDraft, bereGames, preferences } = data
  const games = allGames(data).sort(byNewest)
  const names = (ids: string[]) => joinNames(ids.map((id) => playerById(id).name))
  const bere = preferences.lastGame === 'bere'
  const lastIds = bere ? preferences.lastBerePlayerIds : preferences.lastPlayerIds
  const lastPlayers = lastIds.filter((id) => !playerById(id).archived)
  const lastLimit = [...bereGames].sort(byNewest)[0]?.limit ?? DEFAULT_BERE_LIMIT
  const recent = games.slice(0, 5)

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <h1 className="sr-only">Home</h1>
      {draft && (
        <section className="slab border-2 border-ink p-4">
          <h2>Akropolis in progress</h2>
          <p className="mb-3 text-ink-soft">
            {names(draft.playerIds)}, at {STEPS[draft.step].name.toLowerCase()}
          </p>
          <a href="#/game" className="btn btn-primary w-full text-lg">
            Resume game
          </a>
        </section>
      )}
      {bereDraft && (
        <section className="slab border-2 border-ink p-4">
          <h2>6 bere in progress</h2>
          <p className="mb-3 text-ink-soft">
            {names(bereDraft.playerIds)},{' '}
            {isBereOver(bereDraft) ? 'finished but not saved' : `at round ${bereDraft.rounds.length + 1}`}
          </p>
          <a
            href={isBereOver(bereDraft) ? '#/bere/results' : '#/bere'}
            className="btn btn-primary w-full text-lg"
          >
            Resume 6 bere
          </a>
        </section>
      )}
      <section className="grid gap-2">
        <a href="#/new" className={`btn min-h-14 text-lg ${draft || bereDraft ? '' : 'btn-primary'}`}>
          New game
        </a>
        {lastPlayers.length >= MIN_PLAYERS && (
          <button className="btn min-h-14" onClick={() => (bere ? startBere(lastPlayers, lastLimit) : startGame(lastPlayers))}>
            Play {bere ? '6 bere ' : ''}again with {names(lastPlayers)}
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
            Finished games appear here. Start a new game to keep score.
          </p>
        )}
      </section>
      <p className="text-sm text-ink-soft">
        An unofficial fan-made utility, not affiliated with Gigamic or AMIGO.
      </p>
    </div>
  )
}
