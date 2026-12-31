import { joinFewNames, plural } from '../domain/format'
import { gamesInSet, setName, setSides } from '../domain/sets'
import { useApp } from '../state/context'
import { sideNamer } from '../state/TeamScope'

/** Leads from a game to its set. Without `gameId`, the game is still being played. */
export function SetLink({ id, gameId }: { id: string; gameId?: string }) {
  const { data } = useApp()
  const set = data.sets.find((s) => s.id === id)
  if (!set) return null
  const games = gamesInSet(data, id)
  const number = gameId ? games.findIndex((g) => g.id === gameId) + 1 : games.length + 1
  return (
    <a href={`#/set/${id}`} className="slab flex min-h-12 items-center gap-2 px-3">
      <span className="min-w-0 flex-1">
        Game {number} in <span className="font-semibold">{setName(set)}</span>
      </span>
      <span className="underline underline-offset-4">Standings</span>
    </a>
  )
}

/** Unfinished sets on the home screen. A set whose game is being played is reached through that game. */
export function SetProgress() {
  const { data, playerById } = useApp()
  const playing = [data.pointsDraft?.setId, data.winnerDraft?.setId]
  return data.sets
    .filter((set) => !set.completedAt && !playing.includes(set.id))
    .map((set) => {
      const games = gamesInSet(data, set.id)
      const { standings, teams } = setSides(set, games)
      const leaders = standings.filter((s) => s.rank === 1)
      return (
        <section key={set.id} className="slab border-2 border-ink p-4">
          <h2>{setName(set)} in progress</h2>
          <p className="mb-3 text-ink-soft">
            {games.length === 0
              ? 'No games yet'
              : `${plural(games.length, 'game')}, led by ${joinFewNames(leaders.map((s) => sideNamer(playerById, teams)(s.playerId)))}`}
          </p>
          <a href={`#/set/${set.id}`} className="btn btn-primary w-full text-lg">
            Continue the set
          </a>
        </section>
      )
    })
}
