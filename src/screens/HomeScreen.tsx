import { GameList } from '../components/GameList'
import { STEPS } from '../domain/categories'
import { SetProgress } from '../components/SetLink'
import { isBereOver } from '../domain/bere'
import { byNewest } from '../domain/games'
import { joinFewNames } from '../domain/format'
import { defaultMode, isHotOver } from '../domain/hot'
import { allGames, GAME_NAMES, lastPlayersOf } from '../domain/kinds'
import { DEFAULT_RULES, isPointsOver, roundName, rulesOf } from '../domain/points'
import { sidesOf, type Lineup } from '../domain/teams'
import { DEFAULT_BERE_LIMIT, MAX_TICKET_PLAYERS, MIN_PLAYERS } from '../domain/types'
import { useApp } from '../state/context'
import { sideNamer } from '../state/TeamScope'
import { useStartBere, useStartGame, useStartGaudi, useStartHot, useStartPoints, useStartRivers, useStartWinner } from '../state/useStartGame'

export function HomeScreen() {
  const { data, playerById } = useApp()
  const startGame = useStartGame()
  const startBere = useStartBere()
  const startHot = useStartHot()
  const startGaudi = useStartGaudi()
  const startRivers = useStartRivers()
  const startPoints = useStartPoints()
  const startWinner = useStartWinner()
  const { draft, bereDraft, bereGames, hotDraft, hotGames, gaudiDraft, gaudiGames, riversDraft, pointsDraft, winnerDraft, preferences } = data
  const games = allGames(data).sort(byNewest)
  const names = (ids: string[]) => joinFewNames(ids.map((id) => playerById(id).name))
  const sideNames = (lineup: Lineup) => joinFewNames(sidesOf(lineup).map(sideNamer(playerById, lineup.teams)))
  const { lastGame } = preferences
  const lastPoints = [...data.pointsGames].sort(byNewest)[0]
  const lastWinner = [...data.winnerGames].sort(byNewest)[0]
  const lastTitle = lastWinner?.title ?? ''
  const lastName = { points: lastPoints?.title, winner: lastTitle, akropolis: '', bere: '', hot: '', gaudi: '', rivers: '' }[lastGame]
  const lastPlayers = lastPlayersOf(preferences, lastGame).filter((id) => !playerById(id).archived)
  /** The same teams too, if everyone who played is still there. */
  const again = (game?: Lineup): Lineup =>
    game?.teams && game.playerIds.length === lastPlayers.length && game.playerIds.every((id) => lastPlayers.includes(id))
      ? { playerIds: game.playerIds, teams: game.teams }
      : { playerIds: lastPlayers }
  const playAgain = () => {
    if (lastGame === 'akropolis') return startGame(lastPlayers)
    if (lastGame === 'bere') {
      return startBere(lastPlayers, [...bereGames].sort(byNewest)[0]?.limit ?? DEFAULT_BERE_LIMIT)
    }
    if (lastGame === 'gaudi') return startGaudi(lastPlayers, [...gaudiGames].sort(byNewest)[0]?.expert ?? false)
    if (lastGame === 'rivers') return startRivers(lastPlayers)
    if (lastGame === 'points') return startPoints(again(lastPoints), lastPoints ? rulesOf(lastPoints) : DEFAULT_RULES)
    if (lastGame === 'winner') return startWinner(again(lastWinner), lastTitle)
    const lastMode = [...hotGames].sort(byNewest)[0]?.mode
    return startHot(
      lastPlayers,
      lastMode && lastPlayers.length <= MAX_TICKET_PLAYERS ? lastMode : defaultMode(lastPlayers.length),
    )
  }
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
      {hotDraft && (
        <section className="slab border-2 border-ink p-4">
          <h2>Hot Streak in progress</h2>
          <p className="mb-3 text-ink-soft">
            {names(hotDraft.playerIds)},{' '}
            {isHotOver(hotDraft) ? 'finished but not saved' : `at race ${hotDraft.races.length + 1}`}
          </p>
          <a href="#/hot" className="btn btn-primary w-full text-lg">
            Resume Hot Streak
          </a>
        </section>
      )}
      {gaudiDraft && (
        <section className="slab border-2 border-ink p-4">
          <h2>Gaudi in progress</h2>
          <p className="mb-3 text-ink-soft">{names(gaudiDraft.playerIds)}</p>
          <a href="#/gaudi" className="btn btn-primary w-full text-lg">
            Resume Gaudi
          </a>
        </section>
      )}
      {riversDraft && (
        <section className="slab border-2 border-ink p-4">
          <h2>12 Rivers in progress</h2>
          <p className="mb-3 text-ink-soft">{names(riversDraft.playerIds)}</p>
          <a href="#/rivers" className="btn btn-primary w-full text-lg">
            Resume 12 Rivers
          </a>
        </section>
      )}
      {pointsDraft && (
        <section className="slab border-2 border-ink p-4">
          <h2>{pointsDraft.title.trim() || 'Points game'} in progress</h2>
          <p className="mb-3 text-ink-soft">
            {sideNames(pointsDraft)},{' '}
            {isPointsOver(pointsDraft) ? 'finished but not saved' : `at ${pointsDraft.parts ? roundName(pointsDraft.parts, pointsDraft.rounds.length) : `round ${pointsDraft.rounds.length + 1}`}`}
          </p>
          <a
            href={isPointsOver(pointsDraft) ? '#/points/results' : '#/points'}
            className="btn btn-primary w-full text-lg"
          >
            Resume points game
          </a>
        </section>
      )}
      {winnerDraft && (
        <section className="slab border-2 border-ink p-4">
          <h2>{winnerDraft.title.trim() || 'Game'} in progress</h2>
          <p className="mb-3 text-ink-soft">{sideNames(winnerDraft)}</p>
          <a href="#/winner" className="btn btn-primary w-full text-lg">
            Choose the winner
          </a>
        </section>
      )}
      <SetProgress />
      <section className="grid gap-2">
        <a href="#/new" className={`btn min-h-14 text-lg ${draft || bereDraft || hotDraft || gaudiDraft || riversDraft || pointsDraft || winnerDraft || data.sets.some((s) => !s.completedAt) ? '' : 'btn-primary'}`}>
          New game
        </a>
        {lastPlayers.length >= MIN_PLAYERS && (
          <button className="btn min-h-14" onClick={playAgain}>
            Play {lastName ? `${lastName} ` : lastGame === 'bere' || lastGame === 'hot' || lastGame === 'gaudi' || lastGame === 'rivers' ? `${GAME_NAMES[lastGame]} ` : ''}again with {names(lastPlayers)}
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
        An unofficial fan-made utility, not affiliated with Gigamic, AMIGO, CMYK, Devir or Good Games Publishing.
      </p>
    </div>
  )
}
